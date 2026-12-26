"""Claude through OpenRouter (OpenAI-compatible). Every model call goes through here."""

import os
import re
import uuid
from typing import TypeVar

from langchain_core.messages import AIMessageChunk, HumanMessage, SystemMessage
from langchain_core.outputs import ChatGenerationChunk
from langchain_openai import ChatOpenAI
from pydantic import BaseModel

T = TypeVar("T", bound=BaseModel)

# Live speech needs speed; planning, judging and reports need judgement.
LIVE_MODEL = os.getenv("LIVE_MODEL", "anthropic/claude-haiku-5.5")
SMART_MODEL = os.getenv("SMART_MODEL", "anthropic/claude-sonnet-5.5")
LLM_TIMEOUT_SEC = float(os.getenv("LLM_TIMEOUT_SEC", "60"))


class _WrittenCalls:
    """Takes tool calls out of streamed text, e.g. "Thank you, goodbye. end_interview()".
    Tokens split anywhere, so text that may still turn into a call is held back."""

    def __init__(self, names: list[str]):
        whole = "|".join(map(re.escape, names))
        begun = "|".join(re.escape(n[:i]) for n in names for i in range(1, len(n)))
        opening, closing, args = r"[`*\[(]*", r"[`*\])]*", r"\s*\([^()]{0,200}"
        self._call = re.compile(rf"({opening})\b({whole})\b({args}(?:\)|$))?{closing}")
        self._unfinished = re.compile(rf"{opening}(?:\b(?:{begun})|\b(?:{whole})\s*(?:{args}(?:\){closing})?)?)?$")
        self._held = ""
        self.found: list[str] = []      # names written with brackets, which are meant as calls

    def push(self, text: str) -> str:
        """The part of the text so far that is certainly speech."""
        text = self._held + text
        cut = self._unfinished.search(text).start()
        self._held = text[cut:]
        return self._clean(text[:cut])

    def flush(self) -> str:
        text, self._held = self._held, ""
        return self._clean(text)

    def _clean(self, text: str) -> str:
        def take(m: re.Match) -> str:
            if m[3]:
                self.found.append(m[2])
            # A bare name inside a sentence stays: the sentence makes no sense without it, so
            # dialogue.Guard, which sees whole sentences, drops all of it.
            return "" if m[3] or m[1] else m[0]
        return self._call.sub(take, text)


class _ChatModel(ChatOpenAI):
    """Now and then a model writes a tool call into its reply instead of making it. That
    text would be read aloud, so it is removed from the stream and the call made for real."""

    async def _astream(self, *args, **kwargs):
        names = [t["function"]["name"] for t in kwargs.get("tools") or [] if "function" in t]
        written, made = _WrittenCalls(names) if names else None, False
        async for chunk in super()._astream(*args, **kwargs):
            message = chunk.message
            made = made or bool(message.tool_call_chunks)
            if written and message.content and isinstance(message.content, str):
                message.content = chunk.text = written.push(message.content)
            yield chunk
        if not written:
            return
        rest = written.flush()
        calls = [] if made else [
            {"name": n, "args": "{}", "id": f"written_{uuid.uuid4().hex[:12]}", "index": i, "type": "tool_call_chunk"}
            for i, n in enumerate(dict.fromkeys(written.found))
        ]
        if rest or calls:
            yield ChatGenerationChunk(message=AIMessageChunk(content=rest, tool_call_chunks=calls))


def create_llm(model: str = LIVE_MODEL, effort: str | None = None, max_tokens: int = 1000) -> ChatOpenAI:
    """effort=None turns reasoning off, which is what keeps live replies under a second.
    Sonnet 5.5 rejects that, so SMART_MODEL calls must pass an effort."""
    return _ChatModel(
        model=model,
        api_key=os.getenv("OPENROUTER_API_KEY", ""),
        base_url="https://openrouter.ai/api/v1",
        timeout=LLM_TIMEOUT_SEC,
        max_retries=2,
        max_tokens=max_tokens,
        extra_body={"reasoning": {"effort": effort} if effort else {"enabled": False}},
    )


async def ask(schema: type[T], system: str, user: str, *, model: str = SMART_MODEL,
                            effort: str | None = "low", max_tokens: int = 6000) -> T:
    """One structured call: returns a validated `schema` instance or raises."""
    llm = create_llm(model, effort, max_tokens).with_structured_output(schema, method="json_schema", strict=True)
    result = await llm.ainvoke([SystemMessage(content=system), HumanMessage(content=user)])
    if result is None:
        raise ValueError(f"model returned no {schema.__name__}")
    return result


def text_of(content) -> str:
    """Plain text of a message whose content may be a string or a list of blocks."""
    if isinstance(content, str):
        return content
    if isinstance(content, list):
        return "".join(b if isinstance(b, str) else b.get("text", "") for b in content if isinstance(b, (str, dict)))
    return ""
