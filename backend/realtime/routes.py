"""HTTP and WebSocket routes for participants and the admin console."""

from typing import Literal

from fastapi import APIRouter, Header, Query, WebSocket, WebSocketDisconnect
from pydantic import BaseModel, Field

from realtime.rooms import RoomError
from realtime.service import PLATFORM

router = APIRouter()


def bearer(authorization: str | None) -> str:
    if not authorization or not authorization.startswith("Bearer "):
        raise RoomError(401, "Jeton manquant.")
    return authorization[7:]


def admin_only(authorization: str | None) -> None:
    if not PLATFORM.admin_ok(bearer(authorization)):
        raise RoomError(401, "Session administrateur invalide ou expirée.")


class NameBody(BaseModel):
    name: str = Field(default="", max_length=30)


class SendBody(BaseModel):
    kind: Literal["text", "file"] = "text"
    text: str = Field(default="", max_length=2000)
    file_b64: str = Field(default="", max_length=4_200_000)
    filename: str = Field(default="", max_length=120)
    mime: str = Field(default="", max_length=100)


class VerifyBody(BaseModel):
    trusted_fingerprint: str = Field(default="", max_length=40)


class LoginBody(BaseModel):
    password: str = Field(max_length=200)


class InterceptBody(BaseModel):
    enabled: bool


class ModifyBody(BaseModel):
    op: Literal["flip_content_bit", "replace_text", "replace_file", "flip_signature_bit",
                "swap_public_key", "resign_with_admin_key"]
    text: str = Field(default="", max_length=2000)
    file_b64: str = Field(default="", max_length=4_200_000)
    filename: str = Field(default="", max_length=120)


class InjectBody(BaseModel):
    to: Literal["alice", "bob"]
    claim_from: Literal["alice", "bob", "admin"] = "admin"
    mode: Literal["unsigned", "admin_key", "forged_sig", "replay"] = "unsigned"
    kind: Literal["text", "file"] = "text"
    text: str = Field(default="", max_length=2000)
    file_b64: str = Field(default="", max_length=4_200_000)
    filename: str = Field(default="", max_length=120)
    replay_seq: int | None = None


# ------------------------------------------------------------ participants
@router.post("/api/rooms")
async def create_room(body: NameBody) -> dict:
    return await PLATFORM.create_room(body.name)


@router.post("/api/rooms/{code}/join")
async def join_room(code: str, body: NameBody) -> dict:
    return await PLATFORM.join_room(code, body.name)


@router.get("/api/rooms/{code}/state")
def room_state(code: str, authorization: str | None = Header(None)) -> dict:
    return PLATFORM.state(code, bearer(authorization))


@router.post("/api/rooms/{code}/keys")
async def room_keys(code: str, authorization: str | None = Header(None)) -> dict:
    return await PLATFORM.generate_keys(code, bearer(authorization))


@router.post("/api/rooms/{code}/messages")
async def send_message(code: str, body: SendBody, authorization: str | None = Header(None)) -> dict:
    return await PLATFORM.send_message(code, bearer(authorization), body.kind, body.text,
                                       body.file_b64, body.filename, body.mime)


@router.post("/api/rooms/{code}/messages/{seq}/verify")
async def verify_message(code: str, seq: int, body: VerifyBody,
                         authorization: str | None = Header(None)) -> dict:
    return await PLATFORM.verify(code, bearer(authorization), seq, body.trusted_fingerprint)


@router.websocket("/ws/rooms/{code}")
async def room_socket(ws: WebSocket, code: str, token: str = Query("")) -> None:
    try:
        room, me = PLATFORM.rooms.auth(code, token)
    except RoomError:
        await ws.close(code=4401)
        return
    await ws.accept()
    PLATFORM.hub.add(room.code, me.role, ws)
    await ws.send_json({"type": "hello", "role": me.role, "code": room.code})
    await PLATFORM.hub.to_room(room.code, {"type": "presence", "role": me.role, "online": True})
    await PLATFORM._room_changed(room)
    try:
        while True:
            await ws.receive_text()  # keep-alive pings from the client
    except WebSocketDisconnect:
        pass
    finally:
        PLATFORM.hub.remove(room.code, me.role, ws)
        await PLATFORM.hub.to_room(room.code, {"type": "presence", "role": me.role, "online": False})
        await PLATFORM._room_changed(room)


# ------------------------------------------------------------------- admin
@router.post("/api/admin/login")
def admin_login(body: LoginBody) -> dict:
    return {"token": PLATFORM.admin_login(body.password)}


@router.get("/api/admin/rooms")
def admin_rooms(authorization: str | None = Header(None)) -> dict:
    admin_only(authorization)
    return PLATFORM.overview()


@router.get("/api/admin/rooms/{code}")
def admin_room(code: str, authorization: str | None = Header(None)) -> dict:
    admin_only(authorization)
    return PLATFORM.detail(code)


@router.post("/api/admin/rooms/{code}/intercept")
async def admin_intercept(code: str, body: InterceptBody,
                          authorization: str | None = Header(None)) -> dict:
    admin_only(authorization)
    return await PLATFORM.set_intercept(code, body.enabled)


@router.post("/api/admin/rooms/{code}/messages/{seq}/modify")
async def admin_modify(code: str, seq: int, body: ModifyBody,
                       authorization: str | None = Header(None)) -> dict:
    admin_only(authorization)
    return await PLATFORM.modify(code, seq, body.op, body.text, body.file_b64, body.filename)


@router.post("/api/admin/rooms/{code}/messages/{seq}/release")
async def admin_release(code: str, seq: int, authorization: str | None = Header(None)) -> dict:
    admin_only(authorization)
    return await PLATFORM.release(code, seq)


@router.post("/api/admin/rooms/{code}/messages/{seq}/drop")
async def admin_drop(code: str, seq: int, authorization: str | None = Header(None)) -> dict:
    admin_only(authorization)
    return await PLATFORM.drop(code, seq)


@router.post("/api/admin/rooms/{code}/inject")
async def admin_inject(code: str, body: InjectBody, authorization: str | None = Header(None)) -> dict:
    admin_only(authorization)
    return await PLATFORM.inject(code, body.to, body.claim_from, body.mode, body.kind,
                                 body.text, body.file_b64, body.filename, body.replay_seq)


@router.websocket("/ws/admin")
async def admin_socket(ws: WebSocket, token: str = Query("")) -> None:
    if not PLATFORM.admin_ok(token):
        await ws.close(code=4401)
        return
    await ws.accept()
    PLATFORM.hub.add_admin(ws)
    await ws.send_json({"type": "hello", **PLATFORM.overview()})
    try:
        while True:
            await ws.receive_text()
    except WebSocketDisconnect:
        pass
    finally:
        PLATFORM.hub.remove_admin(ws)
