"""Plain data structures of the platform (in-memory, no database)."""

import base64
import secrets
import time
from dataclasses import dataclass, field

from realtime.signing import KeyPair

ROLES = ("alice", "bob")


@dataclass
class Participant:
    role: str
    name: str
    token: str = field(default_factory=lambda: secrets.token_urlsafe(24))
    keys: KeyPair | None = None


@dataclass
class Envelope:
    """A message or file travelling through the platform.

    ``seq`` is the room-unique handle. ``id`` is the cryptographic message id
    inside the signed bytes; a replay is a second envelope with the same id.
    """

    id: str
    seq: int
    sender: str
    recipient: str
    kind: str
    name: str
    mime: str
    content: bytes
    ts: int
    signature: bytes | None
    public_key: bytes | None
    origin: str = "participant"  # "participant" or "admin"
    status: str = "held"  # "held", "delivered" or "dropped"
    replay: bool = False
    original: bytes = b""  # what the sender really sent (admin edits never change it)
    history: list[str] = field(default_factory=list)
    verifications: dict[str, dict] = field(default_factory=dict)

    def to_view(self, *, admin: bool = False) -> dict:
        """Serialize for the network. Admin views add what participants never see."""
        view = {
            "seq": self.seq,
            "id": self.id,
            "sender": self.sender,
            "recipient": self.recipient,
            "kind": self.kind,
            "name": self.name,
            "mime": self.mime,
            "ts": self.ts,
            "signature_hex": self.signature.hex() if self.signature else None,
            "public_key_hex": self.public_key.hex() if self.public_key else None,
            "content_b64": base64.b64encode(self.content).decode(),
            "text": (
                self.content.decode("utf-8", errors="replace")
                if self.kind == "text"
                else None
            ),
        }
        if admin:
            view.update(
                status=self.status,
                origin=self.origin,
                history=list(self.history),
                replay=self.replay,
                verifications=dict(self.verifications),
            )
        return view


@dataclass
class Room:
    code: str
    created: float = field(default_factory=time.time)
    last_active: float = field(default_factory=time.time)
    participants: dict[str, Participant] = field(default_factory=dict)
    intercept: bool = False
    envelopes: list[Envelope] = field(default_factory=list)
    delivered_ids: dict[str, set[str]] = field(default_factory=dict)
