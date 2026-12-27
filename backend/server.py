"""MAYO platform entry point: lab + rooms + admin.

Run from this folder:  uvicorn server:app --reload
"""

import asyncio
import os
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from pathlib import Path

from api import index as legacy_lab_page
from api import router as lab_router
from realtime.rooms import RoomError
from realtime.routes import router as realtime_router
from realtime.service import PLATFORM


async def _reaper() -> None:
    while True:
        await asyncio.sleep(60)
        await PLATFORM.purge()


@asynccontextmanager
async def lifespan(_: FastAPI):
    if PLATFORM.password_generated:
        print(f"[mayo] ADMIN_PASSWORD non défini. Mot de passe admin temporaire : {PLATFORM.admin_password}")
    task = asyncio.create_task(_reaper())
    yield
    task.cancel()


app = FastAPI(
    title="MAYO Platform",
    lifespan=lifespan,
    # /docs est la page Docs du frontend : la doc interactive de l'API passe sous /api.
    docs_url="/api/docs",
    redoc_url=None,
    openapi_url="/api/openapi.json",
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[o for o in os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",") if o],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(RoomError)
async def room_error_handler(_: Request, error: RoomError) -> JSONResponse:
    return JSONResponse({"detail": error.detail}, status_code=error.status)


app.include_router(lab_router)
app.include_router(realtime_router)
app.add_api_route("/legacy-lab", legacy_lab_page, methods=["GET"])

# --- Front React compilé (npm run build) servi par le même serveur ----------
DIST = Path(__file__).resolve().parent.parent / "frontend" / "dist"
if DIST.is_dir():
    app.mount("/assets", StaticFiles(directory=DIST / "assets"), name="assets")

    @app.get("/{path:path}", include_in_schema=False)
    def spa(path: str) -> FileResponse:
        """Serve built files, falling back to index.html for client-side routes."""
        if path.startswith(("api/", "ws/")):
            raise RoomError(404, "Route inconnue.")
        candidate = (DIST / path).resolve()
        if path and candidate.is_file() and candidate.is_relative_to(DIST.resolve()):
            return FileResponse(candidate)
        return FileResponse(DIST / "index.html")
