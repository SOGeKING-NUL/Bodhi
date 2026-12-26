# Bodhi

Practise job interviews and placement group discussions by speaking, in English, Hinglish or Hindi. Built for candidates in India.

[Watch the demo](https://www.youtube.com/watch?v=tvwdEFT3wSc) (recorded on an earlier version; the screens have changed since)

## What it does

- **Interview.** Pick a company, role and one of four interviewers. They use your resume and the job description, ask follow-ups, let you cut in, and open a code editor for the coding part. Quick (about 6 minutes) or full (about 45).
- **Group discussion.** Three AI candidates, a moderator and you. Hold the space bar to speak, or the button on a phone. 5, 8 or 12 minutes.
- **Report.** What worked, what to change first, a stronger version of each answer, speaking pace and filler words. Can be saved as a PDF.
- **Camera checks, optional.** Looking away, leaving the frame and switching tabs are detected in the browser and listed in the report. The video never leaves the device.

## How it works

```mermaid
flowchart LR
  B[Browser<br/>Next.js] <-- one WebSocket per session<br/>audio both ways --> A[FastAPI]
  A <--> S[Sarvam<br/>speech to text, text to speech]
  A <--> O[Claude via OpenRouter]
  A <--> R[(Redis<br/>live sessions)]
  A <--> P[(Postgres<br/>profiles, reports)]
```

A fast model (Claude Haiku) speaks during the call. A stronger one (Claude Sonnet) plans the interview beforehand, scores each answer in the background and writes the report. The server runs no machine-learning models itself.

Live sessions are saved to Redis after every turn, so a dropped connection or a server restart picks up where it left off.

| Where | What |
|---|---|
| `backend/src/interview.py`, `graph.py`, `prompts.py` | The interview: turn-taking, rounds, what the interviewer is told |
| `backend/src/gd.py` | The group discussion |
| `backend/src/live.py` | What both share: socket, speech, saving |
| `backend/src/personas.py`, `problems.py` | Interviewers and coding problems |
| `client/lib/live.ts`, `audio.ts` | The browser's side of a call |

## Run it locally

You need Python 3.11+, Node 20+, Postgres, and keys for [Sarvam](https://dashboard.sarvam.ai) and [OpenRouter](https://openrouter.ai).

```bash
cd backend
cp .env.example .env          # fill it in
pip install -r requirements.txt
cd .. && make run             # API on http://localhost:8000
```

`cd backend && docker compose up` starts the API together with Redis instead.

```bash
cd client
npm install --legacy-peer-deps
npm run dev                   # http://localhost:3000
```

`client/README.md` lists the client's environment variables. `make test` runs the backend checks; they need no keys.

## Deploy

The backend is a Docker image made for Hugging Face Spaces. Set the variables from `backend/.env.example` as secrets, including a `REDIS_URL` the Space can reach; without Redis, live sessions are lost whenever it restarts. Run a single worker: a live session lives in one process.

The client and the backend depend on each other's latest API, so deploy them together.

Step-by-step instructions are in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).
