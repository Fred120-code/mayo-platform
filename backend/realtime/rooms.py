"""Room registry: codes, participants, tokens and expiry."""

import os
import secrets
import time

from realtime.models import ROLES, Participant, Room

CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"  # no O/0, I/1, L
ROOM_TTL = int(os.getenv("ROOM_TTL_SECONDS", "1800"))
MAX_ROOMS = int(os.getenv("MAX_ROOMS", "100"))


class RoomError(Exception):
    """Domain error carrying an HTTP status and a French message."""

    def __init__(self, status: int, detail: str) -> None:
        super().__init__(detail)
        self.status = status
        self.detail = detail


def normalize_code(code: str) -> str:
    """Accept ``k7m4qx``, ``K7M 4QX`` or ``K7M-4QX``."""
    raw = "".join(ch for ch in code.upper() if ch.isalnum())
    return f"{raw[:3]}-{raw[3:]}" if len(raw) == 6 else code.upper().strip()


def _clean_name(name: str, default: str) -> str:
    return " ".join(name.split())[:30] or default


class RoomManager:
    def __init__(self) -> None:
        self.rooms: dict[str, Room] = {}

    def create(self, name: str) -> tuple[Room, Participant]:
        if len(self.rooms) >= MAX_ROOMS:
            raise RoomError(503, "Le serveur est plein, réessaie dans quelques minutes.")
        while True:
            raw = "".join(secrets.choice(CODE_ALPHABET) for _ in range(6))
            code = f"{raw[:3]}-{raw[3:]}"
            if code not in self.rooms:
                break
        room = Room(code=code)
        alice = Participant("alice", _clean_name(name, "Alice"))
        room.participants["alice"] = alice
        self.rooms[code] = room
        return room, alice

    def get(self, code: str) -> Room:
        room = self.rooms.get(normalize_code(code))
        if room is None:
            raise RoomError(404, "Salle introuvable ou expirée.")
        return room

    def join(self, code: str, name: str) -> tuple[Room, Participant]:
        room = self.get(code)
        if "bob" in room.participants:
            raise RoomError(409, "Cette salle est déjà complète.")
        bob = Participant("bob", _clean_name(name, "Bob"))
        room.participants["bob"] = bob
        room.last_active = time.time()
        return room, bob

    def auth(self, code: str, token: str) -> tuple[Room, Participant]:
        room = self.get(code)
        for role in ROLES:
            person = room.participants.get(role)
            if person and secrets.compare_digest(person.token, token or ""):
                return room, person
        raise RoomError(401, "Jeton invalide pour cette salle.")

    def purge(self) -> list[str]:
        """Remove idle rooms and return their codes."""
        now = time.time()
        expired = [c for c, r in self.rooms.items() if now - r.last_active > ROOM_TTL]
        for code in expired:
            del self.rooms[code]
        return expired
