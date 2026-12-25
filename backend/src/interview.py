"""A live one-to-one interview: turn-taking around the LangGraph interviewer.

The rule that shapes this file: we start answering as soon as the recogniser thinks
the candidate has finished, but nothing is final until they have heard it. If they
carry on before our first word, the answer is thrown away and their words are joined.
If they cut in later, the conversation keeps only the sentences they actually heard.
"""

import asyncio
import logging
import random
import time

from langchain_core.messages import AIMessage, AIMessageChunk, HumanMessage, messages_from_dict, messages_to_dict
from websockets.exceptions import WebSocketException

from src import judge, problems, speech
from src.live import LiveSession, Utterance
from src.personas import persona
from src.services.llm import text_of
from src.services.stt import SarvamSTT
from src.services.tts import SarvamTTS
from src.state import QUICK_ROUNDS, ROUND_BUDGET, ROUNDS, budget

log = logging.getLogger("bodhi.interview")

CONNECTED = "[The call has just connected. Begin.]"
RECONNECTED = "[The call dropped and has just reconnected. Acknowledge it in a few words and repeat your last question briefly.]"
NUDGE = "[The candidate has said nothing for a while. Check in with one short, easy line. Do not ask a new question.]"
CODE_DONE = "[They have finished writing and are waiting for you to look at their code.]"

LOST_LINE = {
    "en": "Sorry, I lost you for a second. Could you say that again?",
    "hinglish": "Sorry, aapki awaaz cut ho gayi thi. Ek baar phir se boliye?",
    "hi": "Sorry, आपकी आवाज़ कट गई थी। एक बार फिर से बोलिए?",
}
ACKS = {"en": ["Hmm.", "Okay.", "Right."], "hinglish": ["Hmm.", "Achha.", "Okay."], "hi": ["Hmm.", "अच्छा।", "ठीक है।"]}
_ack_clips: dict[tuple, bytes] = {}

FIRST_TOKEN_SEC = 4       # a model call this slow to start is retried
NUDGE_AFTER = {"dsa": 60}
NUDGE_DEFAULT = 22
MAX_NUDGES = 2
IDLE_AFTER_SEC = 75       # after the last nudge, pause the call instead of billing for silence


def new_state(setup: dict) -> dict:
    return {
        "messages": [], "setup": setup,
        "rounds": list(QUICK_ROUNDS if setup.get("quick") else ROUNDS),
        "round": "intro", "round_questions": 0, "round_started": 0.0, "elapsed": 0.0, "should_end": False,
    }


def apply_plan(session: dict, plan: "judge.Plan") -> None:
    """Fold the prepared plan into the session before the first word is spoken."""
    setup, state = session["setup"], session["state"]
    setup["plan"] = {
        "topics": {"technical": plan.technical, "behavioral": plan.behavioral, "project": plan.project},
        "company_note": plan.company_note,
    }
    setup["keyterms"] = plan.keyterms
    if "dsa" in state["rounds"]:
        if plan.is_coding_role:
            setup["problem"] = problems.pick(setup["experience"])
        else:
            state["rounds"].remove("dsa")


def load_state(session: dict) -> dict:
    """The graph's state from a saved session. The setup is kept once, on the session: a second
    copy inside the state would miss the plan, which arrives after the session was first saved."""
    raw = session["state"]
    return {**raw, "setup": session["setup"], "messages": messages_from_dict(raw["messages"])}


def cut_to_heard(messages: list, start: int, heard: str) -> list:
    """Rewrite our messages from `start` on so they contain only what was heard."""
    out, placed = list(messages[:start]), False
    for m in messages[start:]:
        if isinstance(m, AIMessage):
            if placed and not m.tool_calls:
                continue
            m = m.model_copy(update={"content": "" if placed else heard})
            placed = True
        out.append(m)
    return out


def last_question(messages: list) -> str:
    """What the candidate is answering: our words back to the latest question, so that
    'go ahead' is judged with the question before it. Skips 'are you there' check-ins."""
    said: list[str] = []
    for i in range(len(messages) - 1, -1, -1):
        text = text_of(messages[i].content) if isinstance(messages[i], AIMessage) else ""
        if not text:
            continue
        prompt = next((m for m in reversed(messages[:i]) if isinstance(m, HumanMessage)), None)
        if prompt is not None and prompt.content == NUDGE:
            continue
        said.insert(0, text)
        if "?" in text or len(said) == 3:
            break
    return " ".join(said)


class Turn:
    def __init__(self, parts: list[str], utt: Utterance, start: dict, human: HumanMessage, spoken: bool, code: str):
        self.began = time.monotonic()
        self.first_token = 0.0
        self.parts = parts            # goes back to `pending` if the turn is withdrawn
        self.utt = utt
        self.start = start            # state the turn began from
        self.human = human
        self.spoken = spoken          # the candidate said this, as opposed to one of our notes
        self.code = code              # editor contents this turn was shown
        self.result: dict | None = None
        self.task: asyncio.Task | None = None


class InterviewSession(LiveSession):
    def __init__(self, ws, session, store, api_key, graph, plan_task=None, on_end=None):
        super().__init__(ws, session, store, api_key, on_end)
        self.graph = graph
        self.plan_task = plan_task
        self.state: dict = {}
        self.turn: Turn | None = None
        self.pending: list[str] = []      # what they have said since our last settled turn
        self.talking = False
        self.talk_started = 0.0
        self.talk_seconds = 0.0
        self.last_heard = time.monotonic()
        self.quiet_since = time.monotonic()
        self.nudges = 0
        self.tail = ""                    # a short reply given while our last sentence was still playing
        self.last_said = ("", 0.0)        # our last utterance and when it finished, for the echo check
        self.code_seen = session.get("code", "")
        self.acked = False
        self.ending = False

    @property
    def lang(self) -> str:
        return self.session["setup"].get("language", "en")

    # ── lifecycle ─────────────────────────────────────────────────

    async def on_start(self) -> None:
        if self.plan_task and not self.session["setup"].get("plan"):
            try:
                apply_plan(self.session, await asyncio.wait_for(asyncio.shield(self.plan_task), 25))
            except Exception as exc:  # noqa: BLE001 - an unplanned interview still works
                log.warning("[%s] going ahead without a plan: %r", self.session["id"], exc)
        self.state = load_state(self.session)
        setup = self.session["setup"]
        who = persona(setup["persona"])
        self.tts = SarvamTTS(self.api_key, who["voice"], self.lang, who["pace"])
        self.stt = SarvamSTT(self.api_key, self.lang, setup.get("keyterms"))
        self.spawn(self._load_acks(who))
        await self._send_state()
        self._begin([RECONNECTED if self.state["messages"] else CONNECTED], spoken=False)

    async def on_stop(self) -> None:
        if self.turn and self.turn.utt.heard():
            self._settle(cut=True)
        self._sync()
        await self.tts.close()

    def _sync(self) -> None:
        self.state["elapsed"] = self.session.get("elapsed", 0.0)
        self.session["state"] = {**self.state, "messages": messages_to_dict(self.state["messages"])}
        del self.session["state"]["setup"]

    async def _send_state(self) -> None:
        s, quick = self.state, self.session["setup"].get("quick", False)
        await self.send(
            type="state", round=s["round"], elapsed=round(self.session.get("elapsed", 0)),
            rounds=[{"id": r, "label": ROUND_BUDGET[r]["label"]} for r in s["rounds"]],
            minutes=round(sum(budget(r, quick)["minutes"] for r in s["rounds"])),
            problem=self.session["setup"].get("problem") if s["round"] == "dsa" else None,
            code=self.session.get("code", ""),
        )

    async def _load_acks(self, who: dict) -> None:
        for text in ACKS[self.lang]:
            key = (who["voice"], self.lang, text)
            if key not in _ack_clips:
                tts = SarvamTTS(self.api_key, who["voice"], self.lang, who["pace"])
                try:
                    _ack_clips[key] = await tts.say(text)
                except (OSError, WebSocketException) as exc:
                    log.warning("no acknowledgement clips: %r", exc)  # a nicety, the interview goes on
                    return
                finally:
                    await tts.close()

    # ── taking a turn ─────────────────────────────────────────────

    def _begin(self, parts: list[str], spoken: bool = True) -> None:
        state = {**self.state, "elapsed": self.session.get("elapsed", 0.0)}
        hint = self.session.get("hint") or {}
        state["judge_hint"] = hint.get("text", "") if hint.get("round") == state["round"] else ""
        state["mood_hint"] = speech.mood_hint(self.session.get("answers", []))
        text = " ".join(parts)
        code = self.session.get("code", "")
        if code.strip() and code != self.code_seen:
            text += f"\n\n[Code on their screen]\n{code}"
        turn = Turn(parts, self.utterance(), state, HumanMessage(content=text), spoken, code)
        self.turn = turn
        self.pending = []
        self.quiet_since = time.monotonic()
        turn.task = self.spawn(self._run_turn(turn))

    async def _run_turn(self, turn: Turn) -> None:
        sentences: asyncio.Queue = asyncio.Queue()
        if turn.spoken:
            await self._ack(turn)
        speaking = asyncio.create_task(self.speak(turn.utt, self.tts, sentences, gate=self._let_them_finish))
        try:
            try:
                await self._think(turn, sentences)
            except asyncio.CancelledError:
                raise
            except Exception:  # noqa: BLE001 - never leave the candidate in silence
                log.exception("[%s] interviewer turn failed", self.session["id"])
                if sentences.empty() and not turn.utt.sentences:
                    sentences.put_nowait(LOST_LINE[self.lang])
            sentences.put_nowait(None)
            await speaking
            if turn.first_token and turn.utt.started:
                log.info("[%s] answered in %.2fs (model %.2fs, then voice %.2fs)", self.session["id"],
                         turn.utt.started - turn.began, turn.first_token - turn.began, turn.utt.started - turn.first_token)
        finally:
            speaking.cancel()

    async def _think(self, turn: Turn, sentences: asyncio.Queue) -> None:
        """Run the graph, pushing sentences out as they complete. Retries a stalled call once."""
        state = {**turn.start, "messages": [*turn.start["messages"], turn.human]}
        for attempt in (1, 2):
            splitter = speech.SentenceSplitter()
            spoke = False
            try:
                async with asyncio.timeout(FIRST_TOKEN_SEC if attempt == 1 else 30) as limit:
                    async for mode, data in self.graph.astream(state, stream_mode=["messages", "values"]):
                        if mode == "values":
                            latest = data
                        elif isinstance(data[0], AIMessageChunk):
                            limit.reschedule(None)
                            if token := text_of(data[0].content):
                                turn.first_token = turn.first_token or time.monotonic()
                                spoke = True
                                for s in splitter.push(token):
                                    sentences.put_nowait(s)
                for s in splitter.flush():
                    sentences.put_nowait(s)
                # Only a finished run counts: a half one can hold a tool call with no
                # result, which the model API rejects on every later turn.
                turn.result = latest
                return
            except asyncio.CancelledError:
                raise
            except Exception as exc:  # noqa: BLE001
                if spoke or attempt == 2:
                    raise
                log.warning("[%s] retrying the interviewer: %r", self.session["id"], exc)

    async def _ack(self, turn: Turn) -> None:
        """A short 'hmm' after a longer answer, so the pause while we think feels like listening."""
        want = len(speech.words(turn.human.content)) >= 30 and not self.acked and random.random() < 0.6
        self.acked = want
        clip = _ack_clips.get((persona(self.session["setup"]["persona"])["voice"], self.lang, random.choice(ACKS[self.lang])))
        if want and clip:
            await self.send(type="say", turn=turn.utt.id, seq=-1, speaker="", text="")
            async with self._send_lock:
                await self.ws.send_bytes(clip)

    async def _let_them_finish(self) -> None:
        """They made a sound just before our first word. Give the recogniser a moment to
        decide whether they are carrying on; if they are, this turn gets withdrawn."""
        deadline = time.monotonic() + 1.5
        while self.talking and time.monotonic() < deadline:
            await asyncio.sleep(0.05)

    async def _withdraw(self) -> None:
        """Take back a turn they have not heard any of."""
        turn, self.turn = self.turn, None
        turn.task.cancel()
        if turn.spoken or turn.parts != [NUDGE]:
            # They are still mid-sentence, so the full stop the recogniser added is wrong.
            self.pending = [*turn.parts[:-1], turn.parts[-1].rstrip("."), *self.pending]
        await self.send(type="stop", turn=turn.utt.id)

    def _settle(self, cut: bool) -> None:
        """Make the current turn part of the conversation."""
        turn, self.turn = self.turn, None
        utt = turn.utt
        turn.task.cancel()
        self.code_seen = turn.code
        # Cutting in on the last sentence is just a quick reply, nothing was lost.
        cut = cut and not utt.on_last_sentence()
        base = len(turn.start["messages"])
        if turn.result and len(turn.result["messages"]) > base + 1:
            state = dict(turn.result)
            if cut:
                state["messages"] = cut_to_heard(state["messages"], base + 1, utt.heard())
                state["should_end"] = False
                state["round_questions"] = max(0, state["round_questions"] - 1)  # it will be asked again
        else:
            state = {**turn.start, "messages": [*turn.start["messages"], turn.human, AIMessage(content=utt.heard() or utt.text or "...")]}
            state["round_questions"] = state.get("round_questions", 0) + 1
        state["interrupted"] = cut
        if state["round"] != self.state["round"]:
            log.info("[%s] round %s -> %s", self.session["id"], self.state["round"], state["round"])
        self.state = state
        self.last_said = (utt.text, time.monotonic())
        if turn.spoken:
            self.nudges = 0
            self._score(turn)
        self._sync()
        self.spawn(self.store.save(self.session))
        self.spawn(self._send_state())

    def _score(self, turn: Turn) -> None:
        answer = " ".join(turn.parts)
        question = last_question(turn.start["messages"])
        rnd = turn.start["round"]
        metrics = speech.measure(answer, self.talk_seconds)
        self.talk_seconds = 0.0
        self.session.setdefault("answers", []).append(metrics)
        if rnd in ("intro", "wrapup") or metrics["words"] < 4 or not question:
            return
        self.spawn(self._judge(rnd, question, turn.human.content))

    async def _judge(self, rnd: str, question: str, answer: str) -> None:
        setup = self.session["setup"]
        # Stored first, so an answer whose scoring is cut off is scored again for the report.
        entry = {"round": rnd, "question": question, "answer": answer, "score": None}
        self.session.setdefault("scores", []).append(entry)
        try:
            score = await judge.score_answer(
                role=setup["role"], company=setup["company"], experience=setup["experience"],
                round_label=ROUND_BUDGET[rnd]["label"], question=question, answer=answer,
            )
        except Exception as exc:  # noqa: BLE001
            log.warning("[%s] answer not scored: %r", self.session["id"], exc)
            return
        self.session["hint"] = {"round": rnd, "text": score["probe"] if score["scorable"] else ""}
        entry["score"] = score
        await self.store.save(self.session)

    # ── hearing them ──────────────────────────────────────────────

    async def on_audio(self, pcm: bytes) -> None:
        await self.stt.audio(pcm)

    async def on_stt(self, event: dict) -> None:
        kind, text, now = event.get("event"), (event.get("text") or "").strip(), time.monotonic()
        if kind == "vad.speech_start":
            self.talking, self.talk_started = True, now
            self.spawn(self._warm_tts())
        elif kind == "vad.speech_end":
            self.talking = False
            self.talk_seconds += now - self.talk_started
            self.last_heard = now
        elif kind == "transcript.partial" and text:
            self.last_heard = now
            if await self._take_floor(text):
                await self.send(type="partial", text=" ".join([*self.pending, text]))
        elif kind == "transcript.final" and text and not self.ending:
            self.last_heard = now
            if await self._take_floor(text) and speech.words(text):
                self.pending.append(text)
                await self.send(type="final", text=" ".join(self.pending))
                self._begin(self.pending)

    async def _warm_tts(self) -> None:
        try:
            await self.tts.connect()
        except OSError:
            pass  # speak() connects again and handles failure

    async def _take_floor(self, text: str) -> bool:
        """Decide what their words mean for what we are doing. False = carry on regardless."""
        turn = self.turn
        if turn is None:
            said, ended = self.last_said
            return not (self.talk_started < ended and speech.is_echo(text, said) and len(speech.words(text)) >= 3)
        if turn.utt.started is None or not turn.utt.heard():
            if all(w in speech.BACKCHANNEL for w in speech.words(text)) and turn.spoken:
                return False
            await self._withdraw()
            return True
        if turn.utt.overdue():
            self._settle(cut=False)
            return True
        if not speech.is_interruption(text, turn.utt.text):
            if turn.utt.on_last_sentence() and not speech.is_echo(text, turn.utt.text):
                self.tail = text
            return False
        tid = turn.utt.id
        self._settle(cut=True)
        await self.send(type="stop", turn=tid)
        return True

    async def on_message(self, m: dict) -> None:
        kind, turn = m.get("type"), self.turn
        if kind == "playing" and turn and m.get("turn") == turn.utt.id and isinstance(m.get("seq"), int):
            turn.utt.seq = max(turn.utt.seq, min(m["seq"], len(turn.utt.sentences) - 1))
        elif kind == "played" and turn and m.get("turn") == turn.utt.id:
            turn.utt.played = True
            await self._finished_speaking()
        elif kind == "code":
            self.session["code"] = str(m.get("text", ""))[:50_000]
            self.quiet_since = time.monotonic()
            if m.get("done") and not self.ending and (turn is None or turn.utt.started is None):
                parts = [*self.pending, CODE_DONE]
                if turn:
                    await self._withdraw()
                    parts = [*self.pending, CODE_DONE]
                self._begin(parts)

    async def _finished_speaking(self) -> None:
        self._settle(cut=False)
        self.quiet_since = time.monotonic()
        tail, self.tail = self.tail, ""
        if self.state["should_end"]:
            self.ending = True
            self._sync()
            await self.finish()
        elif tail and not self.talking:
            self.pending.append(tail)
            self._begin(self.pending)

    async def on_tick(self) -> None:
        now = time.monotonic()
        if self.turn:
            if self.turn.utt.overdue():
                await self._finished_speaking()
            return
        if self.talking or self.ending:
            if now - self.talk_started > 180:  # speech_end never came
                self.talking = False
            return
        if self.pending:
            if now - self.last_heard > 2.5:  # withdrew for a sound that turned out to be nothing
                self._begin(self.pending)
            return
        quiet = now - max(self.quiet_since, self.last_heard)
        if self.nudges < MAX_NUDGES:
            if quiet > NUDGE_AFTER.get(self.state["round"], NUDGE_DEFAULT):
                self.nudges += 1
                self._begin([NUDGE], spoken=False)
        elif quiet > IDLE_AFTER_SEC:
            await self.send(type="idle")
            await self.close()
