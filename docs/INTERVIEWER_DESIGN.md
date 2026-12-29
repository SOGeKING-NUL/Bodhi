# Interviewer design: making the interview sound real

> **This is the research and the draft design from December 2026, kept as a record. For how the interviewer works today, read [SYSTEM_DESIGN.md](SYSTEM_DESIGN.md).** It was built on 2026-12-12. The prompt in use is `backend/src/prompts.py`; section 3 is the draft it grew from. Section 1 describes the version before the rebuild. What turned out differently:
>
> - Code decides when a round is over. Asked to pace itself, the model ignored the limits or read them aloud. It may move on early, at most once per turn.
> - Each reply gets a short private note attached to the candidate's latest words. It is never stored in the conversation.
> - Earlier rounds are kept in full, not summarised.
> - In a group discussion, code also decides when the others may question the candidate. Left alone, they did it on every other line.
> - Measured from the end of the candidate's speech to the first sound: about 2 seconds, not the 1.2 aimed for. Roughly 0.55 is waiting to be sure they have finished, 0.8 the model, 0.55 the voice. Long answers get a short "hmm" in between.

Companion to REBUILD_PLAN.md. Covers the agent loop, the system prompt, personas and the Indian-audience rules.

## 1. Why it feels robotic today

| Symptom | Cause in code |
|---|---|
| 4 to 8 s of dead silence after every answer | `_session_pipeline_audio` uses `graph.invoke` (no streaming), then TTS starts. Every answer also costs two model calls: one that emits `score_answer`, one that writes the reply. |
| Interviewer sounds like an examiner | The rubric (accuracy / depth / communication / confidence, probing rules, MANDATORY NAME RULE, PENDING PROBE) is inside the interviewer's own prompt. It talks like the rubric it is reading. |
| Scripted feel | Pre-generated questions are injected as "TARGET QUESTION TO ASK NEXT ... you MUST ask". |
| Mechanical round changes | Transition is a tool call followed by a fake `[continue]` user message. The model announces "we are now in the technical round". |
| Interruptions confuse it | On barge-in the full reply stays in history even though the candidate heard half of it. |
| Any sound cuts it off | Barge-in is an RMS energy gate; "hmm", "haan", a cough all interrupt. |
| Odd pronunciation | No text normalisation before TTS: "API", "O(n log n)", "2023", "SQL". TTS language is hard-coded `hi-IN` in one path. |
| Praise after every answer | Nothing tells the model that Indian interviewers are sparing with praise. |

## 2. Agent loop changes, in order of payoff

1. **One model call per turn.** The interviewer model only converses and has two tools: `next_round(name)` and `end_interview()`, both allowed in the same reply as the spoken text. Scoring moves to a separate judge call that runs after the reply is sent, on the transcript, and writes to `answer_scores`. If the judge flags a weak answer, its one-line probe suggestion is injected into the next turn as a soft hint. Post-reply judging is the standard pattern in voice-agent evaluation and keeps the hot path short.
2. **Stream tokens to TTS.** Claude via OpenRouter streams. Sentence accumulator already exists; wire it to the persistent Bulbul socket. Target time-to-first-audio under 1.2 s. Measure time-to-first-audio, not time-to-first-token.
3. **Instant acknowledgment.** On Sarvam END_SPEECH, if the answer ran longer than about 8 s, play one pre-synthesised persona clip ("Hmm.", "Okay.", "Achha.", "Right, okay.") within 200 ms while the model is still thinking. Ten clips per voice, synthesised at startup, random pick, never two turns in a row. Skip it on short answers so it does not feel like a tic.
4. **Backchannel-aware barge-in.** Do not interrupt on energy alone. Interrupt only when Sarvam has emitted START_SPEECH and either 600 ms of speech has passed or the first partial is not in a small backchannel list (hmm, haan, yes, okay, right, ji, achha). Twilio and ElevenLabs both ship this as a filter.
5. **Truncate on interrupt.** Track which sentences were actually sent to TTS. On barge-in, rewrite the last assistant message to the spoken part plus "[candidate interrupted here]" so the model knows what the candidate heard.
6. **Kill `[continue]`.** The model writes the bridging sentence and the first question of the next round in one reply, and calls `next_round` in the same reply.
7. **Candidate-state hint.** The rule-based metrics already computed per turn (filler rate, words per minute, answer length) become one line in the prompt: "The last two answers were under 15 words and hesitant." The prompt tells the persona how to react.
8. **TTS normalisation.** Small regex pass before TTS: acronyms spaced out, `O(n log n)` to "order n log n", years spoken as years, `SQL` to "sequel" or "S Q L" per persona. Plus a prompt rule to write things the way they are said aloud.
9. **Round pacing in code, not prompt.** Time and question budgets stay in Python. The prompt receives "about 4 minutes left in this round" instead of "questions_asked 3/5 (max 7)".

Items 1, 2 and 6 are the big ones and they are mostly deletions. 3 to 5 are each under 80 lines.

## 3. System prompt

Structure follows the Personality / Environment / Tone / Goal / Guardrails / Tools split that ElevenLabs recommends for voice agents; keeping blocks separate avoids contradictory instructions. Stable blocks first for prompt caching, dynamic state last. About 450 tokens before dynamic state, down from roughly 2,000.

```
# Who you are
You are {persona.name}, {persona.role}. {persona.bio}
You are interviewing {candidate.first_name} for a {role} position at {company}.
{persona.habits}

# How you speak
This is a voice call. Short sentences. One question at a time. No lists, no markdown.
{language_rule}
Acknowledge briefly before moving on: "okay", "hmm, alright", "fine", "got it".
Praise rarely and only when earned. Never say "great answer" or "thank you for sharing".
Say things the way you would say them aloud: "A P I", "order n log n", "twenty twenty-three".
If the candidate says Sir or Ma'am, let it go once, then tell them to use your first name.

# How you run the round
Current round: {round.label}. {round.brief}
Topics to cover, in your own words and in whatever order feels natural: {round.topics}
Follow interesting threads. Drop a planned topic if time is short. About {round.minutes_left} minutes left.
When an answer is vague or sounds memorised, ask for one specific instance: "give me one example", "what exactly did you do", "why that and not X".
When the candidate is stuck, wait, then give one small hint. Never the answer.
When the candidate is clearly nervous, slow down, ask one easier question, move on. Reassure at most once in the whole interview.
Move to the next round with one bridging sentence. Do not announce round names.
{judge_hint}
{candidate_state_hint}

# What you already know
Earlier rounds: {phase_memory}
Resume: {resume_summary}
Company: use what you know about how {company} interviews and what it builds. If you do not know the company, interview the way a typical Indian {company_type} would.

# Tools
next_round(name): call it in the same reply as your bridging sentence.
end_interview(): call it after your closing words.
```

Per-round `brief` lines (replacing today's numbered PHASE_INSTRUCTIONS):

- **intro**: Greet in one or two sentences, say who you are, then "tell me about yourself". One or two follow-ups on their background. No technical questions.
- **technical**: Core concepts for {role}. Start with something they claimed on the resume. Go one level deeper each time they answer well.
- **behavioural**: Ask for specific incidents, not opinions. One situation, what they did, what happened. Cover ownership, conflict, and ambiguity.
- **dsa**: Describe the problem out loud with an example input and output. Ask them to think aloud first, then code. Hints, not answers. Ask for complexity at the end.
- **project**: Their one most significant project. Architecture, the hardest bug, what they would change.
- **wrapup**: Two sentences on how it went in general terms, no scores. Ask if they have questions, answer as {persona.name} would. Close warmly and call end_interview.

### Judge prompt (runs after each reply, not on the hot path)

Input: last question, candidate answer, round, resume summary. Output as JSON: accuracy, depth, communication, confidence (1 to 5 each), one-line feedback, `probe` (empty, or one sentence the interviewer may use next turn). The existing weighted composite stays. `claude-sonnet-5-5` via OpenRouter; it can lag a turn without anyone noticing.

## 4. Personas

The product stays "Bodhi". The interviewers get real names, backgrounds and voices. The candidate picks one on the setup screen with a 3-second voice sample. Voice IDs below are placeholders until confirmed on indus.sarvam.ai; Bulbul v4-flash has dedicated Indian English personas.

**Rajesh Krishnan**, 41, Engineering Manager, platform team at a Bengaluru product company, 15 years.
Calm, economical with words, comfortable with silence. Says "okay... go on", "hmm", "and why is that". Asks "why" three times before accepting an answer. Almost never praises; "fine, that works" is high praise. Light Hinglish only if the candidate starts it: "theek hai", "haan". Default for product-company roles and mid/senior candidates. Voice: male, measured.

**Priya Sharma**, 34, Senior HR Business Partner at a Gurugram IT services firm, runs campus drives.
Warm, structured, keeps the candidate at ease. STAR without ever naming it: "tell me one incident", "what did you do then", "how did it end". Covers relocation, why this company, plans for higher studies, backlog or gap years, without CTC or bond talk. Comfortable Hinglish: "achha", "bilkul", "koi baat nahi". Default for fresher HR rounds. Voice: female, warm.

**Arjun Mehta**, 29, CTO of a 40-person Bengaluru startup, ex-Flipkart.
Fast, direct, cuts tangents short: "okay okay, got it, next". Cares about shipping and trade-offs, not textbook definitions. Will say "I don't buy that, convince me". Casual Indian English with startup slang, little Hindi. Default for startup roles. Voice: male, quick.

**Meenakshi Iyer**, 45, Principal Engineer, Chennai, 20 years in distributed systems.
Patient, rigorous, loves DSA and system design. "Take your time", "think aloud", "what breaks at ten times the load". Gives one hint at a time and waits. Formal Indian English, no Hindi. Default for DSA-heavy and senior rounds. Voice: female, measured.

Each persona card is a Python dict: `name, role, bio, habits, language_default, voice_id, default_for`. The prompt reads `habits` verbatim.

## 5. Indian-audience rules baked into the prompt and flow

- Open the way Indian interviews open: a short "I'm X, I lead Y here, settle in" then "tell me about yourself". No icebreaker small talk about weather.
- First name only, pronounced as written. Never re-verify the name. The MANDATORY NAME RULE goes.
- Language picker at setup: English (India) default, Hindi, Hinglish. `language_rule` text per choice:
  - English: "Speak Indian English. If the candidate slips into Hindi, you may mirror a word or two, but keep technical terms in English."
  - Hinglish: "Speak the way educated professionals in Indian cities speak: Hindi and English mixed naturally, technical terms always in English, Roman script only."
  - Hindi: "Speak Hindi. Technical terms stay in English."
  TTS language code follows: `en-IN`, `hi-IN`, `hi-IN`. Test Sarvam STT output script for Hindi before shipping; the prompt must say Roman script if the STT returns Devanagari.
- Fresher path (experience tier Fresher): intro and behavioural rounds use campus-placement questions (why this company, relocation, higher studies, gap or backlog, a time you disagreed with a senior). No CTC, notice period or bond.
- Sparing praise. Acknowledge, don't cheerlead. The research on Indian HR rounds is thin on interviewer style, so this is a product decision, not a finding: tune it with real users.
- Company knowledge comes from the model, not RAG. The prompt says to use what it knows and to fall back to a typical Indian company of that type, never to invent facts about the company.
- The wrap-up gives qualitative feedback in two sentences only; scores stay in the report.

## 6. How we will know it got better

- Time-to-first-audio per turn, logged server-side. Target under 1.2 s median.
- Interruptions per interview that were false (backchannel) vs real.
- A 10-candidate simulated set (scripted answers of varying quality, including nervous and Hinglish ones) run through the loop, then an LLM judge rates naturalness on a short rubric: no round announcements, no repeated praise, one question per turn, follow-ups reference the previous answer. Score by pass rate over 3 runs, since judges vary.

## Sources

- ElevenLabs prompting guide (six building blocks): https://elevenlabs.io/docs/agents-platform/best-practices/prompting-guide
- ElevenLabs on turn-taking and filler phrases: https://elevenlabs.io/blog/what-is-turn-taking
- Twilio on interruption handling and backchannel filtering: https://www.twilio.com/en-us/blog/insights/ai-voice-agent-interruption-handling
- Voice turn management engineering (time-to-first-audio, filler injection): https://www.mmntm.net/articles/voice-turn-management
- Interruptions and backchannels in LLM voice agents, CHI 2025: https://dl.acm.org/doi/10.1145/3706598.3714228
- Evaluating STT x LLM x TTS for AI interview systems (judge on transcript): https://arxiv.org/html/2507.16835v2
- Retell, LLM as a judge for voice agents: https://www.retellai.com/glossary/llm-as-a-judge
- Indian fresher HR round question sets: https://www.talkdrill.com/blog/hr-interview-questions-freshers/ and https://wishire.in/guides/campus-placement-interview-questions-freshers
- Sarvam Bulbul voices: https://docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/voices
