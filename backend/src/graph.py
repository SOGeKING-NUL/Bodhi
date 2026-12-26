"""One interview turn as a LangGraph: the interviewer speaks (and may call a tool
in the same reply), then tool calls are applied. State goes in and comes out
explicitly; persistence belongs to the session store."""

from __future__ import annotations

from langchain_core.messages import AIMessage, HumanMessage, SystemMessage, ToolMessage
from langchain_core.tools import tool
from langgraph.graph import END, StateGraph

from src.dialogue import UNCOUNTED
from src.prompts import build_note, build_system_prompt, next_round_name, out_of_time, round_is_over
from src.services.llm import text_of
from src.state import InterviewState


@tool
def next_round() -> str:
    """Move the interview to its next part. Call this in the same reply in which you say
    the bridging sentence and ask the first question of the next part."""
    return ""


@tool
def end_interview() -> str:
    """End the call. Call this in the same reply as your closing words, only in the last part."""
    return ""


def _enter(state: dict, name: str) -> dict:
    return {"round": name, "round_questions": 0, "round_started": state.get("elapsed", 0.0), "judge_hint": "",
            "callback": "", "stuck": 0, "moved": True}


def apply_tools(state: InterviewState) -> dict:
    """Apply every tool call of the last reply, but move on at most once per turn."""
    updates: dict = {"messages": []}
    current = dict(state)
    for call in state["messages"][-1].tool_calls:
        if call["name"] == "next_round" and current.get("moved"):
            note = "You have already moved on once in this turn."
        elif call["name"] == "next_round" and (nxt := next_round_name(current)):
            updates.update(_enter(current, nxt))
            current.update(round=nxt, moved=True)
            note = f"Moved on. You are now in: {nxt}. If you have not asked its first question yet, ask it now."
        elif call["name"] == "end_interview":
            updates["should_end"] = True
            note = "Call ended."
        else:
            note = "There is no next part. Close the interview and call end_interview."
        updates["messages"].append(ToolMessage(content=note, tool_call_id=call["id"]))
    return updates


def _this_turn(state: dict) -> list:
    """Everything since the candidate last spoke, oldest first."""
    messages = state["messages"]
    start = max((i for i, m in enumerate(messages) if isinstance(m, HumanMessage)), default=-1)
    return messages[start + 1:]


def _after_interviewer(state: InterviewState) -> str:
    return "tools" if state["messages"][-1].tool_calls else END


def _after_tools(state: InterviewState) -> str:
    """Speak again only if this turn moved on without actually asking anything."""
    if state.get("should_end"):
        return END
    said = [text_of(m.content) for m in _this_turn(state) if isinstance(m, AIMessage)]
    # A coding problem is put to them without a question mark, so a long reply counts as asking too.
    asked = any("?" in text or len(text.split()) > 30 for text in said)
    return END if asked or len(said) >= 2 else "interviewer"


def build_interview_graph(llm):
    with_tools = llm.bind_tools([next_round, end_interview])

    async def interviewer(state: InterviewState) -> dict:
        updates: dict = {}
        last = state["messages"][-1]
        first_pass = isinstance(last, HumanMessage)  # not the second one, after a tool call
        kind = state.get("kind") or "answer"
        # Someone asking to hear the question again is not moved on, and a first "I don't know" only by the clock.
        over = {"answer": round_is_over, "give_up": round_is_over, "hint": out_of_time}.get(kind)
        if first_pass and over and over(state):
            # Pacing is arithmetic, so code does it; the model only makes the change sound natural.
            if nxt := next_round_name(state):
                updates = _enter(state, nxt)
            elif not state.get("interrupted"):  # never hang up on someone who just cut in
                updates["should_end"] = True
        current = {**state, **updates}
        messages = list(state["messages"])
        if first_pass and (note := build_note(current, just_moved="round" in updates)):
            messages[-1] = HumanMessage(content=last.content + note)
        reply = await with_tools.ainvoke([SystemMessage(content=build_system_prompt(current)), *messages])
        return {**updates, "messages": [reply], "round_questions": current.get("round_questions", 0) + (kind not in UNCOUNTED or bool(current.get("moved")))}

    g = StateGraph(InterviewState)
    g.add_node("interviewer", interviewer)
    g.add_node("tools", apply_tools)
    g.set_entry_point("interviewer")
    g.add_conditional_edges("interviewer", _after_interviewer, {"tools": "tools", END: END})
    g.add_conditional_edges("tools", _after_tools, {"interviewer": "interviewer", END: END})
    return g.compile()
