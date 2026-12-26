"""Interview rounds, pacing budgets and the LangGraph state schema."""

from typing import Annotated
from typing_extensions import TypedDict

from langchain_core.messages import AnyMessage
from langgraph.graph.message import add_messages

ROUNDS = ("intro", "technical", "behavioral", "dsa", "project", "wrapup")

# A part ends at whichever comes first: this many interviewer turns, or this many minutes.
ROUND_BUDGET: dict[str, dict] = {
    "intro":      {"label": "Intro",       "questions": 3, "minutes": 3},
    "technical":  {"label": "Technical",   "questions": 7, "minutes": 10},
    "behavioral": {"label": "Behavioural", "questions": 5, "minutes": 7},
    "dsa":        {"label": "DSA",         "questions": 8, "minutes": 12},
    "project":    {"label": "Project",     "questions": 5, "minutes": 7},
    "wrapup":     {"label": "Wrap-up",     "questions": 3, "minutes": 3},
}
QUICK_ROUNDS = ["intro", "technical", "behavioral", "wrapup"]
QUICK_BUDGET: dict[str, dict] = {
    "intro":      {"questions": 1, "minutes": 1.5},
    "technical":  {"questions": 4, "minutes": 2.5},
    "behavioral": {"questions": 2, "minutes": 1.5},
    "wrapup":     {"questions": 2, "minutes": 1},
}


def budget(round_name: str, quick: bool) -> dict:
    return QUICK_BUDGET.get(round_name, ROUND_BUDGET[round_name]) if quick else ROUND_BUDGET[round_name]


class InterviewState(TypedDict, total=False):
    """Everything one interview needs. Passed into the graph each turn and saved
    to the session store afterwards, so there is no LangGraph checkpointer."""

    messages: Annotated[list[AnyMessage], add_messages]
    setup: dict             # name, company, role, experience, language, persona, resume, jd, plan, quick
    rounds: list[str]       # rounds this interview will run, in order
    round: str
    round_questions: int    # questions put to them in the current round, not counting repeats and nudges
    round_started: float    # active-seconds mark when the round began
    elapsed: float          # active seconds so far (pauses while disconnected)
    should_end: bool
    kind: str               # what this turn is about: see dialogue.NOTES
    asks_ai: bool           # they want to know whether they are talking to an AI, whatever else they said
    stuck: int              # 1 after a first "I don't know" on the current question
    asides: int             # turns in a row that were not an attempt to answer
    moved: bool             # this turn has already gone on to another round
    level: int              # -2 to 2, from their recent answers: see dialogue.level
    ledger: dict            # topics, questions asked, claims worth returning to: see dialogue.new_ledger
    callback: str           # an earlier claim to ask about now
    avoid: str              # a question this reply must not repeat, when it is being written again
    judge_hint: str         # optional follow-up suggested by the last judge call
    mood_hint: str          # one line on how the candidate has been answering
    interrupted: bool       # candidate cut the interviewer off last turn
