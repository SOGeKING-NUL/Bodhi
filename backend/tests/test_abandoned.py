"""A session someone walks away from still ends in a report. Fakes only: no database, no .env.
Run: python -m tests.test_abandoned"""

import asyncio
from types import SimpleNamespace
from unittest.mock import patch

from langchain_core.messages import AIMessage, HumanMessage, messages_to_dict

from src import cache
from src.api import sessions
from src.interview import CONNECTED, new_state

SETUP = {"name": "Asha", "company": "TCS", "role": "Developer", "experience": "fresher", "persona": "priya", "language": "en", "quick": True}


class Storage:
    def __init__(self):
        self.ended, self.reports = [], []

    def mark_ended(self, sid):
        self.ended.append(sid)

    def save_report(self, sid, *_):
        self.reports.append(sid)


class Room:
    """Stands in for InterviewSession: the candidate says something (or not) and the line drops."""
    spoke, stay, finished = True, 0.0, False

    def __init__(self, ws, session, store, *_):
        self.session, self.store = session, store

    async def run(self):
        sessions.ACTIVE[self.session["id"]] = self
        if self.session["kind"] == "gd":
            self.session["turns"] = [{"who": "moderator", "text": "Anyone may begin."}] + [{"who": "you", "text": "I agree."}] * Room.spoke
        else:
            said = [HumanMessage(CONNECTED), AIMessage("Could you introduce yourself?")] + [HumanMessage("I am Asha.")] * Room.spoke
            self.session["state"]["messages"] = messages_to_dict(said)
        self.session["ended"] = Room.finished
        await self.store.save(self.session)
        await asyncio.sleep(Room.stay)
        del sessions.ACTIVE[self.session["id"]]


class Socket:
    def __init__(self, app):
        self.app, self.closed = SimpleNamespace(state=app), None

    async def accept(self): ...

    async def close(self, code):
        self.closed = code


def scenario(steps, after=0.05, kind="interview", **room):
    """Run `steps(join, app)` with a delay of `after` seconds, wait it out, and return the storage."""
    async def who(ws):
        return "u1"

    async def built(session):
        assert session["kind"] == kind      # each kind gets its own report
        return {"overall_score": 50, "summary": "s"}

    async def main():
        app = SimpleNamespace(store=cache.SessionStore(None), storage=Storage(), sarvam_key="", graph=None)
        state = {k: v for k, v in new_state(SETUP).items() if k != "setup"}
        own = {"state": state} if kind == "interview" else {"turns": []}
        await app.store.save({"id": "s1", "kind": kind, "user_id": "u1", "setup": SETUP, "elapsed": 0.0, **own})

        async def join():
            ws = Socket(app)
            await sessions.join(ws, "s1")
            return ws.closed
        await steps(join, app)
        await asyncio.sleep(after * 4)
        assert not sessions.ABANDONED
        return app.storage

    with patch.multiple(Room, **{"spoke": True, "stay": 0.0, "finished": False, **room}), \
            patch.multiple(sessions, authenticate_websocket=who, InterviewSession=Room, GDSession=Room, ABANDONED_AFTER_SEC=after,
                           **({"build_gd_report": built} if kind == "gd" else {})), \
            patch.object(sessions.report, "build_interview_report", built):
        return asyncio.run(main())


def test_walking_away_gets_a_report():
    async def leave(join, app):
        await join()
        assert not app.storage.ended     # not at once: they may only have lost the line
    got = scenario(leave)
    assert got.ended == ["s1"] and got.reports == ["s1"]

    async def leave_then_look(join, app):
        await join()
        await asyncio.sleep(0.15)
        assert await join() == 4410      # over, as if they had ended it themselves
    assert scenario(leave_then_look).reports == ["s1"]


def test_coming_back_in_time_keeps_it_open():
    async def back(join, app):
        await join()
        await asyncio.sleep(0.03)
        await join()
        await asyncio.sleep(0.03)        # past the first deadline, not the second
        assert not app.storage.ended and not (await app.store.load("s1")).get("ended")
    assert scenario(back).reports == ["s1"]


def test_nothing_to_report():
    async def leave(join, app):
        await join()
    assert not scenario(leave, spoke=False).ended       # they never said a word
    assert not scenario(leave, finished=True).ended     # it ended by itself, and has its report already


def test_an_abandoned_discussion_is_treated_the_same():
    async def leave(join, app):
        await join()
        assert not app.storage.ended
    got = scenario(leave, kind="gd")
    assert got.ended == ["s1"] and got.reports == ["s1"]
    assert not scenario(leave, kind="gd", spoke=False).ended and not scenario(leave, kind="gd", finished=True).ended


def test_the_wait_is_shorter_than_the_session_is_kept():
    assert 1800 <= sessions.ABANDONED_AFTER_SEC <= cache.TTL_SEC / 2


if __name__ == "__main__":
    for name, test in list(globals().items()):
        if name.startswith("test_"):
            test()
            print("ok", name)
