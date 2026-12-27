"""A short interview over the real routes: create, join, talk, end, report. The model, the
speech services and the database are stand-ins. Run: python -m tests.test_socket_interview"""

import asyncio
import inspect
import time

from tests import fakes

from src.interview import LOST_LINE, RECONNECTED
from src.services.stt import SarvamSTT
from src.services.tts import SarvamTTS
from src.storage import BodhiStorage

HELLO = "Hello Asha, I am from Zoho. What are you studying these days?"
STUDIES = "I am in my final year of computer science"
REDIS = "Let us talk about your work. Why did you choose Redis for the cache?"
GOODBYE = "That is all from my side. Goodbye Asha."


def history(prompt: list) -> str:
    """The conversation the model was shown, without the system prompt."""
    return "\n".join(str(m.content) for m in prompt[1:])


def test_from_join_to_report():
    with fakes.world() as w:
        sid = w.new_interview(HELLO, REDIS, (GOODBYE, "end_interview"))
        with w.join(sid) as b:
            assert b.until("config")["sample_rate"] == 24000
            assert b.hear() == HELLO
            b.speak(STUDIES)
            assert b.until("final")["text"] == STUDIES
            assert b.hear() == REDIS
            b.speak("Because reads were slow and the data changed rarely")
            assert b.hear() == GOODBYE
            b.until("end")
            assert b.closed() == 1000
        assert b.sound > 0
        assert b.rounds[0] == "intro" and "technical" in b.rounds
        assert HELLO in history(w.prompts[1]) and STUDIES in history(w.prompts[1])

        report = w.report(sid)
        assert [(t["who"], t["text"]) for t in report["transcript"]][:3] == [
            ("interviewer", HELLO), ("you", STUDIES), ("interviewer", REDIS)]
        assert [q["question"] for q in report["questions"]] == ["Why did you choose Redis for the cache?"], "the question, not all we said"
        assert w.storage.rows[sid]["ended_at"] and w.storage.rows[sid]["overall_score"] == report["overall_score"]

        with w.join(sid) as b:
            assert b.closed() == 4410, "an ended interview cannot be joined again"


def test_cutting_in_keeps_only_what_was_heard():
    long = "I read about your canteen app last night. It handles payments at lunch time. How do you stop someone paying twice?"
    with fakes.world() as w:
        sid = w.new_interview(HELLO, long)
        with w.join(sid) as b:
            b.hear()
            b.playing = False
            b.speak(STUDIES)
            b.hear()
            b.playing = True
            b.speak("Wait, actually that app was built by my friend")
            b.until("stop")
            b.hear()
        shown = history(w.prompts[-1])
        assert "I read about your canteen app last night." in shown and "paying twice" not in shown


def test_a_dropped_call_carries_on():
    with fakes.world() as w:
        sid = w.new_interview(HELLO, REDIS)
        with w.join(sid) as b:
            b.hear()
            b.speak(STUDIES)
            b.hear()
        with w.join(sid) as b:
            b.hear()
        shown = history(w.prompts[-1])
        assert STUDIES in shown and shown.count(REDIS) == 1 and RECONNECTED in shown


def test_a_second_tab_takes_over():
    with fakes.world() as w:
        sid = w.new_interview(HELLO)
        with w.join(sid) as first:
            first.hear()
            with w.join(sid) as second:
                assert first.closed() == 4000
                assert second.hear()


def test_sessions_that_cannot_be_joined():
    with fakes.world() as w:
        asyncio.run(w.store.save({"id": "theirs", "user_id": "someone-else", "kind": "interview"}))
        for sid in ("missing", "theirs"):
            with w.join(sid) as b:
                assert b.closed() == 4404


def test_leaving_early_still_gives_a_report():
    with fakes.world() as w:
        sid = w.new_interview(HELLO, REDIS)
        with w.join(sid) as b:
            b.hear()
            b.speak(STUDIES)
            b.hear()
            assert w.client.post(f"/api/sessions/{sid}/end").json() == {"status": "pending"}
            assert b.closed() == 4000
        assert {"who": "you", "text": STUDIES} in w.report(sid)["transcript"]


def test_a_tool_call_written_as_text_is_made_and_never_shown():
    with fakes.world() as w:
        sid = w.new_interview(HELLO, f"{GOODBYE} end_interview()")
        with w.join(sid) as b:
            b.hear()
            b.speak(STUDIES)
            assert b.hear() == GOODBYE
            assert b.closed() == 1000
        assert "end_interview" not in " ".join(b.captions) + str(w.report(sid)["transcript"])


def test_without_a_voice_the_interview_goes_on_in_captions():
    with fakes.world(voice_down=True) as w:
        with w.join(w.new_interview(HELLO, REDIS)) as b:
            told = b.until("voice")
            assert told["ok"] is False and "read" in told["message"]
            assert b.hear() == HELLO
            fakes.TTS.down = False
            b.speak(STUDIES)
            assert b.until("voice")["ok"] is True
            assert b.hear() == REDIS
        assert b.sound > 0


def test_a_failing_model_does_not_leave_silence():
    with fakes.world() as w:
        sid = w.new_interview(HELLO, *[RuntimeError("provider down")] * 5)
        with w.join(sid) as b:
            b.hear()
            b.speak(STUDIES)
            assert b.hear() == LOST_LINE["en"]
            w.replies = [REDIS]
            b.speak("I said I am in my final year")
            assert b.hear() == REDIS


def test_the_stand_ins_match_what_they_stand_in_for():
    for fake, real in ((fakes.Storage, BodhiStorage), (fakes.STT, SarvamSTT), (fakes.TTS, SarvamTTS)):
        for name, method in vars(fake).items():
            if callable(method) and (name == "__init__" and real is not BodhiStorage or not name.startswith("_")):
                want, got = (list(inspect.signature(getattr(c, name)).parameters) for c in (real, fake))
                assert got == want, f"{fake.__name__}.{name}{got} should take {want}"


if __name__ == "__main__":
    start = time.monotonic()
    fakes.run_all(globals())
    print(f"{time.monotonic() - start:.1f}s")
