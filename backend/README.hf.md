---
title: Bodhi Backend
emoji: 🧘
colorFrom: indigo
colorTo: purple
sdk: docker
app_port: 7860
pinned: false
---

# Bodhi backend

The API and live voice server for Bodhi, a mock interview and group discussion practice app.

## Settings

Space settings, "Variables and secrets":

| Name | Kind | What it is |
|---|---|---|
| `DATABASE_URL` | secret | Postgres, e.g. Neon. The server will not start without it |
| `OPENROUTER_API_KEY` | secret | The models. The server will not start without it |
| `SARVAM_API_KEY` | secret | Speech to text and text to speech. The server will not start without it |
| `CLERK_FRONTEND_API_URL` | variable | Sign-in, e.g. `https://your-app.clerk.accounts.dev`. The server will not start without it |
| `REDIS_URL` | secret | A Redis outside this Space, e.g. `rediss://default:password@host:6379`. Without it the server starts, but every live session is lost when the Space restarts or sleeps |
| `BODHI_ALLOWED_ORIGINS` | variable | The website allowed to call the API, e.g. `https://your-site.example`. Separate several with commas |

`BODHI_ALLOW_ANONYMOUS_AUTH` turns sign-in off. Never set it here.
