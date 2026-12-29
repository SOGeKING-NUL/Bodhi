# Bodhi

Practise job interviews and placement group discussions out loud, with AI interviewers who listen, ask follow-ups and can be interrupted. In English, Hinglish or Hindi. Built for students and professionals in India.

**Try it: [bodhi.ut34v.dev](https://bodhi.ut34v.dev)** · [See a finished report](https://bodhi.ut34v.dev/example) (made-up candidate, no sign-in) · [How it is built](docs/SYSTEM_DESIGN.md)

![Bodhi: an interview from the first question to the marked report](assets/bodhi-demo.gif)

## What it does

**Interview.** Pick a company, a role and one of four interviewers, each with their own voice and habits. They read your resume and the job description before the call. Then they ask, follow up, give a hint when you are stuck, and end when you have nothing more to ask. The quick one takes about 6 minutes. The full one takes up to about 42, or 30 for roles that are not tested on coding. In its coding part you write in an editor on the screen; on a phone there is no editor, so you talk through your approach.

**Group discussion.** You, three AI candidates and a moderator, as in a campus placement round. Hold the space bar to speak, or the button on a phone. Holding it cuts in on another candidate, but not on the moderator. If you stay quiet, the moderator turns to you. It lasts 5, 8 or 12 minutes.

**Report.** An overall score, what worked, what to change first, feedback on each answer with a stronger version of it, speaking pace and filler words. It can be saved as a PDF, in Hindi script too.

**Camera checks, only if you turn them on.** The browser notices when you look away, leave the frame or are not alone, and the report gives the counts. Switching tabs is counted with or without the camera. The video never leaves your device.

## How it works

```mermaid
flowchart LR
  B["Browser<br/>Next.js"] <-->|"one WebSocket per session<br/>audio both ways"| A["Backend<br/>FastAPI, one process"]
  A <-->|"live audio"| S["Sarvam<br/>speech to text<br/>text to speech"]
  A <-->|"words"| O["Claude, through OpenRouter<br/>Haiku talks<br/>Sonnet plans and marks"]
  A <-->|"saved after every turn"| R[("Redis<br/>live sessions")]
  A <-->|"profiles and reports"| P[("Postgres")]
```

Your voice goes to the backend in pieces of a tenth of a second. Sarvam turns it into text. Claude writes the reply, and each sentence is sent to be spoken as soon as it is finished. The backend runs no machine-learning models itself.

## What is interesting inside

- **It answers early and takes it back.** The backend starts on a reply as soon as you pause. If you carry on before its first word, that reply is dropped and your words are joined together. ([`interview.py`](backend/src/interview.py))
- **It knows what you heard.** The browser reports each sentence as it starts to play. If you cut in, the conversation keeps only the sentences that had started to play. At most the end of one sentence is something you did not hear.
- **"Haan" is not an interruption.** Small listening sounds in English, Hindi and Hinglish are told apart from someone who wants to speak. So is the interviewer's own voice coming back through the microphone. ([`speech.py`](backend/src/speech.py))
- **Two models, two jobs.** Claude Haiku speaks, because a call cannot wait. Claude Sonnet plans the interview before it starts, marks your answers in the background and writes the report. The intro, the wrap-up and spoken answers of under four words are not marked. The interviewer never sees the marking rules, so it does not sound like them.
- **Code keeps the clock.** Rounds, time limits, repeated questions and long silences are handled by ordinary code. The model only finds the words. ([`dialogue.py`](backend/src/dialogue.py), [`graph.py`](backend/src/graph.py))
- **A dropped call carries on.** The whole session is saved to Redis after every turn. Lose the connection, or restart the server, and it resumes where it stopped.
- **The report tries not to make up your past.** A "stronger answer" is told to use only facts from your resume and your own words, and to leave a gap, such as [your number], for the rest. In interviews, code then looks for names and numbers you never gave, and has the answer written again if it finds any. This catches a lot, not everything. ([`judge.py`](backend/src/judge.py))
- **Phones get a film, not 3D.** The opening scene is a live 3D room on laptops. Phones play a pre-shot film of the same scene, tied to the scroll, and never download the 3D code. ([`filmPlayer.ts`](client/components/cabin/scene/filmPlayer.ts))
- **The server updates itself.** It looks for a new commit every minute, builds it, waits until nobody is on a call, switches, and goes back if the new version is not healthy. ([`update.sh`](deploy/update.sh))

[docs/SYSTEM_DESIGN.md](docs/SYSTEM_DESIGN.md) explains each of these, with the limits.

## Stack

| Part | Built with |
|---|---|
| Website | Next.js 15, React 19, TypeScript, Tailwind 4, three.js, MediaPipe (camera checks, in the browser) |
| Backend | Python, FastAPI, LangGraph, WebSockets |
| Speech | Sarvam: Saaras for speech to text, Bulbul for voices |
| Language models | Claude Haiku 5.5 and Claude Sonnet 5.5, through OpenRouter |
| Data | Postgres, Redis |
| Sign-in | Clerk |
| Hosting | One Linux server with Docker Compose and Caddy |

## Where things are

| Path | What |
|---|---|
| [`backend/src/live.py`](backend/src/live.py) | What every live session shares: the socket, speaking, saving, the message list |
| [`backend/src/interview.py`](backend/src/interview.py) | The interview: taking turns, interruptions, silence |
| [`backend/src/graph.py`](backend/src/graph.py), [`state.py`](backend/src/state.py), [`prompts.py`](backend/src/prompts.py) | One interviewer turn, the rounds and their limits, what the model is told |
| [`backend/src/gd.py`](backend/src/gd.py) | The group discussion |
| [`backend/src/judge.py`](backend/src/judge.py), [`report.py`](backend/src/report.py), [`gd_report.py`](backend/src/gd_report.py) | Planning, marking, reports |
| [`backend/src/api`](backend/src/api) | HTTP routes, sign-in, limits |
| [`backend/evals`](backend/evals) | Simulated candidates, run through the real interview code |
| [`client/lib`](client/lib) | The browser's side of a call: `live.ts`, `audio.ts`, `watch.ts` |
| [`client/app`](client/app), [`client/components`](client/components) | The pages and their parts |
| [`deploy`](deploy) | Everything needed to run it on one server |

## Run it locally

You need Python 3.11 or newer, Node 20 or newer, a Postgres database, and keys for [Sarvam](https://dashboard.sarvam.ai) and [OpenRouter](https://openrouter.ai). For sign-in you need a [Clerk](https://clerk.com) app, or you can switch it off, as below.

```bash
cd backend
cp .env.example .env          # fill it in
pip install -r requirements.txt
cd .. && make run             # http://localhost:8000
```

Redis is optional on your own machine. Without it, live sessions are kept in memory and lost on a restart. `cd backend && docker compose up` starts the backend together with Redis.

```bash
cd client
npm install --legacy-peer-deps
npm run dev                   # http://localhost:3000
```

Set `BACKEND_URL` and `NEXT_PUBLIC_API_URL` to `http://localhost:8000` in `client/.env.local`, or the development site talks to a hosted backend instead. [client/README.md](client/README.md) lists the other settings.

To skip sign-in while developing, leave the client's Clerk keys empty. In `backend/.env`, empty `CLERK_FRONTEND_API_URL`, which the example file fills with a placeholder, and set `BODHI_ALLOW_ANONYMOUS_AUTH=true`. The backend does not start with neither of the two.

## Tests

```bash
make test                                       # the backend's checks
cd backend && python -m evals.harness --quick   # simulated candidates, six-minute interview
```

Neither needs keys, a database or the internet. There are ten simulated candidates, among them a nervous one, a silent one, one who bluffs and one who keeps asking whether the interviewer is an AI. Add `--live` to use the real models. That costs money, and needs `OPENROUTER_API_KEY` set in your shell: it is never read from `.env`.

## Deploy

One server with 2 CPUs and 4 GB of memory runs all of it, building included: the website, the backend, Redis, and Caddy for HTTPS. Postgres is hosted elsewhere. The steps, automatic updates included, are in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Privacy

- **Voice** goes to Sarvam to be turned into text. Bodhi does not store the recording.
- **The text of your session and your resume** go through OpenRouter to the Claude models that ask the questions and write the report.
- **What is stored:** your profile, your resume, and for each session what was said, as text, with its report. You can remove your resume. There is no way yet to delete a session.
- **Camera video** stays on your device. The face-checking code and its model are downloaded from jsDelivr and Google when you join a call with the camera on.
- **Visits** are counted with PostHog, without cookies, and without names, resumes or answers.

The site has its own page on this: [bodhi.ut34v.dev/privacy](https://bodhi.ut34v.dev/privacy).

## More

- [System design](docs/SYSTEM_DESIGN.md)
- [Deployment](docs/DEPLOYMENT.md)
- [Rebuild plan](docs/REBUILD_PLAN.md) and [interviewer research](docs/INTERVIEWER_DESIGN.md), from December 2026
- [Demo video of an earlier version](https://www.youtube.com/watch?v=tvwdEFT3wSc). The screens and the voice engine have changed since.
- [Contributors](https://github.com/SOGeKING-NUL/Bodhi/graphs/contributors)
