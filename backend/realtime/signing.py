"""Signed-message format and MAYO helpers shared by the whole platform."""

import hashlib
import json
import struct
from dataclasses import dataclass
from functools import lru_cache

from keys.expand_public import expand_public_key
from keys.expand_secret import expand_secret_key
from keys.keygen import generate_keypair
from scheme.sign import sign
from scheme.verify import verify

SIGNATURE_BYTES = 321    # MAYO1
PUBLIC_KEY_BYTES = 1168  # MAYO1
FORMAT_TAG = "MAYO-MSG-1"


@dataclass(frozen=True)
class KeyPair:
    """A participant's key material kept on the server (demo only)."""

    cpk: bytes
    esk: bytes
    fingerprint: str


def fingerprint(cpk: bytes) -> str:
    """Return a short, human-comparable fingerprint such as ``A214-1057-8234-1920``."""
    digest = hashlib.sha256(cpk).hexdigest()[:16].upper()
    return "-".join(digest[i:i + 4] for i in range(0, 16, 4))


def new_keypair() -> KeyPair:
    """Generate and expand a MAYO1 key pair (CPU-bound, about one second)."""
    cpk, csk = generate_keypair()
    return KeyPair(cpk, expand_secret_key(csk), fingerprint(cpk))


def signed_bytes(
    *,
    msg_id: str,
    ts: int,
    kind: str,
    name: str,
    sender: str,
    recipient: str,
    content: bytes,
) -> bytes:
    """Return the canonical bytes covered by the signature.

    Every displayed field is bound to the signature, so changing the content,
    the claimed sender, the recipient, the date or the message id breaks it.
    The message id and date also make replays detectable.
    """
    head = json.dumps(
        [FORMAT_TAG, msg_id, ts, kind, name, sender, recipient],
        separators=(",", ":"),
        ensure_ascii=False,
    ).encode("utf-8")
    return struct.pack(">I", len(head)) + head + content


def sign_message(esk: bytes, data: bytes) -> bytes:
    """Sign canonical message bytes with an expanded secret key."""
    return sign(esk, data)


@lru_cache(maxsize=64)
def _expanded(cpk: bytes) -> bytes:
    return expand_public_key(cpk)


def verify_message(
    cpk: bytes, data: bytes, signature: bytes
) -> tuple[bool, list[dict]]:
    """Verify a signature; return ``(valid, trace_steps)``."""
    if len(cpk) != PUBLIC_KEY_BYTES or len(signature) != SIGNATURE_BYTES:
        return False, []
    result, trace = verify(_expanded(cpk), data, signature, return_trace=True)
    return result == 0, trace.to_dict()["steps"]
