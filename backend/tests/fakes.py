"""Stand-ins for everything outside this process, shared by the test_ports_* and
test_socket_* files. Import this before anything from src: it clears the settings
that could point a test at a real database, Redis or paid API."""

import asyncio
import faulthandler
import itertools
import json
import os
import socket
import time
from contextlib import ExitStack, contextmanager
from typing import Literal, get_args, get_origin
from unittest.mock import patch

for _name in ("DATABASE_URL", "REDIS_URL", "SARVAM_API_KEY", "SARVAM_WS_URL", "CLERK_FRONTEND_API_URL",
              "BODHI_ALLOW_ANONYMOUS_AUTH"):
    os.environ.pop(_name, None)
os.environ["OPENROUTER_API_KEY"] = "test"


def _no_network(host, *_a, **_k):
    raise OSError(f"a test tried to reach {host}")


# Every connection by name starts here, so forgetting to fake something fails loudly.
socket.getaddrinfo = _no_network

from fastapi import FastAPI  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from langchain_core.messages import AIMessageChunk  # noqa: E402
from langchain_core.outputs import ChatGenerationChunk  # noqa: E402
from langchain_openai import ChatOpenAI  # noqa: E402
from pydantic import BaseModel  # noqa: E402

_ids = itertools.count()


def run_all(tests: dict) -> None:
    """`python -m tests.test_x` runs that file's tests, as in test_core. A test that hangs is
    stopped after two minutes with a trace of where it was."""
    for name, test in list(tests.items()):
        if name.startswith("test_"):
            faulthandler.dump_traceback_later(120, exit=True)
            test()
            faulthandler.cancel_dump_traceback_later()
            print("ok", name, flush=True)


# ── the model ─────────────────────────────────────────────────────

def call(name: str, args: str = "{}") -> AIMessageChunk:
    """A tool call, the way a provider streams one."""
    return AIMessageChunk("", tool_call_chunks=[
        {"name": name, "args": args, "id": f"call_{next(_ids)}", "index": 0, "type": "tool_call_chunk"}])


def _chunks(pieces):
    for p in pieces:
        yield ChatGenerationChunk(message=AIMessageChunk(p) if isinstance(p, str) else p.model_copy())


def model_says(*pieces):
    """Replaces the network call under our model class: every request streams these pieces."""
    async def stream(_self, *_a, **_k):
        for chunk in _chunks(pieces):
            yield chunk
    return patch.object(ChatOpenAI, "_astream", stream)


# ── the rest of the outside world ─────────────────────────────────

def example(kind):
    """Something valid for a field type, or a whole filled-in model."""
    if isinstance(kind, type) and issubclass(kind, BaseModel):
        return kind(**{name: example(f.annotation) for name, f in kind.model_fields.items()})
    if get_origin(kind) is Literal:
        return get_args(kind)[-1]
    if get_origin(kind) is list:
        return [example(get_args(kind)[0])]
    return {bool: True, str: "an example", int: 3, float: 3.0}[kind]


async def ask(schema, _system, _user, **_k):
    """In place of llm.ask: planning, scoring and report writing answer at once."""
    return example(schema)


class Storage:
    """The Postgres tables, as dicts."""

    def __init__(self):
        self.rows: dict[str, dict] = {}

    def create_session(self, session_id, *, kind, title, name, company, role, clerk_user_id):
        self.rows[session_id] = dict(id=session_id, kind=kind, title=title, clerk_user_id=clerk_user_id,
                                     started_at=time.time(), ended_at=None, report_data=None)

    def mark_ended(self, session_id):
        self.rows[session_id]["ended_at"] = time.time()

    def save_report(self, session_id, score, summary, report):
        self.rows[session_id].update(report_data=json.loads(json.dumps(report)), overall_score=score, summary=summary)

    def get_session(self, session_id):
        return self.rows.get(session_id)

    def get_profile(self, clerk_user_id):
        return {"professional_summary": {}, "has_resume": False}


class STT:
    """Speech recognition that reads the words straight out of the audio frame: see Browser.speak."""

    def __init__(self, api_key, language="en", keyterms=None, manual=False):
        self._events: asyncio.Queue = asyncio.Queue()

    async def events(self):
        while True:
            yield await self._events.get()

    async def audio(self, pcm):
        if text := pcm.decode().strip("\0 "):
            for event in ("vad.speech_start", "transcript.partial", "vad.speech_end", "transcript.final"):
                self._events.put_nowait({"event": event, "text": text})

    async def start(self): ...
    async def stop(self): ...
    async def close(self): ...


class TTS:
    """A voice that takes no time and says nothing."""
    down = False    # see world(voice_down=True)

    def __init__(self, api_key, voice, language="en", pace=1.0): ...
    async def connect(self): ...
    async def close(self): ...

    async def stream(self, sentences):
        if TTS.down:
            raise ConnectionError("speech synthesis failed")
        seq = 0
        async for _ in sentences:
            yield seq, b"\0\0" * 8
            seq += 1

    async def say(self, text):
        return b"\0\0"


class Closed(Exception):
    """The server closed the socket; args[0] is the code."""


class Browser:
    """One joined socket, behaving as the page does: it plays each sentence as it arrives
    and reports back. With `playing = False` the voice stays on the first sentence."""

    def __init__(self, ws):
        self.ws = ws
        self.playing = True
        self.captions: list[str] = []       # every sentence shown
        self.sound = 0                      # bytes of voice received
        self.rounds: list[str] = []

    def speak(self, words: str) -> None:
        data = words.encode()
        self.ws.send_bytes(data + b" " * (len(data) % 2))

    def receive(self) -> dict:
        while True:
            m = self.ws.receive()
            if m["type"] == "websocket.close":
                raise Closed(m["code"])
            if m.get("bytes") is not None:
                self.sound += len(m["bytes"])
                continue
            m = json.loads(m["text"])
            if m["type"] == "state":
                self.rounds.append(m["round"])
            elif m["type"] == "say" and m["seq"] >= 0:
                self.captions.append(m["text"])
                if self.playing or m["seq"] == 0:
                    self.ws.send_json({"type": "playing", "turn": m["turn"], "seq": m["seq"]})
            elif m["type"] == "say_end" and self.playing:
                self.ws.send_json({"type": "played", "turn": m["turn"]})
            return m

    def until(self, kind: str) -> dict:
        while (m := self.receive())["type"] != kind:
            pass
        return m

    def hear(self) -> str:
        """Everything the interviewer says in their next turn."""
        before = len(self.captions)
        self.until("say_end")
        return " ".join(self.captions[before:])

    def closed(self) -> int:
        """Read until the server closes the socket, and say with which code."""
        try:
            while True:
                self.receive()
        except Closed as exc:
            return exc.args[0]


class World:
    """The API over real HTTP and WebSocket routes, with a scripted interviewer. Replies are
    given in order: text, (text, tool name) for a reply that also calls a tool, or an exception."""

    def __init__(self, client, storage, store):
        self.client, self.storage, self.store = client, storage, store
        self.replies: list = []
        self.prompts: list[list] = []       # the messages of every request the model got

    async def _stream(self, _model, messages, *_a, **_k):
        self.prompts.append(messages)
        reply = self.replies.pop(0) if self.replies else f"I see. What came next, step {len(self.prompts)}?"
        if isinstance(reply, Exception):
            raise reply
        text, *tools = (reply,) if isinstance(reply, str) else reply
        # Split anywhere, as tokens are.
        for chunk in _chunks([*(text[i:i + 5] for i in range(0, len(text), 5)), *map(call, tools)]):
            yield chunk

    def new_interview(self, *replies) -> str:
        self.replies = list(replies)
        r = self.client.post("/api/interviews", json={"name": "Asha Verma", "company": "Zoho", "role": "Backend Engineer", "quick": True})
        assert r.status_code == 201, r.text
        return r.json()["id"]

    @contextmanager
    def join(self, sid: str):
        from src.live import ACTIVE
        with self.client.websocket_connect(f"/api/sessions/{sid}/ws") as ws:
            ws.send_json({"type": "auth", "token": ""})     # as the page does; ignored where sign-in is off
            yield Browser(ws)
            ws.close()
            # Leaving the block cancels the server's side, so let it save the session first.
            wait_for(lambda: sid not in ACTIVE)
            self.client.portal.call(asyncio.sleep, 0.05)

    def report(self, sid: str) -> dict:
        def ready():
            answer = self.client.get(f"/api/sessions/{sid}/report")
            return answer.status_code == 200 and answer.json()
        got = wait_for(ready)
        assert got["status"] == "ready", got
        return got["report"]


def wait_for(check, seconds: float = 10):
    end = time.monotonic() + seconds
    while not (value := check()):
        assert time.monotonic() < end, "timed out waiting"
        time.sleep(0.02)
    return value


@contextmanager
def world(voice_down: bool = False):
    from src import gd, gd_report, interview, judge, live, report
    from src.api import auth, sessions
    from src.cache import SessionStore
    from src.graph import build_interview_graph
    from src.services.llm import create_llm

    app = FastAPI()     # not src.api.app, which reads .env and connects to Postgres and Redis
    app.include_router(sessions.router)
    app.state.storage, app.state.store = Storage(), SessionStore(None)
    app.state.sarvam_key = "test"
    with ExitStack() as stack:
        for module in (gd, gd_report, judge, report):
            stack.enter_context(patch.object(module, "ask", ask))
        for module in (gd, interview, live):
            stack.enter_context(patch.multiple(module, SarvamSTT=STT, SarvamTTS=TTS))
        stack.enter_context(patch.object(TTS, "down", voice_down))
        stack.enter_context(patch.multiple(auth, _CLERK_CONFIGURED=False, _ALLOW_ANONYMOUS=True))
        w = World(None, app.state.storage, app.state.store)
        stack.enter_context(patch.object(ChatOpenAI, "_astream", lambda model, messages, *a, **k: w._stream(model, messages, *a, **k)))
        app.state.graph = build_interview_graph(create_llm())
        # One client for the whole test keeps one event loop, where background work lives on.
        w.client = stack.enter_context(TestClient(app))
        yield w
