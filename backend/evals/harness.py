"""Simulated candidates, driven through the real interview loop, with checks on what was said aloud.

    python -m evals.harness                 every candidate, offline, in a few seconds
    python -m evals.harness --only silent --show
    python -m evals.harness --live          the real model (costs money; OPENROUTER_API_KEY from the environment)

Real: turn-taking, the graph, prompts, checks, scoring rules, the session store (in memory).
Pretend: the browser, speech both ways, the clock and, unless --live, the model and the judge.
Nothing here reads .env or a database."""

import argparse
import asyncio
import json
import logging
import os
import random
import re
import selectors
import sys
import time
from types import SimpleNamespace
from unittest.mock import patch

for _name in ("DATABASE_URL", "REDIS_URL"):   # a practice run has no business near either
    os.environ.pop(_name, None)

from langchain_core.language_models.chat_models import BaseChatModel
from langchain_core.messages import AIMessage, AIMessageChunk, HumanMessage
from langchain_core.outputs import ChatGeneration, ChatGenerationChunk, ChatResult
from starlette.websockets import WebSocketState

from src import dialogue, interview, judge, live, speech
from src.cache import SessionStore
from src.graph import build_interview_graph
from src.prompts import ROUND_BRIEF
from src.services.tts import SAMPLE_RATE


# ── a clock that skips the waiting ────────────────────────────────

class _Skipping(selectors.DefaultSelector):
    loop: "FastLoop"

    def select(self, timeout=None):
        ready = super().select(0)
        if ready or timeout == 0:
            return ready
        if self.loop.outside or timeout is None:      # a thread or a network call is working: really wait
            began = time.perf_counter()
            ready = super().select(0.02 if timeout is None else min(timeout, 0.02))
            if self.loop.real:                        # offline, a busy computer must not change the result
                self.loop.now += time.perf_counter() - began
            return ready
        self.loop.now += timeout
        return []


class FastLoop(asyncio.SelectorEventLoop):
    """An event loop whose clock jumps to the next thing due, so a 45-minute interview takes a second."""

    def __init__(self):
        self.now, self.outside, self.real = 0.0, 0, False
        selector = _Skipping()
        selector.loop = self
        super().__init__(selector)

    def time(self):
        return self.now

    def run_in_executor(self, *args):
        self.outside += 1
        future = super().run_in_executor(*args)
        future.add_done_callback(lambda _: setattr(self, "outside", self.outside - 1))
        return future


# ── pretend speech, browser and model ─────────────────────────────

class FakeTTS:
    def __init__(self, *_):
        pass

    async def connect(self): ...
    async def close(self): ...

    async def stream(self, sentences):
        i = 0
        async for s in sentences:
            await asyncio.sleep(0.2)
            yield i, bytes(2 * int(SAMPLE_RATE * 0.06 * len(s)))
            i += 1

    async def say(self, text):
        return b"\0\0"


class FakeSTT:
    def __init__(self, *_):
        self.queue, self.audio_bytes = asyncio.Queue(), 0

    async def events(self):
        while True:
            event = await self.queue.get()
            if isinstance(event, Exception):
                raise event
            yield event

    async def audio(self, pcm):
        self.audio_bytes += len(pcm)

    async def close(self): ...

    async def hear(self, text: str):
        """Someone says this, at an ordinary pace."""
        self.queue.put_nowait({"event": "vad.speech_start"})
        await asyncio.sleep(0.3)
        self.queue.put_nowait({"event": "transcript.partial", "text": " ".join(text.split()[:4])})
        await asyncio.sleep(len(text.split()) / 2.5)
        self.queue.put_nowait({"event": "vad.speech_end"})
        await asyncio.sleep(0.2)
        self.queue.put_nowait({"event": "transcript.final", "text": text})


class Call:
    """The candidate's browser. It plays what it is sent, reports that back, and lets the candidate answer."""

    client_state = application_state = WebSocketState.CONNECTED

    def __init__(self, candidate):
        self.candidate, self.inbox = candidate, asyncio.Queue()
        self.log: list[dict] = []        # {"at", "who", "text", "kind", "round"}, one entry per turn on either side
        self.sent: list[dict] = []       # every message from the server
        self.turns: dict[int, dict] = {} # turn id -> {"texts", "bytes", "done"}
        self.finished, self.player, self.replying = "", None, None
        self.room: interview.InterviewSession | None = None
        self.real = False                # a real model, whose speed is not ours to check
        self.waits: list[float] = []     # from their last word reaching us to our first sound
        self._answered_at = None

    # the server's side of the socket
    async def receive(self):
        return await self.inbox.get()

    async def close(self, code=1000):
        self.client_state = self.application_state = WebSocketState.DISCONNECTED
        self.finished = self.finished or f"closed {code}"
        self.inbox.put_nowait({"type": "websocket.disconnect"})

    async def send_bytes(self, pcm):
        if self.turns:
            self.turns[max(self.turns)]["bytes"][-1] += len(pcm)

    async def send_text(self, raw):
        m = json.loads(raw)
        self.sent.append(m)
        kind = m["type"]
        if kind == "say" and m["seq"] >= 0:
            turn = self.turns.get(m["turn"])
            if turn is None:
                start = self.room.turn.start
                entry = {"at": self.now, "who": "interviewer", "text": "", "kind": start["kind"], "round": start["round"]}
                turn = self.turns[m["turn"]] = {"texts": [], "bytes": [], "done": False, "entry": entry}
                self.log.append(entry)
                if self._answered_at is not None:
                    if start["kind"] != "noise":     # "um..." is given time on purpose
                        self.waits.append(self.now - self._answered_at)
                    self._answered_at = None
                self.player = asyncio.create_task(self._play(m["turn"]))
            turn["texts"].append(m["text"])
            turn["bytes"].append(0)
            turn["entry"]["text"] = " ".join(turn["texts"])
        elif kind == "say_end" and m["turn"] in self.turns:
            self.turns[m["turn"]]["done"] = True
        elif kind == "stop" and m["turn"] in self.turns and self.player:
            self.player.cancel()
        elif kind == "final":
            self._answered_at = self.now
        elif kind in ("end", "idle"):
            self.finished = kind

    # the candidate's side
    @property
    def now(self) -> float:
        return asyncio.get_running_loop().time()

    def tell(self, **message):
        self.inbox.put_nowait({"type": "websocket.receive", "text": json.dumps(message)})

    async def _play(self, tid: int):
        turn, seq = self.turns[tid], 0
        while seq < len(turn["texts"]) or not turn["done"]:
            if seq >= len(turn["texts"]):
                await asyncio.sleep(0.05)
                continue
            self.tell(type="playing", turn=tid, seq=seq)
            await asyncio.sleep(0.05 + turn["bytes"][seq] / 2 / SAMPLE_RATE)
            seq += 1
        self.tell(type="played", turn=tid)
        if self.replying:
            self.replying.cancel()       # they were still making up their mind when we spoke again
        self.replying = asyncio.create_task(self._reply(turn["entry"]["text"]))

    async def _reply(self, heard: str):
        await asyncio.sleep(1.0)
        try:
            await self.candidate.reply(heard, self)
        except asyncio.CancelledError:
            raise
        except Exception:
            logging.exception("the pretend candidate broke")

    async def say(self, text: str):
        self.log.append({"at": self.now, "who": "candidate", "text": text, "kind": "", "round": ""})
        await self.room.stt.hear(text)

    async def type(self, text: str):
        self.log.append({"at": self.now, "who": "candidate", "text": text, "kind": "typed", "round": ""})
        self.tell(type="answer", text=text)

    # what the checks look at
    def said(self, *kinds: str) -> list[dict]:
        return [e for e in self.log if e["who"] == "interviewer" and (not kinds or e["kind"] in kinds)]

    def show(self) -> str:
        return "\n".join(f"{e['at']:7.1f}  {e['who'][:5]:5}  {(e['round'] + '/' + e['kind']).strip('/'):22} {e['text']}" for e in self.log)


class ScriptedModel(BaseChatModel):
    """Says whatever `brain(messages)` returns: text, or (text, [tool names]). Streams it word by word."""

    brain: object
    delay: object = 0.6        # seconds to the first token, or a function giving them
    calls: int = 0

    @property
    def _llm_type(self):
        return "scripted"

    def bind_tools(self, tools, **kw):
        return self

    def _generate(self, messages, stop=None, run_manager=None, **kw):
        return ChatResult(generations=[ChatGeneration(message=AIMessage(content="unused"))])

    async def _astream(self, messages, stop=None, run_manager=None, **kw):
        self.calls += 1
        await asyncio.sleep(self.delay() if callable(self.delay) else self.delay)
        out = self.brain(messages)
        text, tools = out if isinstance(out, tuple) else (out, [])
        for word in re.findall(r"\S+\s*", text):
            await asyncio.sleep(0.01)
            yield ChatGenerationChunk(message=AIMessageChunk(content=word))
        calls = [{"name": t, "args": "{}", "id": f"{t}-{self.calls}-{i}", "index": i} for i, t in enumerate(tools)]
        yield ChatGenerationChunk(message=AIMessageChunk(content="", tool_call_chunks=calls))


def round_of(messages) -> str:
    """Which part of the interview a system prompt belongs to."""
    return next(r for r, brief in ROUND_BRIEF.items() if brief[:20] in messages[0].content.rsplit("# This part of the interview", 1)[1])


# ── running one call ──────────────────────────────────────────────

PLAN = judge.Plan(
    is_coding_role=True, company_note="", keyterms=[],
    technical=["indexing in MessMate", "Redis sessions", "SQL joins", "REST status codes", "JWT expiry"],
    behavioral=["a missed deadline", "a disagreement with a teammate", "unclear requirements", "a bug in production"],
    project=["MessMate architecture", "hardest bug", "what to rebuild"],
)


def make_session(candidate, quick: bool = False) -> dict:
    setup = {"name": "Asha", "company": "TCS", "role": "Backend Developer", "experience": candidate.experience, "persona": "rajesh",
             "language": candidate.language, "quick": quick, "resume": {}, "jd": ""}
    session = {"id": f"eval-{candidate.name}", "kind": "interview", "user_id": "eval", "setup": setup, "elapsed": 0.0}
    session["state"] = {k: v for k, v in interview.new_state(setup).items() if k != "setup"}
    interview.apply_plan(session, PLAN)
    return session


def run_call(candidate, model, *, quick: bool = False, marks=None, session: dict | None = None, limit: float = 5400, real: bool = False) -> Call:
    """One call from start to finish. `marks(question, answer)` is the pretend judge: 1 to 5."""
    loop = FastLoop()
    loop.real = real
    session = session or make_session(candidate, quick)

    async def ask(schema, system, user, **kw):
        await asyncio.sleep(2.0)
        question, answer = re.search(r"<question>\n(.*)\n</question>\n\n<answer>\n(.*)\n</answer>", user, re.S).groups()
        n = (marks or candidate.marks)(question, answer)
        return judge.Score(scorable=True, topic="a topic", accuracy=n, depth=n, communication=n, confidence=n, feedback="f", stronger_answer="s",
                           probe="How did you measure that?" if n >= 3 else "")

    real_ask = judge.ask

    async def patient_ask(*args, **kw):
        loop.outside += 1
        try:
            return await real_ask(*args, **kw)
        finally:
            loop.outside -= 1

    graph = build_interview_graph(model)
    if real:
        inner = graph

        async def astream(*args, **kw):
            loop.outside += 1
            try:
                async for item in inner.astream(*args, **kw):
                    yield item
            finally:
                loop.outside -= 1
        graph = SimpleNamespace(astream=astream)

    async def main() -> Call:
        call = Call(candidate)
        call.real = real
        clock = SimpleNamespace(monotonic=loop.time)
        with patch.multiple(interview, SarvamSTT=FakeSTT, SarvamTTS=FakeTTS, time=clock), patch.object(live, "time", clock), \
                patch.object(judge, "ask", patient_ask if real else ask):
            store = SessionStore(None)

            async def on_end(_): ...
            room = call.room = interview.InterviewSession(call, session, store, "no-key", graph, None, on_end)
            try:
                await asyncio.wait_for(room.run(), limit)
            except TimeoutError:
                call.finished = "still going"
            for task in (call.player, call.replying):
                if task:
                    task.cancel()
            await asyncio.sleep(0)
        call.session = session
        return call

    random.seed(7)
    asyncio.set_event_loop(loop)
    try:
        return loop.run_until_complete(main())
    finally:
        loop.run_until_complete(loop.shutdown_asyncgens())
        loop.run_until_complete(loop.shutdown_default_executor())
        loop.close()
        asyncio.set_event_loop(None)


def main() -> int:
    from evals.cases import CASES, CHECKS, Interviewer

    args = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    args.add_argument("--only", help="names of candidates, comma separated")
    args.add_argument("--show", action="store_true", help="print the conversations")
    args.add_argument("--quick", action="store_true", help="the six-minute interview")
    args.add_argument("--live", action="store_true", help="use the real model and judge. Costs money")
    a = args.parse_args()
    if a.live and not os.getenv("OPENROUTER_API_KEY"):
        sys.exit("--live needs OPENROUTER_API_KEY in the environment. It is never read from .env.")
    logging.basicConfig(level=logging.ERROR)
    failed = 0
    for case in CASES:
        if a.only and case.name not in a.only.split(","):
            continue
        if a.live:
            from src.services.llm import create_llm
            model = create_llm()
        else:
            model = ScriptedModel(brain=Interviewer(case.language))
        call = run_call(case(), model, quick=a.quick, real=a.live)
        problems = [f"{name}: {found}" for name, check in {**CHECKS, **case.checks}.items() if (found := check(call))]
        failed += bool(problems)
        waits = sorted(call.waits)
        print(f"{'FAIL' if problems else 'ok  '} {case.name:12} {len(call.said()):3} turns, {call.session['elapsed'] / 60:4.1f} min, {call.finished}, "
              f"reply after {waits[len(waits) // 2]:.2f}s (longest {waits[-1]:.2f}s)" if waits else f"{'FAIL' if problems else 'ok  '} {case.name:12} {len(call.said())} turns, {call.finished}")
        for p in problems:
            print("       ", p)
        if a.show:
            print(call.show())
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
