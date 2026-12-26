"""Staying connected to the speech service. A pretend service and a pretend clock. Run: python -m tests.test_stt"""

import asyncio
import json
from types import SimpleNamespace
from unittest.mock import patch

from evals.harness import FastLoop
from src.services import stt


def dial(connections, stop_after):
    """Run the recogniser against `connections`: each is (seconds it lasts, events it sends, "clean" or "refused").
    The last one repeats. Returns when each connection was tried, and the error if it gave up."""
    loop, tried = FastLoop(), []

    class Socket:
        def __init__(self, seconds, events):
            self.seconds, self.events = seconds, events

        async def __aenter__(self):
            return self

        async def __aexit__(self, *_): ...
        async def send(self, _): ...

        async def __aiter__(self):
            for e in self.events:
                yield json.dumps({"event": e, "text": "hello"})
            await asyncio.sleep(self.seconds)       # and then a clean close

    def connect(*_, **__):
        seconds, events, how = connections[min(len(tried), len(connections) - 1)]
        tried.append(round(loop.time(), 1))
        if how == "refused":
            raise OSError("refused")
        return Socket(seconds, events)

    async def main():
        with patch.object(stt.websockets, "connect", connect), patch.object(stt, "time", SimpleNamespace(monotonic=loop.time)):
            async def listen():
                async for _ in stt.SarvamSTT("no-key").events():
                    pass
            try:
                await asyncio.wait_for(listen(), stop_after)
            except TimeoutError:
                return None
            except ConnectionError as exc:
                return str(exc)

    try:
        return loop.run_until_complete(main()), tried
    finally:
        loop.close()


def test_a_service_that_keeps_closing_is_not_hammered():
    """It answers, then closes politely, again and again. Before, this was a loop without a pause."""
    error, tried = dial([(0.0, ["ready"], "clean")], stop_after=60)
    gaps = [round(b - a, 1) for a, b in zip(tried, tried[1:])]
    assert error is None and gaps[:5] == [0.3, 0.6, 1.2, 2.4, 4.8] and set(gaps[5:]) == {5.0}, gaps


def test_the_pause_starts_again_after_a_healthy_stretch():
    _, tried = dial([(0.0, ["ready"], "clean")] * 3 + [(60.0, ["ready"], "clean"), (0.0, ["ready"], "clean")], stop_after=65)
    assert tried[4] - tried[3] == 60.0                       # a long one is replaced at once
    assert round(tried[5] - tried[4], 1) == 0.3              # and the next drop starts from the bottom


def test_a_quiet_but_lasting_connection_is_not_a_failure():
    error, tried = dial([(60.0, [], "clean")], stop_after=400)
    assert error is None and len(tried) == 7


def test_giving_up():
    """Four in a row without a word, whether refused or closed politely, and the room is told."""
    for how in ("refused", "clean"):
        error, tried = dial([(0.0, [], how)], stop_after=60)
        assert error and len(tried) == 4 and tried[-1] <= 2.2, (how, tried)


if __name__ == "__main__":
    for name, test in list(globals().items()):
        if name.startswith("test_"):
            test()
            print("ok", name)
