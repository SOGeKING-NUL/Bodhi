"""Small text rules for turn-taking and for describing how someone speaks. No models."""

import re

BACKCHANNEL = set("""hmm hm mm mmm mhm uh um ah oh aa haan han haa ha ji haanji okay ok k right yes yeah yep ya sure
accha achha acha acchha theek thik hai sahi bilkul got it see i gotcha fine alright cool nice true correct
हाँ हां हम्म जी अच्छा ठीक है सही ओके""".split())

STOP_WORDS = ("wait", "hold on", "one second", "one sec", "one minute", "ek minute", "ek second", "ruko", "rukiye",
              "excuse me", "stop", "sorry", "pardon", "रुको", "रुकिए", "एक मिनट")

# "toh", "matlab" and the like are how a Hinglish sentence is joined together, not hesitation.
FILLERS = {"um", "uh", "umm", "uhh", "hmm", "err", "like", "basically", "actually", "literally"}
HEDGES = ("i think", "i guess", "not sure", "maybe", "probably", "kind of", "sort of", "i don't know", "shayad",
          "pata nahi", "शायद", "पता नहीं")

_WORD = re.compile(r"[\w'\u0900-\u0963\u0966-\u097F]+")  # Devanagari without its full stops, । and ॥
_SENTENCE_END = re.compile(r"[.?!।]+[\"')]*\s+")


def words(text: str) -> list[str]:
    return _WORD.findall(text.lower())


_SOUNDS = str.maketrans(dict(zip("कखगघङचछजझञटठडढणतथदधनपफबभमयरलवशषसहं", "kkggnccjjnttddnttddnppbbmyrlvssshn")))


def _consonants(word: str) -> str:
    """How a word sounds without its vowels, the same for "क्योंकि" and "kyonki". Rough on purpose."""
    if word.isascii():
        word = re.sub(r"ch+", "C", word.replace("cch", "ch"))
        word = re.sub(r"([bdgjkpst])h+", r"\1", word).replace("x", "ks").translate(str.maketrans("cCfzwq", "kcpjvk"))
    out = re.sub(r"[^bcdghjklmnprstvy]", "", word.replace("ँ", "ं").translate(_SOUNDS))
    out = re.sub(r"(.)\1+", r"\1", out)
    return out.rstrip("nhv") or out.rstrip("n") or out


def is_echo(heard: str, bot_text: str) -> bool:
    """The microphone picked up our own voice: most of what was heard is what we are saying.
    In a Hinglish call the recogniser's first guesses are in Devanagari while our words are in Roman script."""
    h = words(heard)
    b = set(words(bot_text))
    by_sound = {_consonants(w) for w in b if w.isascii()}
    return bool(h) and sum(w in b or not w.isascii() and _consonants(w) in by_sound for w in h) / len(h) >= 0.7


def is_interruption(heard: str, bot_text: str) -> bool:
    """True when the candidate really wants the floor, not 'haan' or 'okay' while listening."""
    low = heard.lower()
    if any(re.search(rf"(?<!\w){re.escape(s)}(?!\w)", low) for s in STOP_WORDS):
        return True
    if is_echo(heard, bot_text):
        return False
    return sum(w not in BACKCHANNEL for w in words(heard)) >= 2


class SentenceSplitter:
    """Cuts a token stream into speakable sentences as early as possible."""

    MIN_CHARS = 20  # "Good morning." on its own sounds clipped, so it waits for the next sentence

    def __init__(self) -> None:
        self._buf = ""

    def push(self, token: str) -> list[str]:
        self._buf += token
        out, start = [], 0
        for m in _SENTENCE_END.finditer(self._buf):
            if m.end() - start >= self.MIN_CHARS:
                out.append(self._buf[start:m.end()].strip())
                start = m.end()
        self._buf = self._buf[start:]
        return out

    def flush(self) -> list[str]:
        rest, self._buf = self._buf.strip(), ""
        return [rest] if rest else []


def measure(text: str, seconds: float) -> dict:
    """How an answer was delivered."""
    w = words(text)
    low = text.lower()
    return {
        "words": len(w),
        "seconds": round(seconds, 1),
        "wpm": round(len(w) / seconds * 60) if seconds >= 3 else None,
        "fillers": sum(x in FILLERS for x in w),
        "hedges": sum(low.count(h) for h in HEDGES),
    }


def mood_hint(answers: list[dict]) -> str:
    """One line for the interviewer about the last couple of answers, or ''."""
    if not answers:
        return ""
    last = answers[-1]
    if last["words"] > 230:
        return "Their last answer ran long. It is fine to cut in politely and narrow them down."
    recent = answers[-2:]
    if len(recent) == 2 and all(a["words"] < 10 for a in recent):
        return "Their answers have been very short. Ask something more open, or make it easier to start."
    total = sum(a["words"] for a in recent) or 1
    shaky = sum(a["fillers"] + 2 * a["hedges"] for a in recent) / total
    if shaky > 0.15 and total > 25:
        return "They sound unsure of themselves. Keep your tone easy and the next question simple and concrete."
    return ""
