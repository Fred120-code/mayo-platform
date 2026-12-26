"""WebSocket registry: who is connected and how to push events to them."""

from fastapi import WebSocket


class Hub:
    def __init__(self) -> None:
        self._rooms: dict[str, dict[str, set[WebSocket]]] = {}
        self._admins: set[WebSocket] = set()

    def add(self, code: str, role: str, ws: WebSocket) -> None:
        self._rooms.setdefault(code, {}).setdefault(role, set()).add(ws)

    def remove(self, code: str, role: str, ws: WebSocket) -> None:
        self._rooms.get(code, {}).get(role, set()).discard(ws)

    def add_admin(self, ws: WebSocket) -> None:
        self._admins.add(ws)

    def remove_admin(self, ws: WebSocket) -> None:
        self._admins.discard(ws)

    def online(self, code: str) -> set[str]:
        return {r for r, s in self._rooms.get(code, {}).items() if s}

    @staticmethod
    async def _push(sockets: set[WebSocket], event: dict) -> None:
        for ws in list(sockets):
            try:
                await ws.send_json(event)
            except Exception:  # closed or broken connection
                sockets.discard(ws)

    async def to_role(self, code: str, role: str, event: dict) -> None:
        await self._push(self._rooms.get(code, {}).get(role, set()), event)

    async def to_room(self, code: str, event: dict) -> None:
        for sockets in list(self._rooms.get(code, {}).values()):
            await self._push(sockets, event)

    async def to_admin(self, event: dict) -> None:
        await self._push(self._admins, event)

    async def close_room(self, code: str) -> None:
        for sockets in self._rooms.pop(code, {}).values():
            for ws in list(sockets):
                try:
                    await ws.close(code=4000)
                except Exception:
                    pass
