# Bodhi rebuild plan

> **This is the plan from December 2026, kept as a record. For how Bodhi works today, read [SYSTEM_DESIGN.md](SYSTEM_DESIGN.md).** The backend was built from it on 2026-12-12, and the site was redesigned later that month. What turned out differently:
>
> - Speech to text is `saaras:v4`, and speech is `bulbul:v3`.
> - Interviews and discussions share one set of endpoints (`/api/sessions/...`) and one live page (`/session/[id]`). Group discussion lives in `gd.py` and `gd_report.py`, not a package.
> - Coding problems come from a hand-written bank (`problems.py`). Problems written by the model sometimes had wrong examples.
> - The orb is gone. The interviewers are now drawn people in a room. The landing page opens on a 3D scene of that room, for laptops only: phones play a film of it and download no 3D code.
> - There are four interviewers (Priya, Rajesh, Arjun, Meenakshi), and you can hear each one before you choose. Bodhi and Riya, named below, no longer exist.
> - The landing page has several sections. It does not embed the demo video, which shows the old product.
> - Discussions last 5, 8 or 12 minutes, at `/discussion`.
> - The website and the backend run together on one server, not on Vercel and Hugging Face. See [DEPLOYMENT.md](DEPLOYMENT.md).
> - Prompt caching and summarising earlier rounds were not needed for calls of this length.

Decided 2026-12-12. "Today" below means the version before the rebuild.

## Decisions

| Area | Decision |
|---|---|
| Proctoring | Browser-only (MediaPipe in the client). Silent during the session. One-line summary in the report. All server CV and HF models deleted. |
| STT | Sarvam Saaras `saaras:v3-realtime` over `/speech-to-text-realtime/ws`. Deepgram removed. |
| TTS | Sarvam Bulbul (`bulbul:v4-flash`, falls back to `bulbul:v3`, same API). One voice per persona. |
| LLM | Claude models through OpenRouter (already wired in `services/llm.py`). LangGraph and LangChain stay for the 1:1 interview. |
| Library / RAG | Removed. Setup = resume + company/role text + language. Claude's own knowledge supplies company context. |
| Landing | One screen: headline, one line, demo video, two CTAs. No pricing. |
| Mobile | Desktop-first. Phone works: hold-to-talk button, editor hidden, stacked layout. |
| GD format | Placement-style group discussion. Topic, 3 AI peers, AI moderator, user seat. Scored on initiation, content, listening, leadership, language. |
| Audience | Indian. English (India), Hindi, Hinglish selectable at setup. Fresher / campus-placement framing is a first-class path. |

## Assumptions (change these if wrong)

- Hands-free VAD stays for the 1:1 interview (Sarvam realtime emits START_SPEECH / END_SPEECH). GD uses hold-to-talk (spacebar on desktop, button on phone) because multi-speaker rooms make silence detection ambiguous.
- Redis stays and becomes the live-session store. After every turn the full session (messages, scores, phase, question queue) is saved there, and a reconnect or server restart resumes from it. Today only a small snapshot is written and nothing reads it back. Permanent data stays in Neon Postgres.
- Clerk auth and Neon Postgres stay.
- One "Quick 5-minute" toggle stays. Phase demos and the hard-coded GrowthX demo go.
- The "relax" reassurance line triggered by proctoring is removed. It is the opposite of calm.
- Models, all through OpenRouter: Claude Haiku 5.5 for live turns and GD participants (latency, cost), Claude Sonnet 5.5 for curriculum, phase compaction and the final report. Confirm the exact OpenRouter model names before switching; today's default is `anthropic/claude-haiku-4.5`.

## Target user journey

1. **Landing** `/`. Headline, one line, demo video, "Start a mock interview" and "Join a group discussion". Sign in via Clerk.
2. **Home** `/home`. Two cards (Interview, Group discussion) and a short list of past sessions with score and date. Resume slot in the header (upload once, remembered). No dashboard stats, no charts, no library.
3. **Interview setup** `/interview`. One screen, three groups:
   - Resume (uses the saved one, or upload).
   - Target: company (text), role (text), experience (Fresher / 1-3 / 3-6 / 6+ years).
   - Language (English / Hindi / Hinglish) and interviewer (Bodhi / Riya, each with a voice sample button).
   - "Quick 5-minute" toggle. Start.
4. **Pre-flight** (same route, next step). Mic level meter, camera preview, one Allow button. Nothing starts until this passes.
5. **Live** `/interview/[id]`. Calm screen:
   - Thin phase strip at the top: Intro · Technical · Behavioural · DSA · Project · Wrap-up. Timer. End.
   - Centre: orb, live caption of the interviewer, your interim transcript underneath.
   - Code editor hidden; slides in when the interviewer asks for code (technical/DSA phase), with a button to open it manually.
   - Small camera preview in a corner, can be hidden. No metrics, no violation list, no emotion labels.
6. **Report** `/report/[id]`. Score and grade, three strengths, three improvements, per-question feedback (expandable), proctoring one-liner, transcript, PDF.
7. **GD setup** `/gd`. Topic (pick from bank / random / custom), language, duration (8 or 10 min). Participants are fixed at 3 peers + moderator.
8. **GD pre-flight** then **GD room** `/gd/[id]`. Seats in a ring, speaking seat glows, live captions, "Hold space to speak" hint, timer. Moderator opens, runs, calls the summary round, closes.
9. **GD report** `/gd/report/[id]`. Scores on the five GD dimensions, times spoken, average turn length, interruptions, the three best moments, transcript.

## Backend after the diet

### Delete
- `proctoring_backend/` (face, gaze, YOLO, ViT emotion, orchestrator, violation builder, tflite/task files)
- `behavioral_analysis/` (speech RoBERTa x2, MediaPipe pose/facemesh, librosa)
- `embeddings.py`, `rag.py`, `api/documents.py`, `api/companies.py`, `api/roles.py`
- `stt_deepgram.py`, `audio.py` + `main.py` (CLI mic loop), and the RAG/topic methods in `cache.py`
- Legacy REST turn routes in `api/interviews.py`: `/message`, `/audio`, `/start-stream`, `/message-stream`, `/audio-stream`, `/demo/*`
- Requirements: torch, torchvision, transformers, ultralytics, mediapipe, opencv, deepface, tf-keras, librosa, soundfile, huggingface-hub, sentencepiece, langchain-google-genai, langgraph-checkpoint-postgres, psycopg 3 (storage uses psycopg2), pgvector, websockets if the Sarvam SDK covers it
- Docker: `python:3.12-slim`, no apt packages, no model pre-download. Target image under 300 MB, cold start under 10 s.

### Keep and reshape
- `api/app.py`: lifespan loads nothing heavy. Health returns `{status}`.
- `api/interviews.py` → split into `interview/session.py` (state dataclass + turn loop), `interview/ws.py` (socket), `interview/report.py`.
- `services/llm.py` → stays on OpenRouter; remove the leftover Gemini arguments. `graph.py` stays, with one fix: process every tool result in a reply, not only the last one (today a score is lost if the model scores and changes phase together). Order the system prompt stable-first and check that prompt caching works through OpenRouter.
- `services/tts.py` → keep `SarvamTTSStream`, parametrise model and speaker.
- `services/stt.py` → new `SarvamRealtimeSTT` class with the same `connect / send_audio / on_interim / on_utterance_end / reset` surface the WS handler already uses. Endpointing from Sarvam's END_SPEECH event, with the existing client RMS gate kept as a fallback.
- `services/sentiment.py` + `services/behavioral.py`: rule-based, zero cost, stays. Feeds the report only, never the live UI.
- `api/proctoring.py` → a 40-line event sink: accept `client_violation` / `client_behavioral` JSON, append to the session, summarise at end.
- `storage.py`: drop company/role/document/pgvector tables; keep users, sessions, answers, reports, resumes, add `gd_sessions`.
- `prompts.py`: rewritten for the Indian audience (see below).

### New: group discussion engine (`gd/`)
- `gd/personas.py`: 6-8 peer personas with name, one-line style, Bulbul voice. Examples: Aarav (data-first, cites numbers), Meera (diplomatic, builds bridges), Kabir (aggressive, interrupts), Ananya (quiet, lands one sharp point), Rohan (plays devil's advocate), Priya (structures and summarises). Moderator: Bodhi or Riya.
- `gd/director.py`: one Haiku call per AI turn. Input: topic, persona cards, transcript so far, elapsed time, who spoke last, how long the user has been silent. Output (structured): `{speaker, text, intent}` where intent is one of open / add / counter / build_on_user / invite_user / summarise / close. Rules: never two AI turns in a row from the same persona, invite the user if silent for 90 s, moderator calls the summary round at T-90 s, every participant including the user gets a closing line.
- `gd/room.py`: WebSocket. AI turns stream TTS with the chosen voice. Client holds space → `user.speaking_start` cancels the in-flight AI turn and drops its audio, mic PCM streams to Sarvam STT, release → `flush_signal`, final transcript appended as the user's line, director resumes.
- `gd/score.py`: one Sonnet call at the end against the five GD dimensions plus the counted stats.
- `gd/topics.py`: topic bank. Indian current affairs and classic abstract GD topics, tagged by difficulty.

## Frontend after the diet

### Delete
- Landing sections: agent types, features grid, marquee, pricing, CTA, `hero-brain` (three.js), `landing-background`, `smooth-scroll` (lenis). Packages: `three`, `@react-three/fiber`, `@types/three`, `lenis`, `hugeicons-react`.
- `(dashboard)/companies`, `roles`, `resumes` pages, `CompanyDetail`, `/interview/demo/*`.
- `useSentimentAnalysis` hook and the live metrics sidebar in `InterviewSessionView`.
- `recharts` unless the report keeps a chart; CSS bars otherwise.

### Build
- `app/home`, `app/interview` (setup + pre-flight + live as steps), `app/gd` (setup + pre-flight + room), `app/gd/report/[id]`.
- `components/interview/PhaseStrip`, `Preflight`, `LiveCaption`, `CodeDrawer`.
- `components/gd/SeatRing`, `HoldToTalk` (spacebar + button, same component), `GdCaption`.
- `hooks/useHoldToTalk.ts`: keydown/keyup space on desktop, pointerdown/up on phone; emits start/stop; blocks repeat.
- Keep the bodhi-* warm tokens, Instrument Serif accent, the Orb. Multiple small orbs for GD seats.

## Indian-context prompt pass

- Interviewer base prompt: Indian English register, campus-placement and product-company norms, mirror the candidate's language choice, Hinglish allowed when the candidate uses it, never switch to a language the candidate did not pick.
- Phases: HR/intro phase includes the questions Indian freshers actually face (relocation, why this company, strengths/weaknesses, gap year, backlog) without CTC/bond discussion.
- Experience tiers renamed to what candidates use: Fresher, 1-3, 3-6, 6+.
- Company knowledge: Claude knows TCS, Infosys, Flipkart, Zomato, Razorpay, Zerodha and the rest. The prompt asks it to use what it knows about the company's interview style and to say so if the company is unknown, rather than inventing.
- GD rules in the director prompt follow the IIM / campus GD rubric: entry, content, building on others, handling interruptions, summarising. Peers speak 20-40 words a turn so the room feels live.
- TTS language code follows the setup choice: `en-IN`, `hi-IN`. Hinglish uses `hi-IN` with English words left in Latin script.

## Phases and order

1. **Backend diet.** Delete the models and dead routes, swap STT to Sarvam realtime, make Redis hold the full live session with resume, fix the lost-score bug, slim Docker. Ship to HF. Deleting the models is what relieves the VM.
2. **Interview journey.** Home, setup, pre-flight, calm live screen, report tidy-up. Delete Library and dashboard.
3. **Group discussion.** Director, room WS, personas, voices, room UI, GD report.
4. **Indian-context prompt pass and topic bank.** Prompts, GD topics, voice mapping, language picker end to end.
5. **Landing, polish, dead-code sweep.** One-screen landing, remove packages, update README and docs.

Each phase ships on its own. Phase 1 needs the refreshed Sarvam and OpenRouter keys to test end to end; everything else can be built against mocks until then.

## Risks

- Sarvam realtime endpointing in noisy rooms. Mitigation: keep the client RMS gate; tune `high_vad_sensitivity`; fall back to the legacy `/speech-to-text/ws` with `vad_signals` if realtime misbehaves.
- HF Spaces sleep and restart. Covered by saving the full session to Redis after each turn; at most the turn in progress is lost.
- Haiku on `score_answer` quality. Strict tools keep the shape valid; if scores drift, move only that tool call to Sonnet.
- Three AI voices in a GD can feel like a wall of sound. Director caps peer turns at 40 words and inserts a 1-2 s gap after the user speaks.

## Sources checked

- Sarvam realtime STT: https://docs.sarvam.ai/api/api-guides-tutorials/speech-to-text/realtime-streaming
- Sarvam legacy streaming STT (vad_signals, flush_signal): https://docs.sarvam.ai/api-reference-docs/speech-to-text/transcribe/ws.md
- Bulbul models and voices: https://docs.sarvam.ai/api/getting-started/models/bulbul
