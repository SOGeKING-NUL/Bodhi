"""Interviews and group discussions: create, join live, end, read the report."""

import asyncio
import logging
from typing import Literal

from fastapi import APIRouter, HTTPException, Request, WebSocket, WebSocketDisconnect
from fastapi.responses import JSONResponse, Response
from pydantic import BaseModel, Field, field_validator

from src import judge, report
from src.api.auth import authenticate_websocket
from src.api.deps import Storage, Store, UserId
from src.cache import TTL_SEC
from src.gd import GDSession, pick_peers
from src.gd_report import build_gd_report
from src.interview import InterviewSession, new_state
from src.live import ACTIVE
from src.personas import DEFAULT_PERSONA, PERSONAS
from src.storage import new_id

log = logging.getLogger("bodhi.api")
router = APIRouter(prefix="/api", tags=["sessions"])

# In-process work keyed by session id. ponytail: fine for the single worker we run;
# with several, plans would simply be skipped and reports could be built twice.
PLANS: dict[str, asyncio.Task] = {}
REPORTS: dict[str, asyncio.Task] = {}
FAILED: set[str] = set()
# Sessions someone walked away from, waiting to be closed for them. ponytail: lost on a restart, as
# PLANS is; a sweep over the store would survive that.
ABANDONED: dict[str, asyncio.Task] = {}
ABANDONED_AFTER_SEC = TTL_SEC / 2      # an hour: long enough to come back from a power cut, and the session is still stored


class _Setup(BaseModel):
    name: str = Field(min_length=1, max_length=60)
    language: Literal["en", "hinglish", "hi"] = "en"

    @field_validator("name", "company", "role", "topic", mode="before", check_fields=False)
    @classmethod
    def _one_line(cls, v):
        """These go into the prompt, so they stay a single trimmed line."""
        return " ".join(v.split()) if isinstance(v, str) else v


class InterviewSetup(_Setup):
    company: str = Field(min_length=1, max_length=80)
    role: str = Field(min_length=1, max_length=80)
    experience: Literal["fresher", "1-3", "3-6", "6+"] = "fresher"
    persona: str = DEFAULT_PERSONA
    jd: str = Field("", max_length=20_000)
    quick: bool = False
    use_resume: bool = True


class DiscussionSetup(_Setup):
    topic: str = Field(min_length=4, max_length=200)
    minutes: Literal[5, 8, 12] = 8


@router.post("/interviews", status_code=201)
async def create_interview(body: InterviewSetup, user_id: UserId, storage: Storage, store: Store):
    if body.persona not in PERSONAS:
        raise HTTPException(422, "Unknown interviewer")
    profile = await asyncio.to_thread(storage.get_profile, user_id)
    setup = {
        **body.model_dump(exclude={"use_resume"}), "name": body.name.split()[0], "full_name": " ".join(body.name.split()),  # spoken to by first name; the sheet carries the whole name
        "resume": profile["professional_summary"] if body.use_resume and profile["has_resume"] else {},
    }
    state = new_state(setup)
    session = {"id": new_id(), "kind": "interview", "user_id": user_id, "setup": setup, "state": state, "elapsed": 0.0}
    await asyncio.to_thread(
        storage.create_session, session["id"], kind="interview", title=f"{body.role} at {body.company}",
        name=body.name, company=body.company, role=body.role, clerk_user_id=user_id,
    )
    await store.save(session)
    # Planned while they check their microphone, so joining does not wait for it.
    task = PLANS[session["id"]] = asyncio.create_task(judge.make_plan(setup))
    task.add_done_callback(lambda t: t.cancelled() or t.exception())
    asyncio.get_running_loop().call_later(1800, PLANS.pop, session["id"], None)
    return {"id": session["id"]}


@router.post("/discussions", status_code=201)
async def create_discussion(body: DiscussionSetup, user_id: UserId, storage: Storage, store: Store):
    setup = {**body.model_dump(), "name": body.name.split()[0], "full_name": " ".join(body.name.split()), "peers": pick_peers()}
    session = {"id": new_id(), "kind": "gd", "user_id": user_id, "setup": setup, "turns": [], "elapsed": 0.0}
    await asyncio.to_thread(
        storage.create_session, session["id"], kind="gd", title=body.topic,
        name=body.name, company="", role="Group discussion", clerk_user_id=user_id,
    )
    await store.save(session)
    return {"id": session["id"]}


async def _owned(session_id: str, user_id: str, storage) -> dict:
    """The session's permanent row. Someone else's session looks like a missing one."""
    row = await asyncio.to_thread(storage.get_session, session_id)
    if row is None or row["clerk_user_id"] != user_id:
        raise HTTPException(404, "Session not found")
    return row


@router.get("/sessions/{session_id}")
async def get_session(session_id: str, user_id: UserId, storage: Storage, store: Store):
    row = await _owned(session_id, user_id, storage)
    live = await store.load(session_id)
    status = "ended" if row["ended_at"] else "live" if live else "expired"
    shown = ("name", "company", "role", "persona", "language", "quick", "topic", "minutes")
    setup = {k: v for k, v in (live or {}).get("setup", {}).items() if k in shown}
    return {"id": session_id, "kind": row["kind"], "title": row["title"], "status": status, "setup": setup,
            "started": bool(live and live.get("elapsed", 0) > 0)}


@router.websocket("/sessions/{session_id}/ws")
async def join(ws: WebSocket, session_id: str):
    app = ws.app.state
    try:
        user_id = await authenticate_websocket(ws)
    except WebSocketDisconnect:
        return
    if not user_id:
        return await ws.close(4401)
    if (old := ACTIVE.get(session_id)) and old.session["user_id"] == user_id:
        await old.hand_over()
    session = await app.store.load(session_id)
    if not session or session["user_id"] != user_id:
        return await ws.close(4404)
    if timer := ABANDONED.pop(session_id, None):
        timer.cancel()
        session = await app.store.load(session_id)  # it may have been closing just then
    if session.get("ended"):
        return await ws.close(4410)

    async def on_end(finished: dict) -> None:
        await _finish(finished, app)

    if session["kind"] == "gd":
        room = GDSession(ws, session, app.store, app.sarvam_key, on_end)
    else:
        room = InterviewSession(ws, session, app.store, app.sarvam_key, app.graph, PLANS.get(session_id), on_end)
    try:
        await room.run()
    finally:
        if not session.get("ended"):
            if timer := ABANDONED.pop(session_id, None):
                timer.cancel()
            ABANDONED[session_id] = asyncio.create_task(_finish_if_abandoned(session_id, app))


def _spoke(session: dict) -> bool:
    if session["kind"] == "gd":
        return any(t["who"] == "you" for t in session["turns"])
    return any(line["who"] != "interviewer" for line in report.transcript(session["state"]["messages"]))


async def _finish_if_abandoned(session_id: str, app) -> None:
    """Close a session nobody came back to, so that what they did say still gets a report."""
    await asyncio.sleep(ABANDONED_AFTER_SEC)
    try:
        session = await app.store.load(session_id)
        if session_id in ACTIVE or not session or session.get("ended"):
            return
        if _spoke(session):
            session["ended"] = True
            await app.store.save(session)
            await _finish(session, app)
            log.info("[%s] left unfinished, report started", session_id)
    except Exception:  # noqa: BLE001
        log.exception("[%s] could not close an abandoned session", session_id)
    finally:
        if ABANDONED.get(session_id) is asyncio.current_task():
            del ABANDONED[session_id]


# ── ending and reporting ──────────────────────────────────────────

async def _finish(session: dict, app) -> None:
    await asyncio.to_thread(app.storage.mark_ended, session["id"])
    PLANS.pop(session["id"], None)
    _start_report(session, app)


def _start_report(session: dict, app) -> None:
    """Does nothing while a report for this session is already being written."""
    sid = session["id"]
    if sid in REPORTS:
        return

    async def build() -> None:
        try:
            make = build_gd_report if session["kind"] == "gd" else report.build_interview_report
            data = await make(session)
            await asyncio.to_thread(app.storage.save_report, sid, data["overall_score"], data["summary"], data)
        except Exception:  # noqa: BLE001
            log.exception("[%s] report failed", sid)
            FAILED.add(sid)
        finally:
            REPORTS.pop(sid, None)

    FAILED.discard(sid)
    REPORTS[sid] = asyncio.create_task(build())


@router.post("/sessions/{session_id}/end")
async def end_session(session_id: str, request: Request, user_id: UserId, storage: Storage, store: Store):
    row = await _owned(session_id, user_id, storage)
    if row["report_data"]:
        return {"status": "ready"}
    if room := ACTIVE.get(session_id):
        await room.hand_over()
    session = await store.load(session_id)
    if session is None:
        raise HTTPException(410, "This session has expired")
    session["ended"] = True
    await store.save(session)
    await _finish(session, request.app.state)
    return {"status": "pending"}


async def _report(session_id: str, user_id: str, storage) -> tuple[dict, dict | None]:
    row = await _owned(session_id, user_id, storage)
    data = row["report_data"]
    return row, report.from_legacy(data) if data and "kind" not in data else data


@router.get("/sessions/{session_id}/report")
async def get_report(session_id: str, request: Request, user_id: UserId, storage: Storage, store: Store, retry: bool = False):
    row, data = await _report(session_id, user_id, storage)
    if data:
        return {"status": "ready", "started_at": row["started_at"], "report": data}
    if session_id in FAILED and not retry:
        return {"status": "failed"}
    session = await store.load(session_id)
    if session is None or not session.get("ended"):
        raise HTTPException(404, "There is no report for this session")
    _start_report(session, request.app.state)  # picks the work up again after a restart
    return JSONResponse({"status": "pending"}, 202)


@router.get("/sessions/{session_id}/report.pdf")
async def get_report_pdf(session_id: str, user_id: UserId, storage: Storage):
    from src.pdf import render

    _, data = await _report(session_id, user_id, storage)
    if not data:
        raise HTTPException(404, "There is no report for this session")
    body = await asyncio.to_thread(render, data)
    return Response(body, media_type="application/pdf",
                    headers={"Content-Disposition": f'attachment; filename="bodhi-report-{session_id[:8]}.pdf"'})
