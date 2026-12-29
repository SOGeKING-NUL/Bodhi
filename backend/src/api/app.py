"""Entry point of the Bodhi server."""

import logging
import os
from contextlib import asynccontextmanager

from dotenv import load_dotenv

load_dotenv()  # before our own imports, which read settings when they load

from fastapi import FastAPI  # noqa: E402
from fastapi.middleware.cors import CORSMiddleware  # noqa: E402

from src.api.auth import assert_auth_configured  # noqa: E402
from src.api.ratelimit import setup_rate_limiting  # noqa: E402
from src.api.sessions import REPORTS, router as sessions_router  # noqa: E402
from src.api.users import router as users_router  # noqa: E402
from src.cache import SessionStore  # noqa: E402
from src.graph import build_interview_graph  # noqa: E402
from src.live import ACTIVE  # noqa: E402
from src.services.llm import create_llm  # noqa: E402
from src.storage import BodhiStorage  # noqa: E402

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")
logging.getLogger("httpx").setLevel(logging.WARNING)


@asynccontextmanager
async def lifespan(app: FastAPI):
    assert_auth_configured()
    for name in ("DATABASE_URL", "OPENROUTER_API_KEY", "SARVAM_API_KEY"):
        if not os.getenv(name):
            raise RuntimeError(f"{name} is required")
    app.state.storage = BodhiStorage(os.environ["DATABASE_URL"])
    app.state.storage.init_tables()
    app.state.store = await SessionStore.create(os.getenv("REDIS_URL", "redis://localhost:6379"))
    app.state.graph = build_interview_graph(create_llm())
    app.state.sarvam_key = os.environ["SARVAM_API_KEY"]
    yield
    await app.state.store.close()
    app.state.storage.close()


app = FastAPI(title="Bodhi API", version="2.0.0", lifespan=lifespan)

_origins = [o.strip() for o in os.getenv("BODHI_ALLOWED_ORIGINS", "").split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=_origins or ["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
setup_rate_limiting(app)
app.include_router(sessions_router)
app.include_router(users_router)


@app.get("/health")
@app.get("/api/health")
async def health():
    # busy: calls and reports a restart would interrupt. deploy/update.sh waits for 0.
    return {"status": "ok", "sessions_survive_restart": app.state.store.durable, "busy": len(ACTIVE) + len(REPORTS)}
