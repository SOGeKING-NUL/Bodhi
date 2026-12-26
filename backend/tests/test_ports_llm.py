"""Tool calls the model writes out as text. Run: python -m tests.test_ports_llm"""

import asyncio

from tests import fakes

from langchain_core.tools import tool

from src.services.llm import create_llm


@tool
def next_round() -> str:
    """Move on."""


@tool
def end_interview() -> str:
    """End."""


def reply(*pieces, tools=(next_round, end_interview)):
    """What reaches the interview when the provider streams these pieces."""
    async def run():
        llm = create_llm()
        with fakes.model_says(*pieces):
            whole = None
            async for chunk in (llm.bind_tools(tools) if tools else llm).astream("hi"):
                whole = chunk if whole is None else whole + chunk
        return whole
    return asyncio.run(run())


def test_written_calls_are_made_and_not_spoken():
    for text, said, calls in (
        ("Thank you, goodbye. end_interview()", "Thank you, goodbye. ", ["end_interview"]),
        ("Let us move on. `next_round()` What is a join?", "Let us move on.  What is a join?", ["next_round"]),
        ("**next_round( {} )**Next, tell me more.", "Next, tell me more.", ["next_round"]),
        ("Goodbye. end_interview(", "Goodbye. ", ["end_interview"]),
        ("Okay. [next_round] So why Redis?", "Okay.  So why Redis?", []),
        # Left whole, for the interview's sentence check to drop the whole of it.
        ("Let me call next_round now. So why Redis?", "Let me call next_round now. So why Redis?", []),
    ):
        for size in (1, 3, 7, len(text)):
            got = reply(*[text[i:i + size] for i in range(0, len(text), size)])
            assert got.content == said, (size, got.content)
            assert [c["name"] for c in got.tool_calls] == calls and all(c["id"] for c in got.tool_calls), (size, got.tool_calls)


def test_ordinary_speech_is_left_alone():
    text = "In the end, next time you interview (say, a senior), what is `O(n)`? The next round trip * 2 ends"
    for size in (1, 4, len(text)):
        got = reply(*[text[i:i + size] for i in range(0, len(text), size)])
        assert got.content == text and not got.tool_calls, got.content


def test_only_a_possible_call_is_held_back():
    """Holding back more than that would make the voice start later."""
    from src.services.llm import _WrittenCalls
    calls = _WrittenCalls(["next_round"])
    assert [calls.push(t) for t in ("Okay", ".", " next", " question", " next", "_round", "()", " Why")] == [
        "Okay", ".", " ", "next question", " ", "", "", " Why"]


def test_a_real_call_is_not_made_twice():
    got = reply("Moving on. next_round()", fakes.call("next_round"))
    assert got.content == "Moving on. " and len(got.tool_calls) == 1


def test_a_model_without_tools_is_untouched():
    assert reply("call next_round() here", tools=()).content == "call next_round() here"


if __name__ == "__main__":
    fakes.run_all(globals())
