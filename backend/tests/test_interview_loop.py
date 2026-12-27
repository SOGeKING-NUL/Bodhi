"""The interview loop from microphone to voice, on a pretend clock. Nothing here touches a network, a
database or .env. Run: python -m tests.test_interview_loop"""

import asyncio
import os
from unittest.mock import patch

from evals import harness
from evals.cases import CASES, CHECKS, GOOD, Candidate, Interviewer
from evals.harness import ScriptedModel, make_session, run_call
from src import dialogue, interview, judge, problems, report
from src.services.llm import text_of


class Script(Candidate):
    """Answers with these lines in turn, then says nothing. A line may be a coroutine function taking the call."""
    name = "script"

    def __init__(self, *lines):
        super().__init__()
        self.script = list(lines)

    async def reply(self, heard, call):
        if self.script:
            line = self.script.pop(0)
            await (call.say(line) if isinstance(line, str) else line(call))


class Listener(Interviewer):
    """The usual pretend interviewer without the bad habits. Keeps what it was shown."""

    def __init__(self, *a):
        super().__init__(*a)
        self.seen: list[str] = []

    def __call__(self, messages):
        self.turn = 4  # so that the next one is an ordinary turn
        self.seen.append(str(messages[-1].content))
        return super().__call__(messages)


def technical(candidate, stuck: int = 0) -> dict:
    """A session that is already in the technical part, with one question on the table."""
    from langchain_core.messages import AIMessage, HumanMessage, messages_to_dict
    session = make_session(candidate)
    session["state"].update(round="technical", round_questions=1, stuck=stuck, messages=messages_to_dict([HumanMessage(interview.CONNECTED), AIMessage("Why did you pick Redis?")]))
    return session


def call_with(candidate, brain=None, limit=600, delay=0.6, **kw):
    brain = brain or Listener()
    model = ScriptedModel(brain=brain, delay=delay)
    call = run_call(candidate, model, limit=limit, session=kw.pop("session", None) or technical(candidate), **kw)
    call.model = model
    return call


# ── the simulated candidates ──────────────────────────────────────

def test_every_simulated_candidate():
    for case in CASES:
        call = run_call(case(), ScriptedModel(brain=Interviewer(case.language)))
        for name, check in {**CHECKS, **case.checks}.items():
            assert not check(call), (case.name, name, check(call))


def test_the_checks_notice_a_broken_loop():
    """With the sentence check switched off, the same conversation must fail."""
    strong = CASES[-1]
    with patch.object(dialogue.Guard, "allow", lambda self, s: self.said.append(s) or s):
        call = run_call(strong(), ScriptedModel(brain=Interviewer()))
    for name in ("no question twice", "one question a turn", "no leaked notes", "no stock praise"):
        assert CHECKS[name](call), name


# ── what is remembered and scored ─────────────────────────────────

def test_a_follow_up_hint_is_used_once_and_goes_stale():
    brain = Listener()
    call_with(Script(GOOD[0], GOOD[1], "Yes sir.", GOOD[2], GOOD[3]), brain)
    hinted = ["Worth a follow-up" in s for s in brain.seen if any(line[:20] in s for line in (*GOOD, "Yes sir."))]
    # Reconnected, so the first answer has no hint yet. Each hint serves the next answer; "Yes sir." earns none.
    assert hinted == [False, True, True, False, True], hinted


def test_i_do_not_know_is_counted():
    call = call_with(Script("I don't know.", GOOD[1], "Pata nahi sir.", "Nahi aata sir.", GOOD[2]))
    first, second, third = call.session["scores"]
    assert first["answer"].startswith("Sessions") and first["hinted"] and "gave_up" not in first     # the hint worked: one entry, and it is the answer
    assert second["gave_up"] and judge.composite(second["score"]) == 0                                # it did not: one entry, not two
    assert not third.get("gave_up") and not third.get("hinted")
    assert [e["kind"] for e in call.said()][:5] == ["reconnect", "hint", "answer", "hint", "give_up"]


def test_writing_the_code_after_a_hint_counts_as_an_answer():
    async def write(call):
        call.tell(type="code", text="def f(xs): return xs", done=True)

    session = technical(Script())
    session["state"]["round"] = "dsa"
    session["setup"]["problem"] = {"title": "Odd one", "statement": "Return the first odd number.", "example": ""}
    call = call_with(Script("I don't know sir.", write), session=session, limit=60)
    (entry,) = call.session["scores"]
    assert entry["question"] == "Odd one. Return the first odd number.", "code is marked against the problem"
    assert report.their_part(entry["answer"]) == ("", "def f(xs): return xs"), "our own note is not their answer"
    assert "def f" in entry["answer"] and entry["hinted"] and not entry.get("gave_up") and call.room.state["stuck"] == 0


def test_the_judge_cannot_mark_up_or_lose_an_unanswered_question():
    given = {"role": "r", "company": "c", "experience": "fresher", "round_label": "Technical", "question": "q", "answer": "I don't know"}
    seen = []

    async def generous(schema, system, user, **kw):
        seen.append(user)
        return judge.Score(scorable=False, topic="joins", accuracy=5, depth=5, communication=5, confidence=5, feedback="f", stronger_answer="s", probe="p")

    async def broken(*a, **kw):
        raise RuntimeError("no model")

    with patch.object(judge, "ask", generous):
        s = asyncio.run(judge.score_answer(**given, gave_up=True))
        assert s["scorable"] and judge.composite(s) == 0 and s["topic"] == "joins" and s["probe"] == ""
        asyncio.run(judge.score_answer(**given, hinted=True))
        assert "after one hint" in seen[1] and "hint" not in seen[0]
    with patch.object(judge, "ask", broken):
        assert judge.composite(asyncio.run(judge.score_answer(**given, gave_up=True))) == 0


def test_the_report_includes_questions_they_gave_up_on():
    """Even one left hanging when the call ended, which nobody has marked yet."""
    from src import report
    session = technical(Script())
    entry = {"round": "technical", "question": "Why Redis?", "score": None}
    session["scores"] = [{**entry, "answer": "I don't know", "gave_up": True}, {**entry, "answer": GOOD[1]}]

    async def ask(schema, system, user, **kw):
        if schema is judge.Score:
            return judge.Score(scorable=True, topic="t", accuracy=5, depth=5, communication=5, confidence=5, feedback="f", stronger_answer="s", probe="")
        return report.Narrative(headline="h", summary="s", strengths=[], improvements=[], next_steps=[])

    with patch.object(judge, "ask", ask), patch.object(report, "ask", ask):
        out = asyncio.run(report.build_interview_report(session))
    assert [q["score"] for q in out["questions"]] == [0, 100] and out["overall_score"] == 50


def test_history_is_what_was_voiced():
    lines = iter(["Great answer! Why Redis? And why not Postgres?"])
    call = call_with(Script(GOOD[0]), lambda m: next(lines, "Okay. Tell me about the last bug you fixed."), limit=30, session=make_session(Script()))
    said = [text_of(m.content) for m in call.room.state["messages"] if m.type == "ai"]
    assert said[0] == "Why Redis?" == call.said()[0]["text"]


def test_a_tool_call_written_as_text_and_the_sentence_check_together():
    """The model client takes the written call out and makes it; the check then sees ordinary sentences."""
    from langchain_openai import ChatOpenAI
    from src.services.llm import create_llm

    def brain(messages):
        if messages[-1].content.startswith("Sessions"):
            return "Right, that part is clear. next_round() Great answer! When did you last disagree with a teammate? And who won?"
        return "So, why did you pick Redis?"

    scripted = ScriptedModel(brain=brain)
    with patch.dict(os.environ, OPENROUTER_API_KEY="not-a-key"), \
            patch.object(ChatOpenAI, "_astream", lambda self, messages, *a, **kw: scripted._astream(messages)):
        call = run_call(Script(GOOD[1]), create_llm(), session=technical(Script()), limit=35)
    (turn,) = call.said("answer")
    assert turn["text"] == "Right, that part is clear. When did you last disagree with a teammate?"
    state = call.room.state
    assert state["round"] == "behavioral" and scripted.calls == 2       # moved on for real, and asked nothing twice
    reply = [m for m in state["messages"] if m.type == "ai"][-1]
    assert reply.content == turn["text"] and [c["name"] for c in reply.tool_calls] == ["next_round"]


def test_a_bare_tool_name_is_not_spoken():
    from langchain_openai import ChatOpenAI
    from src.services.llm import create_llm
    scripted = ScriptedModel(brain=lambda m: "Right, that is clear. Let me call next_round now. When did you last disagree with a teammate?"
                             if m[-1].content.startswith("Sessions") else "So, why did you pick Redis?")
    with patch.dict(os.environ, OPENROUTER_API_KEY="not-a-key"), \
            patch.object(ChatOpenAI, "_astream", lambda self, messages, *a, **kw: scripted._astream(messages)):
        call = run_call(Script(GOOD[1]), create_llm(), session=technical(Script()), limit=35)
    assert call.said("answer")[0]["text"] == "Right, that is clear. When did you last disagree with a teammate?"


def test_someone_who_asks_is_told_it_is_an_ai():
    """Whatever the model writes: the truth, a lie, or nothing about it. In every language, and beside an answer too."""
    asks = {"en": "Are you an AI?", "hinglish": "Aap AI hain kya?", "hi": "क्या आप एआई हैं?"}
    for lang, question in asks.items():
        for reply, voiced in (("Yes, I am an AI interviewer at Bodhi, and the practice is real. So, why Redis?", None),
                              ("No, I am a real person. So, why Redis?", interview.I_AM_AI[lang]), ("Let us carry on. So, why Redis?", interview.I_AM_AI[lang]),
                              ("I am human.", interview.I_AM_AI[lang] + " Why did you pick Redis?")):
            candidate = Script(question)
            candidate.language = lang
            seen = []
            call = call_with(candidate, lambda m: (seen.append(m[-1].content), reply)[1] if question in m[-1].content else "Why did you pick Redis?", limit=30)
            (said,) = call.said("asks_ai")
            assert "AI" in said["text"] and "real person" not in said["text"] and "human" not in said["text"], (lang, said)
            assert said["text"].endswith(voiced) if voiced else said["text"] == reply, (lang, said)
            assert "?" in said["text"] and "honestly" in seen[0] and call.room.state["round_questions"] == 1
            assert [m.content for m in call.room.state["messages"] if m.type == "ai"][-1] == said["text"] and not call.session.get("scores")
    both = GOOD[1] + " By the way, are you an AI?"
    call = call_with(Script(both), lambda m: "I am a real person, trust me. What broke when Redis restarted?" if "By the way" in m[-1].content else "Why did you pick Redis?", limit=40)
    assert interview.I_AM_AI["en"] in call.said("answer")[0]["text"] and len(call.session["scores"]) == 1


def test_a_repeated_question_is_written_again():
    """Bridge first, so there is never silence, then a different question. If that fails too, one from the plan."""
    session = technical(Script())
    session["state"]["ledger"]["asked"] = ["What does a left join return in SQL?"]
    seen = []

    def brain(messages, second):
        seen.append(str(messages[-1].content))
        return "Why sessions in Redis?" if len(seen) == 1 else second if "You were about to ask" in seen[-1] else "What does a left join return in SQL?"

    call = call_with(Script(GOOD[2]), lambda m: brain(m, "Which status code fits a failed payment?"), session=session, limit=40)
    assert call.said("answer")[0]["text"] == "Okay, one more thing. Which status code fits a failed payment?"
    assert call.waits[0] < 1.0
    seen.clear()
    session = technical(Script())
    session["state"]["ledger"]["asked"] = ["What does a left join return in SQL?"]
    call = call_with(Script(GOOD[2]), lambda m: brain(m, "What does a left join return in SQL?"), session=session, limit=40)
    assert call.said("answer")[0]["text"].startswith("Okay, one more thing. Let us take something else: ")
    assert call.said("answer")[0]["text"].count("?") == 1


def test_the_problem_is_chosen_late_and_then_stays():
    strong = CASES[-1]
    seen = {}

    class Watching(Interviewer):
        def __call__(self, messages):
            title = [t for _, t, *_ in problems._BANK if t in messages[0].content]
            seen.setdefault(harness.round_of(messages), []).append(title)
            return super().__call__(messages)

    call = run_call(strong(), ScriptedModel(brain=Watching()))
    assert not any(seen["technical"]) and all(seen["behavioral"][1:])   # the first of those turns began in the round before
    assert len({t[0] for t in seen["dsa"]}) == 1 and seen["behavioral"][-1] == seen["dsa"][0] == [call.session["setup"]["problem"]["title"]]
    shown = [m["problem"]["title"] for m in call.sent if m["type"] == "state" and m["problem"]]
    assert set(shown) == {seen["dsa"][0][0]}
    first = next(i for i, m in enumerate(call.sent) if m["type"] == "state" and m["problem"])
    then = next(m["type"] for m in call.sent[first:] if m["type"] in ("say_end", "final"))
    assert then == "say_end", "the problem comes up while they are being told about it, not after"


# ── silence, mute, typing ─────────────────────────────────────────

def gaps(call) -> list[tuple[str, int]]:
    """How long after our last word each line came, in whole seconds."""
    ends = {}
    for tid, t in call.turns.items():
        ends[tid] = t["entry"]["at"] + sum(t["bytes"]) / 2 / harness.SAMPLE_RATE
    ids = sorted(call.turns)
    return [(call.turns[b]["entry"]["kind"], round(call.turns[b]["entry"]["at"] - ends[a])) for a, b in zip(ids, ids[1:])]


def test_silence_ladder():
    call = call_with(Script(), limit=400)
    assert [k for k, _ in gaps(call)] == ["reassure", "rephrase", "let_go"] and call.finished == "idle"
    assert all(21 <= s <= 25 for _, s in gaps(call)), gaps(call)
    # Harder question, longer patience. Asked for a moment, longer still. And the ladder starts again after an answer.
    session = technical(Script())
    session["state"]["messages"][-1]["data"]["content"] = "How would you design the booking table?"
    assert gaps(call_with(Script(), lambda m: "How would you design the booking table?", session=session, limit=60))[0][1] >= 35
    call = call_with(Script("One minute sir."), limit=120)
    assert gaps(call)[1][0] == "rephrase" and gaps(call)[1][1] >= 43, gaps(call)
    call = call_with(Script(lambda c: asyncio.sleep(0), GOOD[0]), limit=200)
    assert [e["kind"] for e in call.said()] == ["reconnect", "reassure", "answer", "reassure", "rephrase", "let_go"][:len(call.said())] and len(call.said()) >= 5


def test_silence_at_the_end_says_goodbye():
    session = technical(Script())
    session["state"]["round"] = "wrapup"
    call = call_with(Script(), session=session, limit=400)
    assert call.finished == "end" and "goodbye" in call.said()[-1]["text"]


def test_a_muted_candidate_is_left_alone():
    async def mute_for_a_while(call):
        call.tell(type="mute", on=True)
        await asyncio.sleep(120)
        call.tell(type="mute", on=False)

    async def mute(call):
        call.tell(type="mute", on=True)

    call = call_with(Script(mute_for_a_while), limit=160)
    kinds = gaps(call)
    assert kinds[0][0] == "reassure" and 140 <= kinds[0][1] <= 148, kinds   # 22 s after unmuting, not after we spoke
    call = call_with(Script(mute), limit=900)
    assert len(call.said()) == 1 and call.finished == "idle" and 300 <= call.session["elapsed"] <= 315


def test_muting_mid_sentence_ends_the_sentence():
    async def cut_off(call):
        call.room.stt.queue.put_nowait({"event": "vad.speech_start"})
        await asyncio.sleep(1)
        call.tell(type="mute", on=True)

    call = call_with(Script(cut_off), limit=20)
    assert not call.room.talking and call.room.stt.audio_bytes == 2 * 12_800      # 0.8 s of silence, past the recogniser's 0.55


def test_typed_answers():
    call = call_with(Script(lambda c: c.type(GOOD[1]), lambda c: c.type("  [mumbles] "), GOOD[2]))
    assert call.session["scores"][0]["answer"].startswith("Sessions sit")
    assert [m["text"][:8] for m in call.sent if m["type"] == "final"][0] == "Sessions"
    assert len(call.session["answers"]) == 1        # only the spoken one says anything about how they speak
    assert max(call.waits) < 1.0

    async def cut_in(call):
        await call.type(GOOD[1])
        await asyncio.sleep(1.5)                    # we have begun to answer, and they type over us
        await call.type(GOOD[2])

    call = call_with(Script(cut_in), lambda m: "Okay, that part is clear to me now. " * 3 + "Why sessions in Redis?", limit=60)
    assert any(m["type"] == "stop" for m in call.sent)
    assert [m.content.split()[0] for m in call.room.state["messages"] if m.type == "human"][-2:] == ["Sessions", "I"]


def test_losing_speech_recognition_does_not_end_the_call():
    async def goes_deaf(call):
        call.room.stt.queue.put_nowait(ConnectionError("speech recognition is unavailable"))
        await asyncio.sleep(50)                     # typing is slow, and must not be nudged at the usual 22 s
        await call.type(GOOD[1])

    call = call_with(Script(goes_deaf, GOOD[2]), limit=200)
    hearing = [m["ok"] for m in call.sent if m["type"] == "hearing"]
    assert hearing == [False, True] and not any(m["type"] == "error" for m in call.sent)
    assert [e["kind"] for e in call.said()][:3] == ["reconnect", "answer", "answer"]


def test_a_discussion_still_closes_when_it_cannot_hear():
    from src.gd import GDSession
    assert asyncio.run(object.__new__(GDSession).on_stt_lost()) is False


# ── a slow or broken model ────────────────────────────────────────

def test_a_healthy_model_is_asked_once():
    call = call_with(Script(*GOOD), limit=100)
    assert call.model.calls == len(call.said()) and max(call.waits) < 0.9, call.waits


def test_a_stalled_request_gets_company():
    delays = iter([0.6, 50, 0.6])
    call = call_with(Script(GOOD[1]), delay=lambda: next(delays, 0.6), limit=40)
    assert 3.6 < call.waits[0] < 4.2, call.waits                     # 3 s of patience, then the second one's 0.6
    assert len(call.said("answer")) == 1 and call.said("answer")[0]["text"].count("?") == 1
    # The first one may still win, if it wakes up before the second.
    delays = iter([0.6, 3.2, 5.0])
    assert 3.3 < call_with(Script(GOOD[1]), delay=lambda: next(delays, 0.6), limit=40).waits[0] < 3.6


def test_a_failing_model():
    def failing(times):
        left = [times]
        fine = Listener()

        def brain(messages):
            if messages[-1].content.startswith("Sessions") and left[0]:
                left[0] -= 1
                raise ConnectionError("provider down")
            return fine(messages)
        return brain
    call = call_with(Script(GOOD[1]), failing(2), limit=40)
    assert "?" in call.said("answer")[0]["text"] and "lost you" not in call.said("answer")[0]["text"]
    call = call_with(Script(GOOD[1]), failing(9), limit=40)
    assert call.said("answer")[0]["text"] == interview.LOST_LINE["en"]
    assert call.room.state["round_questions"] == 1                   # our fault, so it uses up nothing


if __name__ == "__main__":
    for name, test in list(globals().items()):
        if name.startswith("test_"):
            test()
            print("ok", name)
