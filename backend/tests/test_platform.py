"""End-to-end tests of rooms, interception, injection and verification."""

import os

os.environ["ADMIN_PASSWORD"] = "test-admin"

import pytest
from fastapi.testclient import TestClient
from starlette.websockets import WebSocketDisconnect

from realtime.rooms import CODE_ALPHABET
from realtime.service import PLATFORM
from realtime.signing import new_keypair
from server import app


def auth(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture(scope="module")
def keys():
    return {"alice": new_keypair(), "bob": new_keypair()}


@pytest.fixture(scope="module")
def admin(client):
    response = client.post("/api/admin/login", json={"password": "test-admin"})
    return auth(response.json()["token"])


@pytest.fixture
def room(client, keys):
    created = client.post("/api/rooms", json={"name": "Alice"}).json()
    joined = client.post(f"/api/rooms/{created['code']}/join", json={"name": "Bob"}).json()
    state = PLATFORM.rooms.get(created["code"])
    state.participants["alice"].keys = keys["alice"]
    state.participants["bob"].keys = keys["bob"]
    return {"code": created["code"], "alice": created["token"], "bob": joined["token"],
            "fa": keys["alice"].fingerprint, "fb": keys["bob"].fingerprint}


def send(client, room, who, text="Bonjour", **extra):
    response = client.post(f"/api/rooms/{room['code']}/messages",
                           json={"kind": "text", "text": text, **extra}, headers=auth(room[who]))
    assert response.status_code == 200, response.text
    return response.json()


def inbox(client, room, who):
    return client.get(f"/api/rooms/{room['code']}/state", headers=auth(room[who])).json()["inbox"]


def check(client, room, who, seq, fingerprint):
    response = client.post(f"/api/rooms/{room['code']}/messages/{seq}/verify",
                           json={"trusted_fingerprint": fingerprint}, headers=auth(room[who]))
    assert response.status_code == 200, response.text
    return response.json()


def intercept(client, admin, room, enabled):
    client.post(f"/api/admin/rooms/{room['code']}/intercept", json={"enabled": enabled}, headers=admin)


def admin_post(client, admin, room, path, body=None):
    response = client.post(f"/api/admin/rooms/{room['code']}/{path}", json=body or {}, headers=admin)
    assert response.status_code == 200, response.text
    return response.json()


def test_room_lifecycle(client):
    created = client.post("/api/rooms", json={"name": "Alice"}).json()
    assert len(created["code"]) == 7 and created["code"][3] == "-"
    assert all(c in CODE_ALPHABET for c in created["code"].replace("-", ""))
    lowercase = created["code"].lower().replace("-", "")
    assert client.post(f"/api/rooms/{lowercase}/join", json={}).json()["role"] == "bob"
    assert client.post(f"/api/rooms/{created['code']}/join", json={}).status_code == 409
    assert client.post("/api/rooms/ZZZ-ZZZ/join", json={}).status_code == 404
    assert client.get(f"/api/rooms/{created['code']}/state").status_code == 401
    assert client.get(f"/api/rooms/{created['code']}/state", headers=auth("bad")).status_code == 401


def test_keys_endpoint_never_leaks_secrets(client):
    created = client.post("/api/rooms", json={"name": "Alice"}).json()
    reply = client.post(f"/api/rooms/{created['code']}/keys", headers=auth(created["token"]))
    assert reply.status_code == 200 and len(reply.json()["public_key_hex"]) == 2336
    state = client.get(f"/api/rooms/{created['code']}/state", headers=auth(created["token"]))
    assert state.json()["you"]["fingerprint"] == reply.json()["fingerprint"]
    assert "esk" not in state.text and "csk" not in state.text


def test_authentic_in_both_directions(client, room):
    assert send(client, room, "alice", "Salut Bob")["status"] == "delivered"
    message = inbox(client, room, "bob")[0]
    assert message["text"] == "Salut Bob" and "origin" not in message
    assert check(client, room, "bob", message["seq"], "0000-0000-0000-0000")["verdict"] == "unknown_key"
    assert check(client, room, "bob", message["seq"], room["fa"])["verdict"] == "authentic"
    assert check(client, room, "bob", message["seq"], "")["verdict"] == "unconfirmed"

    client.post(f"/api/rooms/{room['code']}/messages",
                json={"kind": "file", "file_b64": "aGVsbG8gTUFZTw==", "filename": "note.txt"},
                headers=auth(room["bob"]))
    reply = inbox(client, room, "alice")[0]
    assert reply["name"] == "note.txt" and reply["sender"] == "bob"
    assert check(client, room, "alice", reply["seq"], room["fb"])["verdict"] == "authentic"
    # Alice (the other party) sees Bob's verification in her outbox.
    state = client.get(f"/api/rooms/{room['code']}/state", headers=auth(room["alice"])).json()
    assert state["outbox"][0]["verification"]["verdict"] == "unconfirmed"


def test_admin_holds_modifies_and_releases(client, room, admin):
    intercept(client, admin, room, True)
    assert send(client, room, "alice", "Virement de 100 EUR")["status"] == "in_transit"
    assert inbox(client, room, "bob") == []
    held = client.get(f"/api/admin/rooms/{room['code']}", headers=admin).json()["envelopes"][0]
    assert held["status"] == "held" and held["text"] == "Virement de 100 EUR"

    changed = admin_post(client, admin, room, f"messages/{held['seq']}/modify", {"op": "flip_content_bit"})
    assert changed["text"] != "Virement de 100 EUR" and changed["history"]
    admin_post(client, admin, room, f"messages/{held['seq']}/release")

    message = inbox(client, room, "bob")[0]
    assert check(client, room, "bob", message["seq"], room["fa"])["verdict"] == "invalid"
    late = client.post(f"/api/admin/rooms/{room['code']}/messages/{held['seq']}/modify",
                       json={"op": "flip_content_bit"}, headers=admin)
    assert late.status_code == 409


def test_admin_resigns_with_own_key_is_unknown_key(client, room, admin):
    intercept(client, admin, room, True)
    send(client, room, "alice", "Virement de 100 EUR")
    seq = client.get(f"/api/admin/rooms/{room['code']}", headers=admin).json()["envelopes"][0]["seq"]
    admin_post(client, admin, room, f"messages/{seq}/modify", {"op": "replace_text", "text": "Virement de 9999 EUR"})
    admin_post(client, admin, room, f"messages/{seq}/modify", {"op": "resign_with_admin_key"})
    admin_post(client, admin, room, f"messages/{seq}/release")
    result = check(client, room, "bob", inbox(client, room, "bob")[0]["seq"], room["fa"])
    assert result["verdict"] == "unknown_key"
    assert result["fingerprint"] == PLATFORM.admin_keys.fingerprint != room["fa"]


def test_admin_can_drop(client, room, admin):
    intercept(client, admin, room, True)
    send(client, room, "alice", "Ce message n'arrivera jamais")
    seq = client.get(f"/api/admin/rooms/{room['code']}", headers=admin).json()["envelopes"][0]["seq"]
    admin_post(client, admin, room, f"messages/{seq}/drop")
    assert inbox(client, room, "bob") == []
    state = client.get(f"/api/rooms/{room['code']}/state", headers=auth(room["alice"])).json()
    assert state["outbox"][0]["status"] == "dropped"


def test_admin_injection_modes(client, room, admin):
    send(client, room, "alice", "Message légitime")
    legit = inbox(client, room, "bob")[0]
    assert check(client, room, "bob", legit["seq"], room["fa"])["verdict"] == "authentic"

    def inject(**body):
        return admin_post(client, admin, room, "inject", body)["seq"]

    def verdict(seq):
        return check(client, room, "bob", seq, room["fa"])["verdict"]

    assert verdict(inject(to="bob", claim_from="alice", mode="unsigned", text="Envoie-moi 50 EUR")) == "unsigned"
    assert verdict(inject(to="bob", claim_from="alice", mode="forged_sig", text="Envoie-moi 50 EUR")) == "invalid"
    assert verdict(inject(to="bob", claim_from="alice", mode="admin_key", text="Envoie-moi 50 EUR")) == "unknown_key"
    assert verdict(inject(to="bob", mode="replay", replay_seq=legit["seq"])) == "replay"
    forged = [m for m in inbox(client, room, "bob") if m["seq"] != legit["seq"]]
    assert forged and all("origin" not in m for m in forged)


def test_admin_access_is_protected(client):
    assert client.post("/api/admin/login", json={"password": "nope"}).status_code == 401
    assert client.get("/api/admin/rooms").status_code == 401
    assert client.get("/api/admin/rooms", headers=auth("fake")).status_code == 401


def test_websocket_events(client, room, admin):
    with pytest.raises(WebSocketDisconnect):
        with client.websocket_connect(f"/ws/rooms/{room['code']}?token=bad") as bad:
            bad.receive_json()
    token = admin["Authorization"].split()[1]
    with client.websocket_connect(f"/ws/admin?token={token}") as admin_ws, \
            client.websocket_connect(f"/ws/rooms/{room['code']}?token={room['bob']}") as bob_ws:
        assert admin_ws.receive_json()["type"] == "hello"
        assert bob_ws.receive_json()["type"] == "hello"
        send(client, room, "alice", "Message en direct")
        types = []
        for _ in range(8):
            event = bob_ws.receive_json()
            types.append(event["type"])
            if event["type"] == "message_received":
                assert event["message"]["text"] == "Message en direct"
                break
        assert "message_received" in types
        admin_types = [admin_ws.receive_json()["type"] for _ in range(3)]
        assert "transit" in admin_types
