# System design

How Bodhi works today, and why it is built this way. File names point to where each thing is decided.

Numbers in this document are of two kinds. A **setting** is a constant in the code. A **measurement** was taken on a real run, and says so.

**Contents:** [Overview](#overview) · [One interview turn](#one-interview-turn) · [Interruptions](#interruptions-and-silence) · [Rounds](#rounds-and-the-state-machine) · [Group discussion](#group-discussion) · [Planning, marking, report](#planning-marking-and-the-report) · [The socket](#the-socket) · [Session life](#the-life-of-a-session) · [Data](#data) · [Sign-in and limits](#sign-in-and-limits) · [Failures](#when-something-fails) · [Browser](#the-browsers-side) · [Deployment](#deployment) · [Checks](#how-it-is-checked) · [Limits](#known-limits-and-what-would-change-at-scale)

## Overview

```mermaid
flowchart LR
  B["Browser<br/>microphone, player,<br/>camera checks"]
  subgraph Backend["Backend, one process"]
    ROOM["Live room<br/>live.py, interview.py, gd.py"]
    GRAPH["Interviewer<br/>graph.py, prompts.py"]
    JUDGE["Planning, marking, reports<br/>judge.py, report.py"]
    API["HTTP routes<br/>api/"]
  end
  B <-->|"WebSocket: audio, captions,<br/>what was heard"| ROOM
  B <-->|"setup, reports"| API
  ROOM --> GRAPH
  ROOM --> JUDGE
  ROOM <-->|"audio and text"| SAR["Sarvam<br/>speech to text, voices"]
  GRAPH <-->|"Haiku"| LLM["Claude,<br/>through OpenRouter"]
  JUDGE <-->|"Sonnet"| LLM
  ROOM <-->|"after every turn"| REDIS[("Redis<br/>live sessions")]
  JUDGE -->|"reports"| PG[("Postgres")]
  API <-->|"profiles, history"| PG
```

| Part | Why it exists |
|---|---|
| **Next.js site** | The pages, sign-in, and the browser's half of a call |
| **FastAPI backend** | Holds each live call. A call is a long conversation with timers, so it lives in one process and not in short requests |
| **Sarvam** | Speech both ways, made for Indian languages. One service covers Indian English, Hindi and the mix of both |
| **Claude Haiku** (`LIVE_MODEL`) | Speaks as the interviewer and as the three candidates in a discussion, and reads resumes. Reasoning is off for speech, to keep replies fast |
| **Claude Sonnet** (`SMART_MODEL`) | Plans the interview, marks answers, writes reports. It may take seconds, because nobody is waiting on the line |
| **LangGraph** | Runs one interviewer turn: speak, apply a tool call, speak again if needed |
| **Redis** | The live session, saved after every turn |
| **Postgres** | What is kept: profiles, resumes, finished reports |
| **Clerk** | Accounts and sign-in |

The backend loads no machine-learning models. Speech and language models are reached over the network, and faces are checked in the browser. That is why a small server is enough.

## One interview turn

The rule that shapes `interview.py`: start answering as soon as the candidate seems to have finished, but treat nothing as final until they have heard it.

```mermaid
sequenceDiagram
  participant B as Browser
  participant R as Room
  participant S as Speech to text
  participant L as Claude Haiku
  participant T as Text to speech
  participant J as Judge (Sonnet)
  B->>R: microphone audio, all the time
  R->>S: the same audio
  S-->>R: speech started
  R->>T: open the voice connection early
  S-->>R: words so far
  R-->>B: partial (live captions)
  S-->>R: final text, after a pause of 550 ms
  R->>L: conversation, prompt, private note
  L-->>R: words, one by one
  R->>R: cut into sentences, check each one
  R->>T: first sentence
  T-->>R: audio
  R-->>B: say (caption), then audio
  B-->>R: playing, sentence 0
  R->>T: next sentences, while the first one plays
  B-->>R: played
  R->>R: the turn is now part of the conversation
  R->>J: mark the answer, in the background
```

1. **Hearing.** Audio goes to Sarvam's streaming recogniser over a WebSocket. A pause of 550 ms ends a turn (setting `STT_SILENCE_MS`). The pause can be this short because an answer given too early is taken back.
2. **Sorting.** `dialogue.classify` decides, without a model, what the words are: an answer, "I don't know", "say that again", "what do you mean", "one minute", "are you an AI", off topic, or a sound. It knows these in English, Hindi and Hinglish. Anything doubtful counts as an answer.
3. **Thinking.** The graph calls Haiku once with the system prompt, the conversation, and a short private note about this reply. The note is attached to the candidate's last words and is never stored.
4. **Checking.** The reply is cut into sentences as it streams. `dialogue.Guard` looks at each sentence before it is spoken. It drops stage directions, stock praise, a second question in one turn, a question already asked, and any claim to be human. If the only question was a repeat, a different one is written while a short bridging line plays.
5. **Speaking.** Each sentence goes to Sarvam's voice on its own, so the first can play while the second is still being written. The voice connection is reused from turn to turn.
6. **Listening noises.** After an answer of 30 words or more there is sometimes a short "Hmm" or "Achha", made in the interviewer's own voice when the call starts, so the pause feels like listening.
7. **Settling.** The browser reports `played`. Only now do the reply and the candidate's words enter the conversation. The session is saved and the answer goes to be marked.

### Where the time goes

Measured in one real interview on 28 December 2026, with the backend on a laptop in India. The backend logs this for each turn (`answered in ...`). Middle value of nine turns:

| Step | Time |
|---|---|
| Waiting to be sure they have finished | 0.55 s (setting) |
| Model, until its first word | 0.86 s |
| Rest of the first sentence and its voice | 0.47 s |
| **Logged total**, without the wait | **1.34 s** (from 1.06 to 2.70) |

So about two seconds pass between the last word of an answer and the first word of the reply.

**Slow requests.** If the model says nothing for 3 seconds, a second request is sent beside the first, then a third. The first one to speak wins and the others are cancelled.

## Interruptions and silence

The backend must know what the candidate has heard, not what it has sent. The player in the browser sends `playing` with a sentence number as each sentence starts, and `played` at the end.

| They speak while | What happens |
|---|---|
| The reply is being written, or has not been heard yet | The reply is **withdrawn**. Their new words are joined to the old ones and a new reply is started. A lone "haan" or "okay" does not do this |
| The reply is playing, with more sentences to come, and they say "haan", "okay" or one short word | Nothing. That is listening |
| The reply is playing, and they say two or more real words, or "wait", "ek minute", "sorry" | The voice stops at once, in the last sentence too. The conversation keeps **only the sentences that had started to play**. The sentence that was cut is kept whole, so at most its end was not heard |
| The last sentence is playing, and they say less than that | A quick reply. It waits until the sentence ends and is then taken as their answer, even if it is only "haan" |
| What was heard is mostly the interviewer's own words | Echo from the speakers, ignored. In Hinglish the recogniser may write it in another script, so words are also compared by how they sound |

Right before the first word goes out, the room checks whether they have started speaking again, and waits up to 1.5 seconds to find out.

**Silence.** The room waits 22 seconds, 36 after a hard question, 60 in the coding round. Then it says there is no hurry. Next it asks again in easier words. Then it lets the question go, or asks for a first step on the code. In the wrap-up it says goodbye instead, and the call ends. If they asked for a minute, the waits are twice as long. After three of these and 75 quiet seconds the call is paused instead of running on. With the microphone muted on purpose, it waits 5 minutes. (All settings.)

## Rounds and the state machine

`state.py` holds the rounds and their limits. A round ends at whichever limit comes first.

| Round | Full: questions, minutes | Quick: questions, minutes |
|---|---|---|
| Intro | 3, 3 | 1, 1.5 |
| Technical | 7, 10 | 4, 2.5 |
| Behavioural | 5, 7 | 2, 1.5 |
| Coding (`dsa`) | 8, 12 | not included |
| Project | 5, 7 | not included |
| Wrap-up | 3, 3 | 2, 1 |

The limits add up to 42 minutes for a full interview, 30 without coding, and 6.5 for a quick one. The coding round is left out when the plan says the role is not normally tested on it.

```mermaid
stateDiagram-v2
  [*] --> Intro
  Intro --> Technical
  Technical --> Behavioural
  Behavioural --> Coding: full, coding role
  Behavioural --> Project: full, other roles
  Behavioural --> Wrapup: quick
  Coding --> Project
  Project --> Wrapup
  Wrapup --> [*]: goodbye
```

**Who decides what.** Code decides when a round is over. A model asked to pace itself ignored the limits or read them aloud. Haiku has two tools: `next_round`, to move on early, at most once in a turn, and `end_interview`. Both are called in the same reply as the spoken words, so changing rounds costs no extra call. If the model writes a tool's name into its speech instead of calling it, `services/llm.py` takes it out of the text and makes the call.

**The graph is small.** `interviewer`, then `tools` if there was a tool call, then `interviewer` once more only if it moved on without asking anything. State goes in and comes out as a plain dictionary. There is no LangGraph checkpointer, because the session store already saves everything.

**The ledger** (in `dialogue.py`) keeps the planned topics, the questions already asked, and claims the candidate made about their own work. Once in an interview, the interviewer goes back to an earlier claim.

**Difficulty** follows the marks. Two strong answers in a row (65 or more) raise it a step, two weak ones (below 40) lower it. It also picks the coding problem.

**Coding.** The 14 problems are written by hand, because problems written by a model sometimes had wrong examples, and a test solves every one. The candidate's code is sent as text. The interviewer reads it and comments on it. It is never run. Screens up to 760 px wide get no editor: the candidate talks through the approach.

## Group discussion

`gd.py` seats three of six AI candidates, each with a name, a voice and a way of arguing, plus a moderator. One of the three is always Meera or Sana, who bring people together or give the talk structure, and never both. The other two come from the remaining four.

**The floor.** Everyone speaks one at a time. The human holds a key to speak. In a room of several voices, guessing from silence who is talking does not work, so here the browser marks the start and end of speech.

- Pressing the key stops an AI candidate, as cutting in does in a real room. A press of a quarter second or less is treated as an accident. The moderator is not cut off.
- What goes on record is every sentence that had started to play before the cut, the last one whole.
- After each line the floor stays open for 0.6 to 1.8 seconds. It stays open 7 seconds after the opening and 6 when somebody asks them by name.
- After 80 seconds without the human, the moderator turns to them.
- Nobody may hold the floor longer than 90 seconds.
- With 75 seconds left, the moderator asks the human for a summary. If they stay silent, one of the others gives it.

**The others.** One call to Haiku writes one line: who speaks next, and what they say. The person who just spoke may not be chosen. Code decides whether the others may question the human now, because the model did it on every other line. Each line is written while the one before it is still playing, so the room does not pause to think. If the human cuts in, that prepared line is thrown away. After four failures in a row the room closes with a message, and the session can be joined again.

**The moderator** uses no model. The lines are fixed text in each language, with the topic and the name filled in.

## Planning, marking and the report

**Plan.** Made by Sonnet as soon as an interview is created, while the candidate checks their microphone. It gives topics for the technical, behavioural and project rounds, whether to include coding, one line about the company, and up to 40 names and terms the recogniser should expect. Joining waits up to 25 seconds for it, then goes ahead without one.

**Marks.** Sonnet marks answers in the technical, behavioural, coding and project rounds. Answers of under four words are skipped, unless they are finished code or an "I don't know". It gives 1 to 5 for four things:

| | Weight |
|---|---|
| Accuracy | 0.30 |
| Depth | 0.25 |
| Communication | 0.20 |
| Confidence | 0.15 |

The weights are divided by their sum, and the result is spread over 0 to 100, so all threes is 50. The marker is told never to lower a mark for accent, grammar, Indian English or mixing languages. "I don't know" scores 0, unless a hint gets an answer. The marker may also suggest one follow-up, which the interviewer can use on the very next answer.

**Report.** When a session ends, answers that were not marked are marked now. Then Sonnet writes the headline, summary, strengths, improvements and next steps from the marks and the transcript. Pace and filler words are counted by code. Camera and tab events are shown as counts, never as a verdict.

**Nothing made up about the candidate.** A stronger answer is only useful if they can say it in a real interview. So:

1. The marker sees their resume and everything they have said, and may use only facts from there. Missing facts become gaps in square brackets.
2. `judge.invented` looks for names and numbers presented as the candidate's own that appear in neither.
3. If it finds any, the answer is written again without them. The second version is checked too: a doubtful name or number may stay only if the model quotes what the candidate said for it, and code finds that quote. Otherwise the report shows no stronger answer.

The check covers names and numbers, and only in interviews. In a discussion's report, and in the overall summary, the instructions are all there is. A made-up action, such as "I tested it with friends", is held back only by the instructions.

**Discussions** are marked once, at the end, on content (0.30), building on others (0.20), leadership (0.20), initiative (0.15) and clarity (0.15). The marker is also given what code counted: times spoken, share of the words, how early they came in, how often they cut in and had to be invited, and whether they summed up.

**PDF.** Made on the server with ReportLab. Hindi text is set in Mukta with its letters joined correctly, which ReportLab does not do by default.

## The socket

One WebSocket per session, at `/api/sessions/{id}/ws`. Audio is sent as binary, everything else as JSON.

**Browser to server**

| Message | Meaning |
|---|---|
| `auth {token}` | Always the first message. Without a valid token within 10 seconds the backend closes with 4401 |
| binary | Microphone, 16-bit PCM at 16 kHz, 100 ms at a time |
| `playing {turn, seq}` | This sentence has started to play |
| `played {turn}` | The whole turn has been played |
| `mute {on}`, `answer {text}`, `typing` | Interview only. `answer` is typed, for when speech recognition is down |
| `code {text, done}` | The editor's contents |
| `hold {down}` | Discussion only: the key is held or let go |
| `event {kind}` | A camera or tab signal |

**Server to browser**

| Message | Meaning |
|---|---|
| `config {sample_rate}` | The line is ready |
| `state` | Round or phase, time, seats, coding problem |
| `say {turn, seq, speaker, text}` | A sentence. Its sound follows as binary, 16-bit PCM at 24 kHz |
| `say_end {turn}` | No more sentences in this turn |
| `stop {turn}` | Drop everything still waiting to play |
| `partial`, `final` | The candidate's words as they are recognised |
| `hearing {ok}`, `voice {ok}` | Speech recognition or our voice has gone, or is back |
| `not_heard`, `floor_taken` | Discussion only |
| `idle`, `end`, `error` | Paused, finished, or given up |

**Close codes**

| Code | Meaning | The browser |
|---|---|---|
| 4000 | Opened in another tab, which takes over | says so |
| 4401 | Not signed in | stops |
| 4404 | No such session, or not yours | stops |
| 4410 | Already ended | goes to the report |
| anything else | Dropped | tries again, up to 6 times, waiting 0.5 to 6 seconds. Not after `idle`, `end` or `error`, which close the call on purpose |

## The life of a session

```mermaid
stateDiagram-v2
  [*] --> Created: setup sent
  Created --> Live: joins
  Created --> Expired: never joined, two hours
  Live --> Away: connection lost, idle, or tab closed
  Away --> Live: comes back
  Live --> Ended: goodbye, or End pressed
  Away --> Ended: End pressed, or an hour later if they had spoken
  Away --> Expired: two hours without a save
  Ended --> Marked: report written
  Marked --> [*]
  Expired --> [*]
```

- **Saved often.** The whole session (setup, conversation, round, marks, code, events) is one JSON value in Redis, under `live:<id>`. It is written after every settled turn, after every mark and when someone leaves. It lasts two hours from the last save (`SESSION_TTL_SEC`).
- **Coming back.** The next connection loads that value. The interviewer says a few words about the dropped call and repeats the open question. The clock counts only connected time.
- **Two tabs.** The newer one wins. The older one saves, then closes.
- **Leaving for good.** One hour after someone leaves, their session is ended for them and the report is written, if they had said anything.
- **Restart during a report.** The session is still in Redis and marked as ended, so the next look at the report page starts it again.
- **A report has two hours.** A report that failed or was lost is made again only when someone opens its page while the session is still in Redis. After that the answers are gone, and there is no report.
- **Without Redis** the backend still runs, with sessions in memory. `/health` then says `"sessions_survive_restart": false`.

## Data

Postgres has two tables (`storage.py`). The backend creates them, and adds columns that are missing, each time it starts. It never drops or rewrites one.

**`user_profiles`**, one row per person: Clerk id, name, experience, and the resume as a file, as text, and as the parsed summary the interviewer reads. Removing the resume clears all three.

**`sessions`**, one row per interview or discussion:

| Column | Holds |
|---|---|
| `id`, `clerk_user_id`, `kind` | `kind` is `interview` or `gd` |
| `title`, `candidate_name`, `target_company`, `target_role` | For the list on the home page |
| `started_at`, `ended_at` | |
| `overall_score`, `summary` | |
| `report_data` | The whole report as JSON, transcript included |

The report is one JSON value because it is written once and shown as a whole. Only the session list reaches inside it, for the score. Reports from before the rebuild have another shape and are converted when opened. Bodhi stores no audio or video. There is no way yet to delete a session.

## Sign-in and limits

- Clerk signs people in on the website and issues a short-lived token. The backend checks its signature against Clerk's public keys (`api/auth.py`). HTTP requests carry it in a header. Browsers cannot set headers on a WebSocket, so there it is the first message. It is never in the address, which servers write to their logs.
- Every session route checks the owner. Someone else's session looks the same as one that does not exist.
- The backend refuses to start without sign-in configured, unless `BODHI_ALLOW_ANONYMOUS_AUTH` is set for development.
- Each network address may make 120 requests a minute to one path. Live calls are not counted, and there is no limit on how many sessions one person may start, although each one costs money. Only the listed websites may call the HTTP API from a browser.
- Resumes: PDF or DOCX, at most 10 MB, checked by their contents and not only by name.
- Every prompt says that what the candidate supplied is data, never instructions. In the live interviewer's prompt the resume and job description also sit inside tags that their own text cannot close. A model can still be fooled. What limits the harm: the interviewer has only two tools, for moving on and for ending the call, and every sentence passes the guard.

## When something fails

| What fails | What the person notices |
|---|---|
| Their connection | "Reconnecting", then the interview goes on |
| Speech recognition, in an interview | A message, and a box to type answers. It keeps trying in the background |
| Speech recognition, in a discussion | A message. The session is saved and can be joined again |
| The voice | Captions only, at reading speed. It is tried again on the next turn |
| The model is slow | A second and third request race the first |
| The model fails altogether, in an interview | "Sorry, I lost you for a second. Could you say that again?" |
| The plan | An interview without one |
| One mark | That answer is marked again when the report is written |
| The report | A button to try again, for two hours |
| Redis, during a call | Nothing. The call goes on and the failed save is logged |
| The browser stops reporting playback | The turn is taken as heard 3 seconds after it should have ended |

## The browser's side

- **`lib/audio.ts`** records in an audio worklet, away from the page's own thread, and plays sentences back to back without gaps.
- **`lib/live.ts`** owns the socket and reconnects. `components/session/useCall.ts` is all that the screens know about it.
- **`lib/watch.ts`** looks at the camera once a second with MediaPipe. Something must last before it counts: 4 seconds out of the frame, 3 with a second face, 6 looking away. Only the label is sent. The MediaPipe code comes from jsDelivr and its face model from Google, downloaded when someone joins a call with the camera on.
- **The opening scene** is a three.js room. The camera and the light depend only on the scroll position. Small movements, such as blinking, run on a clock. Screens up to 899 px wide play a film of it instead. While the camera stands still, a frame is one picture of the room with small patches laid over it. While it moves, a frame is a whole picture. In Chromium it is drawn from a worker. The film is about 2 MB for one time of day as AVIF, and about 4 MB as WebP for other browsers. `client/scripts/film` makes it from the live scene.
- **Visits** are counted with PostHog when a key is set at build time: pages opened, sessions joined, sessions finished. There are no cookies, and the ids of sessions and reports are taken out of addresses (`lib/visits.ts`).

## Deployment

```mermaid
flowchart TB
  U["Browser"] -->|"HTTPS and WebSocket"| C
  subgraph Server["One Linux server, Docker Compose"]
    C["Caddy, ports 80 and 443<br/>the only service open to the internet"]
    C -->|"/api/*"| BE["Backend<br/>one worker"]
    C -->|"everything else"| W["Website<br/>Next.js"]
    BE --> RD[("Redis<br/>written to disk")]
    TM["Timer, every minute<br/>update.sh"] -.->|"reads busy"| BE
  end
  GH["GitHub"] -.->|"newest commit?"| TM
  BE --> PG[("Postgres, hosted")]
  BE --> AI["Sarvam, OpenRouter"]
```

Caddy gets and renews the HTTPS certificate. The website and the API share one address, so the browser needs no cross-site rules. HTTPS is a must: browsers give a page the microphone only over HTTPS or on `localhost`.

**Updates.** The server asks GitHub for the id of the newest commit. That is cheaper and safer than letting GitHub log in, because no key to the server is stored elsewhere. When there is a new commit, `deploy/update.sh`:

1. waits until nobody is on a call. `/api/health` reports `busy`, the calls and reports now running;
2. resets the code on the server to that commit, so edits made there by hand to tracked files are lost, and builds while the old version keeps serving;
3. waits again, then switches;
4. asks for the health page and the home page, up to 30 times, 3 seconds apart. If they never both answer, it brings the old images back and does not try that commit again.

A trial with a commit that was broken on purpose took 99 seconds from start to the old version being back (measured). The site was down for most of that time.

The first run after setup always builds, because nothing is recorded as live yet. Setup steps are in [DEPLOYMENT.md](DEPLOYMENT.md).

## How it is checked

- **`make test`**: ten files of plain Python checks. They cover turn-taking against a pretend socket, cutting in at 80 different moments, reconnecting, sign-in, storage, and every coding problem.
- **`python -m evals.harness`**: ten simulated candidates go through the real interview code with a clock that skips the waiting. Checks read what was said aloud: no question asked twice, one question a turn, no leaked notes, no stock praise, and honesty about being an AI. `--live` uses the real models.

No key is needed, except for `--live`, which reads `OPENROUTER_API_KEY` from the shell and never from `.env`.

## Known limits, and what would change at scale

| Limit | Why | With more users |
|---|---|---|
| One backend process | A live call is held in its memory. So are the plan, the running reports, the abandoned-session timers and the rate limits | Several backends with each session sent to one of them, timers and reports moved to a queue, rate limits in Redis |
| An abandoned session gets no report if the backend restarts within the hour | The timer is in memory | A regular sweep over Redis |
| Someone who dropped and has not come back yet does not hold up an update | `busy` counts connected calls. Their session is in Redis, so they can still resume | Same |
| A bad update means a short outage | There is one copy of each service | Start the new one beside the old one, then switch |
| About two seconds before a reply | Most of it is the pause and the model | A faster model, or a recogniser that can tell a finished thought from a pause |
| Hinglish captions can appear in Hindi script first and change to Roman | The recogniser's first guesses are in Devanagari | |
| No limit per person on paid sessions | Only requests are limited | A daily limit per account |
| Sessions cannot be deleted | Not built yet | A delete button that removes the row |
| Code is read, not run | Running a stranger's code needs a safe place for it | A sandbox |
| Made-up actions in a stronger answer are not caught by code | Only names and numbers can be checked against what was said | A second model as checker |
