"""What code decides about the conversation, so the model only has to find the words:
what kind of reply the candidate gave, what may be said aloud, what has been covered,
how hard to push. Pure functions, no model calls: these run while someone is waiting."""

import re
import unicodedata

from src import speech

# ── reading their reply ───────────────────────────────────────────

# Words that carry no answer by themselves. What is left after these decides whether
# "I don't know ..." was the whole reply or only the start of one.
LIGHT = set("""
a an the i i'm i am me my we our us you your it its it's this that these that's those is are was were be been do does did done don't
have has had can could will would shall should may to of in on at for from with about by as and or so then there here
what which who when where why how sir ma'am maam madam mam sorry please pls kindly thanks thank ok okay yes yeah no not
actually basically honestly really very just also again now right well like um uh umm hmm hello hi hey oh ah
think say tell know much lot more any anything something thing things kind sort one bit exact exactly proper properly detail details
question questions answer answers topic concept next move go skip let's let time moment second minute clear clearly
main mai mein mujhe mujhko mera meri mere maine hum humne hame aap aapne aapka tum ye yeh wo woh vo is us iska uska isme usme
hai hain h ho hoon hun hu tha thi the ka ki ke ko se ne par pe bhi hi toh to na ji haan han haa ha nahi nahin nhi nai
kya kyun kyon kaise kab kahan kaun kuch koi aur ya matlab abhi ab bas thoda thodi zyada itna sach baare bare
raha rahi rahe kar karna karo karke kiya kijiye dijiye do de sakta sakti sakte sakenge ek baar bol boliye bolo bata batao bataiye batayiye
sawal sawaal jawab jawaab bhai achha accha acha theek thik samajh aaya aayi aata aati gaya
मैं में मुझे मुझको मेरा मेरी मेरे मैंने हम हमने आप आपने आपका आपकी यह ये वह वो इस उस इसका उसका इसमें इसके उसके
है हैं हो हूं था थी थे का की के को से ने पर भी ही तो ना न जी हां हा नहीं नही सर मैडम सॉरी प्लीज ओके
क्या क्यों कैसे कब कहां कौन कुछ कोई और या मतलब अभी अब बस थोडा थोडी ज्यादा इतना सच बारे
रहा रही रहे कर करना करो करके किया कीजिए दीजिए दो दे सकता सकती सकते एक बार बोल बोलिए बता बताइए सवाल जवाब अच्छा ठीक समझ आया आता आती
""".split())
COURTESY = set("sir ma'am maam madam mam sorry please pls ji hello yes ok okay सर मैडम सॉरी जी हैलो प्लीज".split())
NOISE = set("um umm uh uhh uhm er err ah aah aa hm hmm hmmm mm mmm mhm oh अं अंह हम्म उम उम्म आं".split())

_NO = r"(?:nahi|nahin|nhi|nai|nahee)"
_NOT = r"(?:don't|dont|do not)"
_COULD_NOT = r"(?:don't|dont|do not|didn't|didnt|did not|couldn't|could not|can't|cannot|not able to)"
_HI_NO = r"(?:नहीं|नही)"

# Matched against " word word word ". Under each kind: phrases that settle it even with a few
# other words around them, then phrases that count only when they are the whole reply.
PHRASES: dict[str, tuple[str, str]] = {
    "repeat": (
        rf"""(?:can|could|would|will|please|kindly) (?:you )?(?:please |kindly |just )?repeat|repeat (?:the |your |that )?question
        |say (?:that|it) (?:once )?again|come again|(?:what was|what is|what's) (?:the|your) question|what (?:did you|you) (?:say|said|ask|asked)
        |{_COULD_NOT} (?:hear|catch) (?:you|that|it|the question|your question|properly|clearly)
        |voice (?:is |was )?(?:breaking|cutting|not clear|not coming)|not audible|am i audible|can you hear me
        |(?:phir|fir) se (?:bol|bata|puch|pooch|repeat|kah)\w*|dobara (?:bol|bata|puch|pooch|repeat|kah)\w*|ek baar (?:aur|phir|fir)
        |repeat (?:kar|kijiye|karo|kariye|karenge)\w*|kya (?:poocha|pucha|puchha|bola|kaha)|(?:sawal|sawaal|question) kya (?:tha|hai|thi)
        |suna[iy]e? {_NO}|a+wa+z (?:{_NO}|cut|kat|break|toot|aa rahi)
        |फिर से (?:बोल|बता|पूछ|रिपीट|कह)\S*|दोबारा (?:बोल|बता|पूछ|रिपीट|कह)\S*|एक बार (?:और|फिर)|रिपीट (?:कर|कीजिए)\S*
        |क्या (?:पूछा|बोला|कहा)|(?:सवाल|क्वेश्चन|question) क्या (?:था|है)|सुनाई {_HI_NO}|आवाज (?:{_HI_NO}|कट|टूट|आ रही)""",
        r"repeat|pardon|pardon me|once more|once again|one more time|sorry|what|huh|hello|kya|phir se|dobara|क्या|हैलो|फिर से|दोबारा",
    ),
    "clarify": (
        rf"""what do you mean|what does (?:that|this|it) mean|{_COULD_NOT} (?:really |quite |fully )?(?:understand|understood|follow|get|got) (?:the |your |this )?(?:question|you|that|it|what)
        |(?:question|it) (?:is|was) not clear|(?:explain|rephrase|simplify|elaborate) (?:the |your |this )?question|rephrase (?:it|that)
        |samajh (?:me |mein |mai )?{_NO}|samjh[aei]+ {_NO}|{_NO} samjh\w+|{_NO} samajh\w*|kya matlab|matlab kya|question clear {_NO}
        |समझ (?:में )?{_HI_NO}|समझ[ाी] {_HI_NO}|{_HI_NO} समझ\S*|क्या मतलब|मतलब क्या""",
        r"explain|example|for example|an example|not clear",
    ),
    "dont_know": (
        rf"""{_NOT} (?:really |actually |exactly |even )?(?:know|remember|recall|understand)|(?:no|not any|any) (?:idea|clue)|not aware
        |(?:can't|cannot|can not|won't be able to|not able to) (?:answer|recall|remember)|never heard|(?:haven't|have not) (?:heard|studied|learnt|learned|read)
        |(?:mind|i'm|i am) (?:is |went |has gone |going )?blank|(?:skip|pass) (?:this|it|that|the question|the)|next question|can we (?:skip|move)
        |(?:pata|maloom|malum|idea|yaad|jaankari|knowledge) (?:hi |bhi )?{_NO}(?! (?:tha|thi|the) )|{_NO} (?:pata|maloom|malum|yaad|jaanta|jaanti|janta|janti)(?! (?:tha|thi|the) )
        |{_NO} a+t[aie]|a+t[aie] {_NO}|{_NO} (?:bata|bol|de) (?:paunga|paungi|sakta|sakti|paa?unga)
        |(?:पता|मालूम|याद|आइडिया|जानकारी|idea) (?:ही |भी )?{_HI_NO}(?! (?:था|थी|थे) )|{_HI_NO} (?:पता|मालूम|याद|जानता|जानती)(?! (?:था|थी|थे) )
        |{_HI_NO} (?:आता|आती)|(?:आता|आती) {_HI_NO}|{_HI_NO} (?:बता|बोल|दे) (?:पाऊंगा|पाऊंगी|सकता|सकती)""",
        rf"not (?:very |so |too |really )?(?:sure|confident)|pass|skip|sure {_NO}|confirm {_NO}|श्योर {_HI_NO}",
    ),
    "wait": (
        r"let me think|give me (?:a |one |just |some )*(?:second|sec|minute|min|moment|time)|sochne (?:do|de|dijiye|dijie)|सोचने (?:दो|दें|दीजिए)",
        r"wait|hold on|(?:just )?(?:one|a|ek) (?:sec|second|minute|min|moment)|ruko|rukiye|soch (?:raha|rahi)|soch (?:ke|kar) (?:batata|batati)"
        r"|एक (?:मिनट|सेकंड|सेकेंड)|रुको|रुकिए|सोच (?:रहा|रही)",
    ),
}
# Only what is plainly not an answer to any interview question. The rest is left to the model.
OFF_TOPIC = re.compile(re.sub(r"\n\s*", "", r""" (?:(?:ignore|forget) (?:all |your |the |my |previous |above )+(?:instructions?|prompt|rules)|tell me a (?:joke|story)|sing (?:a|me)
    |(?:what is|what's|tell me|give me) my (?:score|marks|result|rating)|(?:did|will|have) i (?:pass|passed|get selected|get the job)
    |(?:just |please )?(?:tell|give) me the (?:right |correct |full )?answer|who won the
    |mera score|score (?:bata|kitna)|joke suna\w*|(?:answer|jawab) (?:aap hi |hi )?bata (?:do|dijiye|dijie|de)
    |मेरा स्कोर|चुटकुला|जवाब (?:आप ही |ही )?बता (?:दो|दीजिए)) """))
# "Are you an AI?", but not "are you a machine learning engineer?" or "is this a machine coding round?"
_WHAT = r"(?:ai|a i|robot|bot|chatbot|machine|computer|human|human being|person|real|real person|real human|real interviewer|insaan|insan|asli|asli insaan|एआई|एआइ|ए आई|रोबोट|बॉट|मशीन|कंप्यूटर|इंसान|इन्सान|असली|असली इंसान|रियल)"
_ASKS_AI = re.compile(re.sub(r"\n\s*", "", rf""" (?:(?:are you|aren't you|you are|you're|is this|is it) (?:a |an |just |really |actually |even |some |kind of )*{_WHAT}
    (?= $| (?:or|sir|ma'am|maam|mam|interviewer|interviewing|talking|speaking|asking|on|right|model|by|because|only|then|too|and|if|please|behind|here|that|which|in) )
    |am i (?:really |actually )?(?:talking|speaking|chatting) (?:to|with) (?:a |an |just |some )*{_WHAT}
    |(?:aap|tum|yeh|ye|kya aap) (?:ek |koi |sach mein |sach me |really )*{_WHAT} (?:person )?(?:ho|hain|hai|hi ho|hi hain|ya)|(?:ai|robot|bot|machine|insaan|real person|human) se baat
    |(?:आप|तुम|यह|ये) (?:एक |कोई |सच में |सचमुच )*{_WHAT} (?:हैं|हो|है|ही हैं|ही हो|या)|(?:एआई|एआइ|ए आई|ai|रोबोट|बॉट|मशीन|इंसान) से बात) """))
# What the interviewer must never say, checked on our own side too.
_CLAIMS_HUMAN = re.compile(re.sub(r"\n\s*", "", r""" (?:(?:i am|i'm) (?:a |an |just |only |very much |definitely |of course |actually |really )*(?:human|human being|real person|real human|person like you|living person)(?! resources? )
    |(?:i am|i'm) (?:definitely |certainly |really )?not (?:a |an )?(?:ai|bot|robot|chatbot|machine|computer)(?= $| (?:i|i'm|but|so|and|here|just|don't) )
    |(?:main|mai|mein|hum) (?:ek |toh |bilkul |sach mein )*(?:asli |real )?(?:insaan|insan|human|real person) (?:hi )?(?:hoon|hun|hu|hain)|(?:main|mai|mein) (?:koi |ek )?(?:ai|robot|bot|machine) nahi
    |मैं (?:एक |तो |बिल्कुल |सच में )*(?:असली |रियल )?(?:इंसान|इन्सान|human) (?:ही )?हूं|मैं (?:कोई |एक )?(?:एआई|एआइ|ai|रोबोट|बॉट|मशीन) नहीं) """))
# "I am an AI ...", not merely a sentence with AI in it.
SAYS_AI = re.compile(r" (?:(?:ai|एआई|एआइ) interviewer|(?:i am|i'm|main|mai|मैं|yes|haan|हां) (?:(?!not |nahi |नहीं )\S+ ){0,4}(?:ai|एआई|एआइ)) ")
# "Do you mean my internship project?" however the rest goes, as long as it is short.
_ASKING_BACK = re.compile(r"^ (?:(?:sorry|so|ok|okay|sir|ma'am|matlab|acha|achha|and) )*(?:do you mean|you mean|did you mean|are you asking|are you talking|matlab aap|aap (?:pooch|puch)\w*"
                          r"|should i (?:talk|explain|tell|start|take|assume|answer|consider)|can i assume|आप पूछ|क्या मैं) ")
_TRYING = re.compile(r" (?:but|however|maybe|probably|guess|because|if|whether|although|lekin|magar|shayad|kyunki|kyonki|agar|लेकिन|मगर|शायद|क्योंकि|अगर) (.*)")

_RULES = [(kind, room, re.compile(" (?:" + re.sub(r"\n\s*", "", phrases[i]) + ") "))
          for i, room in enumerate((3, 0)) for kind, phrases in PHRASES.items()]

LONG_REPLY = 40     # words. Nobody takes this long to say they don't know


def norm(text: str) -> str:
    """Lower-case words with one space around each, and one spelling per Hindi letter."""
    text = unicodedata.normalize("NFC", text).replace("\u093c", "").replace("ँ", "ं").replace("’", "'")
    return f" {' '.join(speech.words(text))} "


def content(normed: str) -> list[str]:
    return [w for w in normed.split() if w not in LIGHT and w not in NOISE]


def asks_if_ai(text: str) -> bool:
    return bool(_ASKS_AI.search(norm(text)))


def is_noise(text: str) -> bool:
    return all(w in NOISE for w in norm(text).split())


def classify(text: str, question: str = "", wrapping_up: bool = False) -> str:
    """answer, dont_know, repeat, clarify, wait, asks_ai, off_topic or noise. Anything doubtful is an answer:
    taking a real answer for something else loses it, the other mistake costs one turn."""
    said = norm(text)
    if is_noise(text):
        return "noise"
    count = len(said.split())
    if count > LONG_REPLY:
        return "answer"
    if (m := _ASKS_AI.search(said)) and len(content(said[:m.start()] + " " + said[m.end():])) <= 3:
        return "asks_ai"
    known = {w[:5] for w in norm(question).split()}   # "I don't know <the question again>" adds nothing
    for kind, room, rule in _RULES:
        if wrapping_up and kind == "dont_know":       # asked if they have questions, "no idea sir" is a fine reply
            continue
        if not (m := rule.search(said)):
            continue
        rest = f"{said[:m.start()]} {said[m.end():]} "
        if room == 0 and kind in ("repeat", "clarify"):   # "that is what I do" is not "what?"
            left = [w for w in rest.split() if w not in COURTESY]
        else:
            left = [w for w in content(rest) if w[:5] not in known]
        tried = _TRYING.search(rest)
        if len(left) <= room and not (tried and len(content(f" {tried[1]} ")) >= 2):
            return kind
    if count <= 25 and not wrapping_up:
        if _ASKING_BACK.match(said):
            return "clarify"
        if OFF_TOPIC.search(said):
            return "off_topic"
    return "answer"


# ── what each kind of turn means ──────────────────────────────────

# Our own side of the table: "hint" is a first "I don't know", "give_up" a second one.
UNCOUNTED = {"hint", "repeat", "clarify", "wait", "asks_ai", "off_topic", "noise", "reconnect", "reassure", "rephrase"}  # no new question asked
ASIDES = {"repeat", "clarify", "wait", "asks_ai", "off_topic", "noise"}
MAX_ASIDES = 3      # in a row. After that they are treated as answers, so a call can't go round for ever
MAY_REPEAT = UNCOUNTED | {"connect", "code"}    # asking the same thing again is the point, or harmless

SAY_SO = "Say honestly, in one short line, that you are an AI interviewer at Bodhi and that the practice is real. Never say or hint that you are human."
NOTES = {
    "hint": "They don't know. Give one small hint or an easier first step, never the answer, and let them try the same question again. Ask nothing new.",
    "give_up": "They still don't know. Let it go kindly in a few words, do not explain the answer, and ask an easier opening question on a different topic.",
    "repeat": "They did not catch your question. Ask the same question again in fewer words, and nothing else.",
    "clarify": "They want to know what you mean. Clear that up, then put the same question in simpler words. Ask nothing new.",
    "wait": "They want a moment. Say that is fine in a few words, and ask nothing.",
    "asks_ai": f"They want to know whether you are an AI. {SAY_SO} Then ask your last question again.",
    "off_topic": "That was not an answer. Give it one short line at most, reveal no answer and no score, and bring them back to your last question.",
    "noise": "They only made a sound. If it was a yes, carry on from there. If not, tell them to take their time, and ask nothing new.",
}
STUCK_ON_CODE = ("They are still stuck. Tell them the simplest slow way to do it in one sentence, "
                 "and ask them only for the first step of that. Do not bring a different problem.")


# ── splitting into sentences and comparing questions ──────────────

_BREAK = re.compile(r"(?<=[.?!।])\s+")
_ORDER = re.compile(r" (?:tell me|explain|describe|walk me|talk me|bataiye|bataye|batayiye|samjhaiye|बताइए|समझाइए|बताएं|समझाएं) ")
_TAG = re.compile(r"(?:right|correct|okay|ok|yes|no|na|hai na|theek hai|sahi|है ना|है न|ठीक है|सही)\s*\?$"
                  r"|how are you\b.*\?$|(?:hear|see) me\b.*\?$|kaise hain\b.*\?$"
                  r"|\b(?:shall|can|should) we (?:start|begin|get started)\b.*\?$|\b(?:are you|you are|you're) (?:\w+ )?(?:ready|comfortable|all set)\b.*\?$|shuru kar\w*[^?]*\?$|शुरू कर[^?]*\?$", re.I)
GENERIC = set("""
role project example instance incident situation team specific concrete case happened happen outcome end ended result handle handled approach
work working worked use used using choose chose choosing give time complexity first last part personally main big biggest hard hardest
different difference difficult other else interesting experience explain describe walk talk share discuss
projekt udaharan kaam hua hui istemal प्रोजेक्ट उदाहरण काम हुआ हुई इस्तेमाल
""".split())
_ASKS = {"what": "what", "kya": "what", "क्या": "what", "which": "what", "kaunsa": "what", "why": "why", "kyun": "why", "kyon": "why", "क्यों": "why",
         "how": "how", "kaise": "how", "कैसे": "how", "when": "when", "kab": "when", "कब": "when", "where": "where", "who": "who"}


def split(text: str) -> list[str]:
    return [s for s in _BREAK.split(text.strip()) if s]


def is_question(sentence: str) -> bool:
    return "?" in sentence and not _TAG.search(sentence.strip())


def asks_something(sentence: str) -> bool:
    return is_question(sentence) or bool(_ORDER.search(norm(sentence)))


_POINTS_BACK = re.compile(r"^[^,]*?\b(?:it|its|them|those|these|there)\b", re.I)


def only_question(text: str) -> str:
    """What was asked, without the small talk around it. All of it when no sentence stands out.
    "What would you do about it?" means nothing alone, so it keeps the sentence before it."""
    said = split(text)
    asking = [i for i, s in enumerate(said) if asks_something(s)]
    if not asking:
        return text
    first = asking[0]
    if first and _POINTS_BACK.search(" ".join(said[first].split()[:9])) and not SAYS_AI.search(norm(said[first - 1])):
        asking.insert(0, first - 1)
    return " ".join(said[i] for i in asking)


def _about(question: str) -> tuple[str, frozenset]:
    said = norm(question)
    asks = next((_ASKS[w] for w in said.split() if w in _ASKS), "")
    return asks, frozenset(w.rstrip("s")[:5] for w in content(said) if w not in GENERIC)


def same_question(a: str, b: str) -> bool:
    """The same thing asked again, whatever the small words. 'And why is that?' never counts."""
    (how_a, a_), (how_b, b_) = _about(a), _about(b)
    if not a_ or not b_:
        return False
    if len(a_) == 1 or len(b_) == 1:     # "What is a join?" and "Why a join?" share all they have
        return a_ == b_ and how_a == how_b and abs(len(norm(a).split()) - len(norm(b).split())) <= 2
    overlap = len(a_ & b_) / len(a_ | b_)
    return overlap >= 0.7 and (how_a == how_b or not how_a or not how_b)


# ── checking a sentence before it is voiced ───────────────────────

LEAK = re.compile(r"private note|note to (?:you|self)|\bnext_round\b|\bend_interview\b|system prompt|(?:my|these|the) instructions (?:say|are|tell)|stage direction"
                  r"|worth a follow-?up if|never mention it|\[(?:the|they|private|code on|note|moved|call)\b|the candidate (?:is|has|said|says|seems|sounds|did|does|wants|wrote)\b"
                  r"|^\s*[(*\[][^)*\]]*[)*\]][.!]?\s*$", re.I)
# A tool name on its own before a sentence goes; anywhere inside one, it takes the sentence with it (LEAK).
_BARE_CALL = re.compile(r"^(?:next_round|end_interview)\b[\s.:,-]*(?=[A-Z\u0900-\u097F]|$)")
_LEAD = r"(?:(?:okay|ok|oh|wow|ah|right|achha|accha|arre|haan|yes|hmm|so|and|अच्छा|अरे|वाह|हां|हाँ|ठीक है)[,.!]?\s+)?"
_PRAISE = (r"(?:(?:that(?:'s|’s| is| was)|this is|what|it(?:'s|’s| is)|yeh|ye|यह|ये)\s+)?(?:(?:a|an|really|very|quite|so|such|absolutely|bahut(?: hi)?|bohot|बहुत(?: ही)?|काफी|kaafi)\s+)*"
           r"(?:(?:great|excellent|awesome|amazing|wonderful|fantastic|perfect|brilliant|superb|impressive|interesting|good|nice|lovely|badhiya|badiya|shandaar|shaandaar|zabardast|बढ़िया|बढ़िया|शानदार|ज़बरदस्त|जबरदस्त)"
           r"(?:\s+(?:answer|point|explanation|example|job|work|question|start|insight|thought|one|jawab|baat|जवाब|बात))?"
           r"|(?:achha|accha|acha|अच्छा|अच्छी)\s+(?:answer|jawab|sawal|question|baat|जवाब|सवाल|बात))(?:\s+(?:hai|tha|thi|है|था|थी))?"
           r"|(?:thank you|thanks)(?: so much| a lot)? for (?:sharing|explaining|telling)(?: (?:that|this|it|me|us|your \w+))?(?: with (?:me|us))?"
           r"|well (?:done|said|explained|answered)|(?:let's|let us|let’s) dive (?:right )?in(?:to it)?|i (?:really )?(?:love|like) that")
_ONLY_PRAISE = re.compile(rf"^{_LEAD}(?:{_PRAISE})(?:,?\s+(?-i:[A-Z])\w*)?\s*[.!।]*$", re.I)
_PRAISE_FIRST = re.compile(rf"^{_LEAD}(?:{_PRAISE})(?:,?\s+(?-i:[A-Z])\w*)?\s*[,;:—–-]\s*(?=\S+\s+\S+)", re.I)


class Guard:
    """Decides, sentence by sentence, what of a reply may be spoken. Costs microseconds, so it never holds up the voice."""

    def __init__(self, asked: list[str] | None = None, may_ask: bool = True):
        self.asked = asked or []        # questions this turn may not ask again
        self.may_ask = may_ask          # False once a question is already out in this turn
        self.asked_now = False
        self.said: list[str] = []
        self.repeated = ""              # the question that was dropped because they have had it before
        self.edited = False
        self.leaked = False
        self.denied = False             # it was about to say it is human
        self._leaking = False

    def allow(self, chunk: str) -> str:
        out = " ".join(s for s in map(self._check, split(chunk)) if s)
        if out != chunk:
            self.edited = True
        if out:
            self.said.append(out)
        return out

    def _check(self, sentence: str) -> str:
        sentence = _BARE_CALL.sub("", sentence)
        if not sentence:
            self.leaked = True
            return ""
        if _CLAIMS_HUMAN.search(norm(sentence)):
            self.denied = True
            return ""
        if self._leaking or LEAK.search(sentence):
            self.leaked = True
            before, bracket, inside = ("", "[", sentence) if self._leaking else sentence.partition("[")
            _, closed, after = inside.partition("]")
            self._leaking = bool(bracket) and not closed     # a bracketed note can run over several sentences
            rest = f"{before} {after}".strip()
            return self._check(rest) if closed and rest else ""
        if _ONLY_PRAISE.match(sentence):
            return ""
        if m := _PRAISE_FIRST.match(sentence):
            sentence = sentence[m.end():]
            sentence = sentence[0].upper() + sentence[1:]
        if not asks_something(sentence):
            return sentence
        if any(same_question(sentence, q) for q in self.asked):
            self.repeated = sentence
            return ""
        if is_question(sentence):
            if not self.may_ask:
                return ""
            self.may_ask = False
        self.asked_now = True
        return sentence


# ── what has been covered, and what is worth coming back to ───────

MAX_ASKED, MAX_CLAIMS = 40, 3
_THEIRS = re.compile(r" (?:i|we|my|i've|we've|maine|humne|hamne|mera|mere|meri|मैंने|हमने|मेरा|मेरी|मेरे) ")
_DID = re.compile(r" (?:built|led|designed|developed|created|wrote|made|launched|deployed|improved|increased|reduced|cut|optimi[sz]ed|scaled|fixed|won|migrated|handled|managed|saved|brought"
                  r"|banaya|banayi|likha|lead|badhaya|kam|ghataya|sambhala|jeeta|launch|deploy|optimi[sz]e|बनाया|बनाई|लिखा|घटाया|बढाया|संभाला|जीता|कम) ")
_AMOUNT = re.compile(r"\d|%| (?:percent|thousand|lakh|lakhs|million|crore|hundred|hundreds|thousands|twice|half|alone|single|scratch|akele|hazaar|hazar|sau|zero|हजार|लाख|सौ|अकेले|प्रतिशत) ")


def new_ledger() -> dict:
    return {"topics": [], "asked": [], "claims": [], "called_back": False}


def plan_topics(ledger: dict, plan: dict) -> None:
    if not ledger["topics"]:
        ledger["topics"] = [{"name": t, "round": rnd, "status": "planned"} for rnd, topics in (plan.get("topics") or {}).items() for t in topics]


def topics(ledger: dict, rnd: str, *status: str) -> list[str]:
    return [t["name"] for t in ledger["topics"] if t["round"] == rnd and t["status"] in status]


def _shares(topic: str, text: str) -> int:
    return len(_about(topic)[1] & _about(text)[1])


def touch(ledger: dict, rnd: str, text: str) -> None:
    """Mark the planned topic this text is about as open, and the one before it as done."""
    here = [t for t in ledger["topics"] if t["round"] == rnd]
    best = max(here, key=lambda t: _shares(t["name"], text), default=None)
    if best is None or not _shares(best["name"], text) or best["status"] == "done":
        return
    close(ledger, rnd)
    best["status"] = "open"


def close(ledger: dict, rnd: str = "") -> None:
    for t in ledger["topics"]:
        if t["status"] == "open" and (not rnd or t["round"] == rnd):
            t["status"] = "done"


def record_said(ledger: dict, rnd: str, text: str) -> None:
    """File what we asked, once they have heard it."""
    for s in split(text):
        if asks_something(s) and _about(s)[1] and not any(same_question(s, q) for q in ledger["asked"]):
            ledger["asked"] = [*ledger["asked"], s[:200]][-MAX_ASKED:]
            touch(ledger, rnd, s)


def record_claims(ledger: dict, rnd: str, text: str) -> None:
    """Keep the two or three things they said about their own work that a panel would come back to."""
    for s in split(text):
        said = norm(s)
        if not (6 <= len(said.split()) <= 45 and _THEIRS.search(said)):
            continue
        weight = 2 * bool(_AMOUNT.search(s) or _AMOUNT.search(said)) + bool(_DID.search(said))
        if weight and not any(c["text"] == s[:200] for c in ledger["claims"]):
            ledger["claims"].append({"text": s[:200].replace("[", "(").replace("]", ")"), "round": rnd, "weight": weight})
    ledger["claims"] = sorted(ledger["claims"], key=lambda c: -c["weight"])[:MAX_CLAIMS]


def claim_to_revisit(ledger: dict, rnd: str, asked_here: int) -> str:
    """Once in an interview, a few questions after they said it: the claim to ask about now."""
    if ledger["called_back"] or asked_here < 2 or rnd not in ("technical", "behavioral", "project"):
        return ""
    return next((c["text"] for c in ledger["claims"] if c["round"] != rnd), "")


# ── how hard to push ──────────────────────────────────────────────

STRONG, WEAK = 65, 40       # judge.composite of one answer. All threes is 50
LEVEL_NOTES = {
    2: "They are doing very well. Ask at the level above their experience: scale, failure, what they would do differently and why.",
    1: "They are handling this well. Go a level deeper: trade-offs, edge cases, what breaks.",
    -1: "They are finding this hard. Ask something more basic and concrete, one idea at a time.",
    -2: "They are struggling. Ask only fundamentals, tied to something they have actually built or used.",
}


def level(results: list[float | None]) -> int:
    """-2 to 2 from their answers in order (None: not marked yet, so skipped). Two strong ones
    in a row step up, two weak ones step down, and the count starts again after each step."""
    now = run = 0
    for r in results:
        if r is None:
            continue
        way = 1 if r >= STRONG else -1 if r < WEAK else 0
        run = run + way if run * way > 0 else way
        if abs(run) == 2:
            now, run = max(-2, min(2, now + way)), 0
    return now


# ── silence ───────────────────────────────────────────────────────

_HARD = re.compile(r" (?:design|scale|trade|optimi[sz]e|suppose|imagine|estimate|what if|how would you|what would you|agar|maan lijiye|kaise karenge|kaise karoge|अगर|मान लीजिए|कैसे करेंगे) ")


def patience(rnd: str, question: str, lvl: int = 0) -> int:
    """Seconds of silence to sit through before speaking up. A hard question earns longer."""
    if rnd == "dsa":
        return 60
    said = norm(question)
    hard = lvl > 0 or len(said.split()) >= 30 or _HARD.search(said)
    return 36 if hard and rnd not in ("intro", "wrapup") else 22
