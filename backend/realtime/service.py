"""Platform logic: participants, transit, interception and verification."""

import asyncio
import base64
import binascii
import os
import secrets
import time

from starlette.concurrency import run_in_threadpool

from realtime.hub import Hub
from realtime.models import Envelope, Room
from realtime.rooms import RoomError, RoomManager
from realtime.signing import (
    KeyPair,
    fingerprint,
    new_keypair,
    sign_message,
    signed_bytes,
    verify_message,
)

MAX_TEXT = 2000
MAX_FILE = 3 * 1024 * 1024
ADMIN_TOKEN_TTL = 8 * 3600
LABELS = {
    "authentic": "Authentique : contenu intact, signé par la clé attendue.",
    "invalid": "Signature invalide : le contenu ou la signature a été modifié.",
    "unknown_key": "Signature valide, mais la clé n'est pas celle de l'expéditeur attendu.",
    "unsigned": "Aucune signature : l'expéditeur ne peut pas être authentifié.",
    "replay": "Signature valide, mais ce message a déjà été reçu : rejeu détecté.",
    "unconfirmed": "Signature valide, expéditeur non confirmé (aucune empreinte de confiance).",
}


def _other(role: str) -> str:
    return "bob" if role == "alice" else "alice"


def _norm_fp(value: str) -> str:
    return value.strip().upper()


class Platform:
    def __init__(self) -> None:
        self.rooms = RoomManager()
        self.hub = Hub()
        self.admin_keys: KeyPair | None = None
        self._admin_lock = asyncio.Lock()
        self._admin_tokens: dict[str, float] = {}
        configured = os.getenv("ADMIN_PASSWORD")
        self.admin_password = configured or secrets.token_urlsafe(9)
        self.password_generated = not configured

    # ------------------------------------------------------------ helpers
    @staticmethod
    def _touch(room: Room) -> None:
        room.last_active = time.time()

    @staticmethod
    def _find(room: Room, seq: int) -> Envelope:
        for env in room.envelopes:
            if env.seq == seq:
                return env
        raise RoomError(404, "Message introuvable.")

    @staticmethod
    def _content(kind, text, file_b64, filename, mime) -> tuple[str, str, bytes]:
        """Validate a payload and return ``(name, mime, content)``."""
        if kind == "text":
            if not text.strip() or len(text) > MAX_TEXT:
                raise RoomError(422, f"Message vide ou trop long ({MAX_TEXT} caractères max).")
            return "", "text/plain", text.encode("utf-8")
        if kind == "file":
            try:
                raw = base64.b64decode(file_b64, validate=True)
            except (binascii.Error, ValueError) as error:
                raise RoomError(422, "Fichier illisible (base64 invalide).") from error
            if not raw or len(raw) > MAX_FILE:
                raise RoomError(413, "Fichier vide ou trop volumineux (3 Mo max).")
            return (filename or "fichier")[:120], (mime or "application/octet-stream")[:100], raw
        raise RoomError(422, "Type de message inconnu.")

    def summary(self, room: Room) -> dict:
        online = self.hub.online(room.code)
        return {
            "code": room.code,
            "intercept": room.intercept,
            "idle_seconds": int(time.time() - room.last_active),
            "participants": [
                {
                    "role": role,
                    "name": p.name,
                    "online": role in online,
                    "fingerprint": p.keys.fingerprint if p.keys else None,
                }
                for role, p in room.participants.items()
            ],
            "messages": len(room.envelopes),
            "held": sum(e.status == "held" for e in room.envelopes),
        }

    async def _room_changed(self, room: Room) -> None:
        await self.hub.to_admin({"type": "room_updated", "room": self.summary(room)})

    # --------------------------------------------------------- participants
    async def create_room(self, name: str) -> dict:
        room, alice = self.rooms.create(name)
        await self._room_changed(room)
        return {"code": room.code, "token": alice.token, "role": "alice", "name": alice.name}

    async def join_room(self, code: str, name: str) -> dict:
        room, bob = self.rooms.join(code, name)
        await self.hub.to_room(room.code, {"type": "peer_joined", "role": "bob", "name": bob.name})
        await self._room_changed(room)
        return {
            "code": room.code, "token": bob.token, "role": "bob", "name": bob.name,
            "peer": {"role": "alice", "name": room.participants["alice"].name},
        }

    def state(self, code: str, token: str) -> dict:
        room, me = self.rooms.auth(code, token)
        self._touch(room)
        shown = {"held": "in_transit"}
        return {
            "code": room.code,
            "you": {"role": me.role, "name": me.name,
                    "fingerprint": me.keys.fingerprint if me.keys else None},
            "participants": self.summary(room)["participants"],
            "inbox": [
                {**e.to_view(), "verification": e.verifications.get(me.role)}
                for e in room.envelopes
                if e.recipient == me.role and e.status == "delivered"
            ],
            "outbox": [
                {"seq": e.seq, "kind": e.kind, "name": e.name, "recipient": e.recipient,
                 "text": e.original.decode("utf-8", errors="replace") if e.kind == "text" else None,
                 "size": len(e.original), "ts": e.ts,
                 "status": shown.get(e.status, e.status),
                 "verification": e.verifications.get(e.recipient)}
                for e in room.envelopes
                if e.sender == me.role and e.origin == "participant"
            ],
        }

    async def generate_keys(self, code: str, token: str) -> dict:
        room, me = self.rooms.auth(code, token)
        me.keys = await run_in_threadpool(new_keypair)
        self._touch(room)
        await self.hub.to_room(room.code, {"type": "keys_ready", "role": me.role,
                                           "fingerprint": me.keys.fingerprint})
        await self._room_changed(room)
        return {"fingerprint": me.keys.fingerprint, "public_key_hex": me.keys.cpk.hex()}

    async def send_message(self, code, token, kind, text, file_b64, filename, mime) -> dict:
        room, me = self.rooms.auth(code, token)
        if "bob" not in room.participants:
            raise RoomError(409, "Attends que l'autre participant ait rejoint la salle.")
        if me.keys is None:
            raise RoomError(409, "Génère d'abord tes clés.")
        name, mime, content = self._content(kind, text, file_b64, filename, mime)
        self._touch(room)
        recipient = _other(me.role)
        msg_id, ts = secrets.token_hex(8), int(time.time())
        await self.hub.to_role(room.code, me.role, {"type": "signing", "kind": kind})
        data = signed_bytes(msg_id=msg_id, ts=ts, kind=kind, name=name,
                            sender=me.role, recipient=recipient, content=content)
        signature = await run_in_threadpool(sign_message, me.keys.esk, data)
        env = Envelope(msg_id, len(room.envelopes) + 1, me.role, recipient, kind, name,
                       mime, content, ts, signature, me.keys.cpk, original=content)
        await self._dispatch(room, env)
        return {"seq": env.seq, "status": "in_transit" if env.status == "held" else env.status}

    async def _dispatch(self, room: Room, env: Envelope) -> None:
        room.envelopes.append(env)
        await self.hub.to_admin({"type": "transit", "room": room.code,
                                 "message": env.to_view(admin=True)})
        if room.intercept and env.origin == "participant":
            env.status = "held"
            await self.hub.to_role(room.code, env.sender, {
                "type": "message_status", "seq": env.seq, "status": "in_transit"})
            await self._room_changed(room)
        else:
            await self._deliver(room, env)

    async def _deliver(self, room: Room, env: Envelope) -> None:
        env.status = "delivered"
        seen = room.delivered_ids.setdefault(env.recipient, set())
        env.replay = env.id in seen
        seen.add(env.id)
        await self.hub.to_role(room.code, env.recipient,
                               {"type": "message_received", "message": env.to_view()})
        if env.origin == "participant":
            await self.hub.to_role(room.code, env.sender, {
                "type": "message_status", "seq": env.seq, "status": "delivered"})
        await self.hub.to_admin({"type": "message_updated", "room": room.code,
                                 "message": env.to_view(admin=True)})
        await self._room_changed(room)

    async def verify(self, code: str, token: str, seq: int, trusted_fp: str) -> dict:
        room, me = self.rooms.auth(code, token)
        env = self._find(room, seq)
        if env.recipient != me.role or env.status != "delivered":
            raise RoomError(404, "Message introuvable.")
        self._touch(room)
        valid, trace, fp = False, [], None
        if env.signature is not None and env.public_key is not None:
            data = signed_bytes(msg_id=env.id, ts=env.ts, kind=env.kind, name=env.name,
                                sender=env.sender, recipient=env.recipient, content=env.content)
            valid, trace = await run_in_threadpool(
                verify_message, env.public_key, data, env.signature)
            fp = fingerprint(env.public_key)
        trusted = _norm_fp(trusted_fp)
        if env.signature is None or env.public_key is None:
            verdict = "unsigned"
        elif not valid:
            verdict = "invalid"
        elif env.replay:
            verdict = "replay"
        elif not trusted:
            verdict = "unconfirmed"
        else:
            verdict = "authentic" if fp == trusted else "unknown_key"
        result = {"seq": seq, "verdict": verdict, "label": LABELS[verdict], "valid": valid,
                  "fingerprint": fp, "trusted_fingerprint": trusted or None}
        env.verifications[me.role] = result
        await self.hub.to_room(room.code, {"type": "message_verified", "seq": seq,
                                           "by": me.role, "verdict": verdict})
        await self.hub.to_admin({"type": "message_updated", "room": room.code,
                                 "message": env.to_view(admin=True)})
        return {**result, "trace": trace}

    # ---------------------------------------------------------------- admin
    def admin_login(self, password: str) -> str:
        if not secrets.compare_digest(password.encode(), self.admin_password.encode()):
            raise RoomError(401, "Mot de passe administrateur incorrect.")
        token = secrets.token_urlsafe(24)
        self._admin_tokens[token] = time.time() + ADMIN_TOKEN_TTL
        return token

    def admin_ok(self, token: str) -> bool:
        expiry = self._admin_tokens.get(token or "")
        if expiry is None or expiry < time.time():
            self._admin_tokens.pop(token or "", None)
            return False
        return True

    async def _admin(self) -> KeyPair:
        async with self._admin_lock:
            if self.admin_keys is None:
                self.admin_keys = await run_in_threadpool(new_keypair)
        return self.admin_keys

    def overview(self) -> dict:
        return {"rooms": [self.summary(r) for r in self.rooms.rooms.values()],
                "admin_fingerprint": self.admin_keys.fingerprint if self.admin_keys else None}

    def detail(self, code: str) -> dict:
        room = self.rooms.get(code)
        return {**self.summary(room), "envelopes": [e.to_view(admin=True) for e in room.envelopes]}

    async def set_intercept(self, code: str, enabled: bool) -> dict:
        room = self.rooms.get(code)
        room.intercept = enabled
        await self._room_changed(room)
        return self.summary(room)

    async def modify(self, code, seq, op, text="", file_b64="", filename="") -> dict:
        room = self.rooms.get(code)
        env = self._find(room, seq)
        if env.status != "held":
            raise RoomError(409, "Seul un message retenu peut être modifié : active l'interception.")
        if op == "flip_content_bit":
            raw = bytearray(env.content)
            raw[-1] ^= 1
            env.content = bytes(raw)
            env.history.append("Un bit du contenu a été inversé.")
        elif op == "replace_text":
            if env.kind != "text":
                raise RoomError(422, "Ce message n'est pas un texte.")
            _, _, env.content = self._content("text", text, "", "", "")
            env.history.append("Le texte a été remplacé.")
        elif op == "replace_file":
            env.name, env.mime, env.content = self._content("file", "", file_b64, filename, "")
            env.kind = "file"
            env.history.append(f"Le fichier a été remplacé par « {env.name} ».")
        elif op == "flip_signature_bit":
            if env.signature is None:
                raise RoomError(409, "Ce message n'a pas de signature.")
            sig = bytearray(env.signature)
            sig[5] ^= 1
            env.signature = bytes(sig)
            env.history.append("Un bit de la signature a été inversé.")
        elif op == "swap_public_key":
            env.public_key = (await self._admin()).cpk
            env.history.append("La clé publique a été remplacée par celle de l'admin.")
        elif op == "resign_with_admin_key":
            keys = await self._admin()
            data = signed_bytes(msg_id=env.id, ts=env.ts, kind=env.kind, name=env.name,
                                sender=env.sender, recipient=env.recipient, content=env.content)
            env.signature = await run_in_threadpool(sign_message, keys.esk, data)
            env.public_key = keys.cpk
            env.history.append("Le message a été re-signé avec la clé de l'admin (usurpation).")
        else:
            raise RoomError(422, "Opération inconnue.")
        await self.hub.to_admin({"type": "message_updated", "room": room.code,
                                 "message": env.to_view(admin=True)})
        return env.to_view(admin=True)

    async def release(self, code: str, seq: int) -> dict:
        room = self.rooms.get(code)
        env = self._find(room, seq)
        if env.status != "held":
            raise RoomError(409, "Ce message n'est pas retenu.")
        env.history.append("Libéré par l'admin.")
        await self._deliver(room, env)
        return env.to_view(admin=True)

    async def drop(self, code: str, seq: int) -> dict:
        room = self.rooms.get(code)
        env = self._find(room, seq)
        if env.status != "held":
            raise RoomError(409, "Ce message n'est pas retenu.")
        env.status = "dropped"
        env.history.append("Bloqué par l'admin (jamais livré).")
        await self.hub.to_role(room.code, env.sender,
                               {"type": "message_status", "seq": seq, "status": "dropped"})
        await self.hub.to_admin({"type": "message_updated", "room": room.code,
                                 "message": env.to_view(admin=True)})
        await self._room_changed(room)
        return env.to_view(admin=True)

    async def inject(self, code, to, claim_from, mode, kind, text, file_b64, filename, replay_seq):
        room = self.rooms.get(code)
        if to not in ("alice", "bob") or claim_from not in ("alice", "bob", "admin"):
            raise RoomError(422, "Destinataire ou expéditeur affiché invalide.")
        seq = len(room.envelopes) + 1
        if mode == "replay":
            src = self._find(room, replay_seq if replay_seq is not None else -1)
            if src.status != "delivered":
                raise RoomError(409, "Seul un message déjà livré peut être rejoué.")
            env = Envelope(src.id, seq, src.sender, src.recipient, src.kind, src.name, src.mime,
                           src.content, src.ts, src.signature, src.public_key, origin="admin")
            note = f"Rejeu du message n°{src.seq}."
        else:
            name, mime, content = self._content(kind, text, file_b64, filename, "")
            msg_id, ts = secrets.token_hex(8), int(time.time())
            signature = public_key = None
            if mode == "admin_key":
                keys = await self._admin()
                data = signed_bytes(msg_id=msg_id, ts=ts, kind=kind, name=name,
                                    sender=claim_from, recipient=to, content=content)
                signature = await run_in_threadpool(sign_message, keys.esk, data)
                public_key = keys.cpk
            elif mode == "forged_sig":
                donor = next((e for e in reversed(room.envelopes)
                              if e.sender == claim_from and e.signature and e.origin == "participant"), None)
                if donor is None:
                    raise RoomError(409, "Aucune signature de cet expéditeur à réutiliser pour l'instant.")
                signature, public_key = donor.signature, donor.public_key
            elif mode != "unsigned":
                raise RoomError(422, "Mode d'injection inconnu.")
            env = Envelope(msg_id, seq, claim_from, to, kind, name, mime, content, ts,
                           signature, public_key, origin="admin")
            note = f"Injecté par l'admin (mode {mode}), expéditeur affiché : {claim_from}."
        env.history.append(note)
        await self._dispatch(room, env)
        return env.to_view(admin=True)

    # -------------------------------------------------------------- upkeep
    async def purge(self) -> list[str]:
        expired = self.rooms.purge()
        for code in expired:
            await self.hub.close_room(code)
            await self.hub.to_admin({"type": "room_closed", "code": code})
        return expired


PLATFORM = Platform()
