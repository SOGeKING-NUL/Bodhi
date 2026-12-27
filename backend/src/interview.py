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

from src import dialogue, judge, problems, speech
from src.live import LiveSession, Utterance
from src.personas import persona
from src.prompts import next_round_name
from src.report import own_words
from src.services.llm import text_of
from src.services.stt import SarvamSTT
from src.services.tts import SarvamTTS
from src.state import QUICK_ROUNDS, ROUND_BUDGET, ROUNDS, budget

log = logging.getLogger("bodhi.interview")

CONNECTED = "[The call has just connected. Begin.]"
RECONNECTED = "[The call dropped and has just reconnected. Acknowledge it in a few words. If they have not answered your last question yet, repeat it briefly. If they have, ask your next one.]"
CODE_DONE = "[They have finished writing and are waiting for you to look at their code.]"
# What a silence gets, in this order. The last step depends on where in the interview they are.
REASSURE = "[They have said nothing for a while. In one short line, let them know there is no hurry. Do not repeat the question and do not ask a new one.]"
REPHRASE = "[Still silent. Put your last question again in easier words, or with one small hint. Nothing new.]"
LET_GO = "[Still silent. Let that question go kindly, without comment, and ask something easier on a different topic.]"
FIRST_STEP = "[Still silent. Ask them only to say aloud the first small step they would try on this problem.]"
GOODBYE = "[Still silent. Thank them, say goodbye, ask nothing, and call end_interview.]"
# Our own lines in the conversation, and the kind of turn each one starts.
KINDS = {CONNECTED: "connect", RECONNECTED: "reconnect", CODE_DONE: "code", REASSURE: "reassure",
         REPHRASE: "rephrase", LET_GO: "let_go", FIRST_STEP: "rephrase", GOODBYE: "rephrase"}

LOST_LINE = {
    "en": "Sorry, I lost you for a second. Could you say that again?",
    "hinglish": "Sorry, aapki awaaz cut ho gayi thi. Ek baar phir se boliye?",
    "hi": "Sorry, आपकी आवाज़ कट गई थी। एक बार फिर से बोलिए?",
}
# Spoken by code, when a check has taken away what the model was going to say.
BRIDGE = {"en": "Okay, one more thing.", "hinglish": "Achha, ek aur cheez.", "hi": "अच्छा, एक और बात।"}
GO_ON = {"en": "Okay, go on.", "hinglish": "Achha, aage boliye.", "hi": "अच्छा, आगे बोलिए।"}
I_AM_AI = {"en": "To be clear, I am an AI interviewer at Bodhi, and the practice is real.", "hinglish": "Main Bodhi se ek AI interviewer hoon, aur yeh practice bilkul real hai.",
           "hi": "मैं Bodhi से एक AI interviewer हूँ, और यह practice असली है।"}
BYE = {"en": "That is all from my side. Thank you, and all the best.", "hinglish": "Meri taraf se bas itna hi. Thank you, all the best.",
       "hi": "मेरी तरफ़ से बस इतना ही। धन्यवाद, all the best."}
NEXT_TOPIC = {"en": "Let us take something else: {topic}. What can you tell me about it?",
              "hinglish": "Kuch aur lete hain: {topic}. Iske baare mein aap kya bata sakte hain?",
              "hi": "कुछ और लेते हैं: {topic}. इसके बारे में आप क्या बता सकते हैं?"}
SOMETHING_ELSE = {"en": "What else have you worked on that we have not talked about?",
                  "hinglish": "Aur kis cheez pe kaam kiya hai aapne, jiske baare mein humne baat nahi ki?",
                  "hi": "आपने और किस चीज़ पर काम किया है, जिसके बारे में हमने बात नहीं की?"}
YOUR_QUESTIONS = {"en": "Do you have any question for me?", "hinglish": "Aapka koi sawal hai mere liye?", "hi": "आपका कोई सवाल है मेरे लिए?"}
ACKS = {"en": ["Hmm.", "Okay.", "Right."], "hinglish": ["Hmm.", "Achha.", "Okay."], "hi": ["Hmm.", "अच्छा।", "ठीक है।"]}
_ack_clips: dict[tuple, bytes] = {}

ASK_AGAIN_SEC = 3         # a model request silent for this long gets another one beside it
MAX_REQUESTS = 3
STALLED_SEC = 30          # and then we stop waiting
MAX_NUDGES = 3
IDLE_AFTER_SEC = 75       # after the last nudge, pause the call instead of billing for silence
MUTED_IDLE_SEC = 300      # muted on purpose, so left alone, but not for ever
THINKING_SEC = 6          # "um..." and then nothing: how long before we say take your time
MAX_TYPED = 4000
QUIET_AUDIO = bytes(2 * 16 * 400)   # 400 ms of silence for the recogniser


def new_state(setup: dict) -> dict:
    return {
        "messages": [], "setup": setup,
        "rounds": list(QUICK_ROUNDS if setup.get("quick") else ROUNDS),
        "round": "intro", "round_questions": 0, "round_started": 0.0, "elapsed": 0.0, "should_end": False,
        "stuck": 0, "asides": 0, "level": 0, "ledger": dialogue.new_ledger(),
    }


def apply_plan(session: dict, plan: "judge.Plan") -> None:
    """Fold the prepared plan into the session before the first word is spoken."""
    setup, state = session["setup"], session["state"]
    setup["plan"] = {
        "topics": {"technical": plan.technical, "behavioral": plan.behavioral, "project": plan.project},
        "company_note": plan.company_note,
    }
    setup["keyterms"] = plan.keyterms
    if "dsa" in state["rounds"] and not plan.is_coding_role:
        state["rounds"].remove("dsa")


def load_state(session: dict) -> dict:
    """The graph's state from a saved session. The setup is kept once, on the session: a second
    copy inside the state would miss the plan, which arrives after the session was first saved."""
    raw, setup = session["state"], session["setup"]
    state = {**new_state(setup), **raw, "setup": setup, "messages": messages_from_dict(raw["messages"])}
    dialogue.plan_topics(state["ledger"], setup.get("plan") or {})
    return state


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
        if prompt is not None and text_of(prompt.content).startswith(REASSURE):
            continue
        said.insert(0, text)
        if len(said) == 3 or any(dialogue.asks_something(s) or "?" in s for s in dialogue.split(text)):
            break
    return " ".join(said)


class Turn:
    def __init__(self, parts: list[str], theirs: str, utt: Utterance, start: dict, human: HumanMessage, code: str):
        self.began = time.monotonic()
        self.first_token = 0.0
        self.parts = parts            # goes back to `pending` if the turn is withdrawn
        self.theirs = theirs          # the candidate's own words in it
        self.utt = utt
        self.start = start            # state the turn began from
        self.human = human
        self.spoken = bool(theirs) or CODE_DONE in parts   # the candidate did this, as opposed to one of our notes
        self.hinted = False           # an answer given after a hint
        self.shown = False            # the screen already stands where this turn leads
        self.edited = False           # what was voiced is not word for word what the model wrote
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
        self.muted = False
        self.deaf = False                 # speech recognition is down, so they type
        self.typed = False                # some of `pending` was typed: it says nothing about how they speak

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
        self._begin([RECONNECTED if self.state["messages"] else CONNECTED])

    async def on_stop(self) -> None:
        if self.turn and self.turn.utt.heard():
            self._settle(cut=True)
        self._sync()
        await self.tts.close()

    def _sync(self) -> None:
        self.state["elapsed"] = self.session.get("elapsed", 0.0)
        self.session["state"] = {**self.state, "messages": messages_to_dict(self.state["messages"])}
        del self.session["state"]["setup"]

    async def _send_state(self, state: dict | None = None) -> None:
        s, quick = state or self.state, self.session["setup"].get("quick", False)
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

    def _begin(self, parts: list[str]) -> None:
        was, rnd = self.state, self.state["round"]
        theirs = " ".join(p for p in parts if p not in KINDS)
        kind = next((KINDS[p] for p in parts if p in KINDS), "") or dialogue.classify(theirs, last_question(was["messages"]), rnd == "wrapup")
        state = {**was, "elapsed": self.session.get("elapsed", 0.0), "moved": False,
                 "avoid": "", "judge_hint": "", "mood_hint": "", "callback": ""}
        state["asides"] = was["asides"] + 1 if kind in dialogue.ASIDES else 0
        if state["asides"] > dialogue.MAX_ASIDES:
            kind = "answer"
        if kind == "dont_know":
            kind, state["stuck"] = ("give_up", 0) if was["stuck"] else ("hint", 1)
        elif kind in ("answer", "code", "let_go"):
            state["stuck"] = 0
        state["kind"] = kind
        state["asks_ai"] = dialogue.asks_if_ai(theirs)
        state["level"] = dialogue.level(self._marks())
        if kind == "answer":
            # Good for the very next answer only: a follow-up offered later than that is about something long gone.
            hint = self.session.get("hint") or {}
            if hint.get("round") == rnd and hint.get("after") == self.session.get("answered", 0):
                state["judge_hint"] = hint["text"]
            state["mood_hint"] = speech.mood_hint(self.session.get("answers", []))
            state["callback"] = dialogue.claim_to_revisit(state["ledger"], rnd, state["round_questions"])
        self._pick_problem(state)
        text = " ".join(parts)
        code = self.session.get("code", "")
        if code.strip() and code != self.code_seen:
            text += f"\n\n[Code on their screen]\n{code}"
        turn = Turn(parts, theirs, self.utterance(), state, HumanMessage(content=text), code)
        turn.hinted = kind in ("answer", "code") and bool(was["stuck"])
        self.turn = turn
        self.pending = []
        self.quiet_since = time.monotonic()
        turn.task = self.spawn(self._run_turn(turn))

    def _marks(self) -> list[float | None]:
        """Each scored answer so far out of 100, None while it is still being marked."""
        return [0.0 if e.get("gave_up") else judge.composite(e["score"]) if e["score"] and e["score"]["scorable"] else None
                for e in self.session.get("scores", [])]

    def _pick_problem(self, state: dict) -> None:
        """Choose the coding problem in the round before it is needed, by how they are doing, because the
        interviewer may move on and put it to them in one breath. Once it is on their screen it stays."""
        setup = self.session["setup"]
        if state["round"] == "dsa" and setup.get("problem") or "dsa" not in (state["round"], next_round_name(state)):
            return
        want = list(problems.levels(setup["experience"], state["level"]))
        if setup.get("problem_levels") != want:
            setup.update(problem=problems.pick(setup["experience"], state["level"]), problem_levels=want)

    async def _run_turn(self, turn: Turn) -> None:
        sentences: asyncio.Queue = asyncio.Queue()
        if turn.spoken:
            await self._ack(turn)
        speaking = asyncio.create_task(self.speak(turn.utt, self.tts, sentences, gate=self._let_them_finish))
        try:
            try:
                await self._think(turn, sentences)
                if turn.result["round"] != self.state["round"]:
                    # Shown while they are told about it: "it is on your screen" must be true when it is said.
                    turn.shown = True
                    await self._send_state(turn.result)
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
        """Run the graph, pushing sentences out as they complete and are found fit to say."""
        start = turn.start
        state = {**start, "messages": [*start["messages"], turn.human]}
        # In the coding round the same question ("what is the complexity now?") is fair after each change,
        # and at the end so is "anything else?".
        asked = [] if start["kind"] in dialogue.MAY_REPEAT or start["round"] in ("dsa", "wrapup") else start["ledger"]["asked"]
        guard = dialogue.Guard(asked)
        await self._stream(turn, state, guard, sentences)
        over = turn.result["should_end"]
        if guard.repeated and not guard.asked_now and not over:
            log.info("[%s] asked again, so written again: %s", self.session["id"], guard.repeated)
            again = dialogue.Guard(asked)
            again.said = [*guard.said]
            avoid = (f'You were about to ask "{guard.repeated}", which they have already answered. You have just said aloud: '
                     f'"{" ".join(guard.said)}" Carry on from there without repeating it, and ask one different question.')
            try:
                await self._stream(turn, {**state, "avoid": avoid}, again, sentences)
            except Exception as exc:  # noqa: BLE001 - there is still a question to ask below
                log.warning("[%s] no second version: %r", self.session["id"], exc)
            if not again.asked_now and not turn.result["should_end"]:
                rnd = turn.result["round"]
                topics = dialogue.topics(start["ledger"], rnd, "planned")
                sentences.put_nowait(NEXT_TOPIC[self.lang].format(topic=topics[0]) if topics else
                                     (YOUR_QUESTIONS if rnd == "wrapup" else SOMETHING_ELSE)[self.lang])
        elif (start["asks_ai"] or guard.denied) and not dialogue.SAYS_AI.search(dialogue.norm(" ".join(guard.said))):
            # Nobody who asks is left thinking they spoke to a person, whatever the model wrote.
            turn.edited = True
            sentences.put_nowait(I_AM_AI[self.lang])
            before = [s for s in dialogue.split(last_question(start["messages"])) if dialogue.asks_something(s)]
            if not guard.asked_now and not over:
                sentences.put_nowait(before[-1] if before else GO_ON[self.lang])
        elif not guard.said or (guard.leaked and not guard.asked_now):   # nothing left that they could answer
            turn.edited = True
            sentences.put_nowait((BYE if over else GO_ON)[self.lang])

    async def _stream(self, turn: Turn, state: dict, guard: dialogue.Guard, sentences: asyncio.Queue) -> None:
        def voice(sentence: str) -> None:
            if out := guard.allow(sentence):
                sentences.put_nowait(out)
            elif guard.repeated and not guard.said:
                guard.said.append(BRIDGE[self.lang])   # heard while another question is written
                sentences.put_nowait(BRIDGE[self.lang])
            turn.edited = turn.edited or guard.edited

        splitter = speech.SentenceSplitter()
        latest = None
        async for mode, data in self._first_to_speak(state):
            if mode == "values":
                latest = data
            elif isinstance(data[0], AIMessageChunk) and (token := text_of(data[0].content)):
                turn.first_token = turn.first_token or time.monotonic()
                for s in splitter.push(token):
                    voice(s)
        for s in splitter.flush():
            voice(s)
        # Only a finished run counts: a half one can hold a tool call with no
        # result, which the model API rejects on every later turn.
        turn.result = latest

    async def _first_to_speak(self, state: dict):
        """The graph's stream. When a request is slow to start, or fails, another is sent beside it
        and the first to say something wins. A request that starts in time is passed straight through."""
        events: asyncio.Queue = asyncio.Queue()
        runs: list[asyncio.Task] = []
        held: list[list] = []       # what each run sent before a winner was known
        winner = None
        failed = 0

        async def run(n: int) -> None:
            try:
                async for item in self.graph.astream(state, stream_mode=["messages", "values"]):
                    events.put_nowait((n, item))
                events.put_nowait((n, None))
            except Exception as exc:  # noqa: BLE001 - raised again below if no other run makes up for it
                events.put_nowait((n, exc))

        def ask() -> None:
            held.append([])
            runs.append(asyncio.create_task(run(len(runs))))

        ask()
        try:
            while True:
                more = winner is None and len(runs) < MAX_REQUESTS
                try:
                    async with asyncio.timeout(ASK_AGAIN_SEC if more else STALLED_SEC):
                        n, item = await events.get()
                except TimeoutError:
                    if not more:
                        raise
                    log.warning("[%s] the interviewer is slow, asking again beside it", self.session["id"])
                    ask()
                    continue
                if winner is not None and n != winner:
                    continue
                if isinstance(item, Exception):
                    failed += 1
                    if winner is not None or (failed == len(runs) and not more):
                        raise item
                    log.warning("[%s] the interviewer failed: %r", self.session["id"], item)
                    if failed == len(runs):
                        ask()
                    continue
                if winner is None:
                    chunk = item[1][0] if item and item[0] == "messages" else None
                    if item and not (isinstance(chunk, AIMessageChunk) and (chunk.content or chunk.tool_call_chunks)):
                        held[n].append(item)
                        continue
                    winner = n
                    for i, r in enumerate(runs):
                        if i != n:
                            r.cancel()
                    for early in held[n]:
                        yield early
                if item is None:
                    return
                yield item
        finally:
            for r in runs:
                r.cancel()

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
        if turn.spoken or turn.start["kind"] in ("connect", "reconnect"):
            # They are still mid-sentence, so the full stop the recogniser added is wrong.
            self.pending = [*turn.parts[:-1], turn.parts[-1].rstrip(".।"), *self.pending]
        await self.send(type="stop", turn=turn.utt.id)
        if turn.shown:
            await self._send_state()

    def _settle(self, cut: bool) -> None:
        """Make the current turn part of the conversation."""
        turn, self.turn = self.turn, None
        utt, start, kind = turn.utt, turn.start, turn.start["kind"]
        turn.task.cancel()
        self.code_seen = turn.code
        # Cutting in on the last sentence is just a quick reply, nothing was lost.
        cut = cut and not utt.on_last_sentence()
        base = len(start["messages"])
        if turn.result and len(turn.result["messages"]) > base + 1:
            state = dict(turn.result)
            if cut or turn.edited:
                state["messages"] = cut_to_heard(state["messages"], base + 1, utt.heard() if cut else utt.text)
            if cut:
                state["should_end"] = False
                state["round_questions"] = start["round_questions"] if state["round"] == start["round"] else 0  # it will be asked again
        else:
            state = {**start, "messages": [*start["messages"], turn.human, AIMessage(content=utt.heard() or utt.text or "...")]}
        state["interrupted"] = cut
        ledger = state["ledger"]
        if state["round"] != self.state["round"]:
            log.info("[%s] round %s -> %s", self.session["id"], self.state["round"], state["round"])
        if state["round"] != self.state["round"] or kind in ("give_up", "let_go"):
            dialogue.close(ledger)
        if not cut:
            dialogue.record_said(ledger, state["round"], utt.text)
            if start["callback"] and turn.result and state["round"] == start["round"]:
                ledger["called_back"] = True
        if kind == "answer" and start["round"] != "wrapup":
            dialogue.record_claims(ledger, start["round"], turn.theirs)
        self.state = state
        self.last_said = (utt.text, time.monotonic())
        if turn.spoken:
            self.nudges = 1 if kind in ("wait", "noise") else 0  # those have just been told to take their time
            self._score(turn)
        self._sync()
        self.spawn(self.store.save(self.session))
        self.spawn(self._send_state())

    def _score(self, turn: Turn) -> None:
        kind, rnd = turn.start["kind"], turn.start["round"]
        seconds, self.talk_seconds = self.talk_seconds, 0.0
        typed, self.typed = self.typed, False
        if kind in dialogue.ASIDES:
            return
        self.session["answered"] = self.session.get("answered", 0) + 1
        words = len(speech.words(turn.theirs))
        if words and not typed:
            self.session.setdefault("answers", []).append(speech.measure(turn.theirs, seconds))
        question = last_question(turn.start["messages"])
        if kind == "code" and (problem := self.session["setup"].get("problem")):
            question = f"{problem['title']}. {problem['statement']}"    # finished code answers the problem, not whatever was asked while they wrote
        if rnd in ("intro", "wrapup") or not question:
            return
        entries = self.session.setdefault("scores", [])
        unanswered = entries[-1] if entries and entries[-1].get("gave_up") and not entries[-1]["score"] else None
        entry = {"round": rnd, "question": question, "answer": turn.human.content, "score": None}
        # One question, one entry: "I don't know" stands unless the hint gets an answer out of them.
        if kind == "hint":
            entries.append({**entry, "gave_up": True})
        elif kind == "give_up":
            if unanswered is None:
                entries.append(unanswered := {**entry, "gave_up": True})
            self.spawn(self._judge(unanswered))
        elif words >= 4 or kind == "code":
            if turn.hinted and unanswered:
                entries.pop()
                entry["hinted"] = True
            # Stored first, so an answer whose scoring is cut off is scored again for the report.
            entries.append(entry)
            self.spawn(self._judge(entry))

    async def _judge(self, entry: dict) -> None:
        setup, answered = self.session["setup"], self.session["answered"]
        try:
            score = await judge.score_answer(
                role=setup["role"], company=setup["company"], experience=setup["experience"],
                round_label=ROUND_BUDGET[entry["round"]]["label"], question=entry["question"], answer=entry["answer"],
                background=own_words(self.session), gave_up=entry.get("gave_up", False), hinted=entry.get("hinted", False),
            )
        except Exception as exc:  # noqa: BLE001
            log.warning("[%s] answer not scored: %r", self.session["id"], exc)
            return
        if score["scorable"] and score["probe"]:
            self.session["hint"] = {"round": entry["round"], "text": score["probe"], "after": answered}
        entry["score"] = score
        await self.store.save(self.session)

    # ── hearing them ──────────────────────────────────────────────

    async def on_audio(self, pcm: bytes) -> None:
        await self.stt.audio(pcm)

    async def on_stt(self, event: dict) -> None:
        kind, text, now = event.get("event"), (event.get("text") or "").strip(), time.monotonic()
        if self.deaf:
            self.deaf = False
            await self.send(type="hearing", ok=True, message="")
        if kind == "vad.speech_start":
            self.talking, self.talk_started = True, now
            self.spawn(self._warm_tts())
        elif kind == "vad.speech_end":
            self._stopped_talking()
        elif kind == "transcript.partial" and text:
            self.last_heard = now
            if await self._take_floor(text):
                await self.send(type="partial", text=" ".join([*self.pending, text]))
        elif kind == "transcript.final" and text and not self.ending:
            self.last_heard = now
            if await self._take_floor(text) and speech.words(text):
                self.pending.append(text)
                await self.send(type="final", text=" ".join(self.pending))
                if not dialogue.is_noise(" ".join(self.pending)):  # "um..." is someone about to speak: see on_tick
                    self._begin(self.pending)

    def _stopped_talking(self) -> None:
        if self.talking:
            self.talking = False
            self.last_heard = time.monotonic()
            self.talk_seconds += self.last_heard - self.talk_started

    async def on_stt_lost(self) -> bool:
        self._stopped_talking()
        if not self.deaf:
            self.deaf = True
            self.quiet_since = time.monotonic()
            await self.send(type="hearing", ok=False, message="We can't hear you right now. You can type your answers, and the interview carries on.")
        return True

    async def _typed(self, text: str) -> None:
        """An answer from the keyboard. It has the floor at once: nobody types 'hmm' to be polite."""
        text = " ".join(text.split())[:MAX_TYPED].lstrip("[ ")  # a leading bracket would read as one of our own notes
        if not text or self.ending:
            return
        if turn := self.turn:
            if turn.utt.started is None or not turn.utt.heard():
                await self._withdraw()
            else:
                self._settle(cut=not turn.utt.overdue())
                await self.send(type="stop", turn=turn.utt.id)
        self.typed = True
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
        elif kind == "answer":
            await self._typed(str(m.get("text") or ""))
        elif kind == "typing":
            self.quiet_since = time.monotonic()
        elif kind == "mute":
            self.muted = bool(m.get("on"))
            self.quiet_since = time.monotonic()
            if self.muted and self.talking:
                # Their audio stops here, so the recogniser never hears the pause that ends the sentence.
                self._stopped_talking()
                await self.stt.audio(QUIET_AUDIO)
                await self.stt.audio(QUIET_AUDIO)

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
            # Either we withdrew for a sound that turned out to be nothing, or all they have said is "um".
            if now - self.last_heard > (THINKING_SEC if dialogue.is_noise(" ".join(self.pending)) else 2.5):
                self._begin(self.pending)
            return
        quiet = now - max(self.quiet_since, self.last_heard)
        rnd = self.state["round"]
        if not self.muted and self.nudges < MAX_NUDGES:
            wait = dialogue.patience(rnd, last_question(self.state["messages"]), self.state["level"])
            if quiet > wait * (3 if self.deaf else 2 if self.state.get("kind") == "wait" else 1):  # typing is slow
                last = {"dsa": FIRST_STEP, "wrapup": GOODBYE}.get(rnd, LET_GO)
                self.nudges += 1
                self._begin([(REASSURE, REPHRASE, last)[self.nudges - 1]])
        elif quiet > (MUTED_IDLE_SEC if self.muted else IDLE_AFTER_SEC):
            await self.send(type="idle")
            await self.close()
