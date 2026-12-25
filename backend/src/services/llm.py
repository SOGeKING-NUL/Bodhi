"""Claude through OpenRouter (OpenAI-compatible). Every model call goes through here."""

import os
from typing import TypeVar

from langchain_core.messages import HumanMessage, SystemMessage
from langchain_openai import ChatOpenAI
from pydantic import BaseModel

T = TypeVar("T", bound=BaseModel)

# Live speech needs speed; planning, judging and reports need judgement.
LIVE_MODEL = os.getenv("LIVE_MODEL", "anthropic/claude-haiku-5.5")
SMART_MODEL = os.getenv("SMART_MODEL", "anthropic/claude-sonnet-5.5")
LLM_TIMEOUT_SEC = float(os.getenv("LLM_TIMEOUT_SEC", "60"))


def create_llm(model: str = LIVE_MODEL, effort: str | None = None, max_tokens: int = 1000) -> ChatOpenAI:
    """effort=None turns reasoning off, which is what keeps live replies under a second.
    Sonnet 5.5 rejects that, so SMART_MODEL calls must pass an effort."""
    return ChatOpenAI(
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
