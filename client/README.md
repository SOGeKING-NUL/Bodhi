# Bodhi client

Next.js 15, React 19, Tailwind 4, Clerk for sign-in.

```bash
npm install --legacy-peer-deps
npm run dev
```

## Environment (`.env.local`)

| Variable | Meaning |
|---|---|
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` | Sign-in. Leave both empty to run without it, against a backend started with `BODHI_ALLOW_ANONYMOUS_AUTH=true` |
| `BACKEND_URL` | Where `/api` requests are forwarded, e.g. `http://localhost:8000` |
| `NEXT_PUBLIC_API_URL` | The same address as the browser sees it; live calls connect to it directly |

Both are read at build time. `next build` stops if `NEXT_PUBLIC_API_URL` is missing; `BACKEND_URL` defaults to it. `next dev` without either talks to the hosted backend.

## Pages

| Path | What |
|---|---|
| `/` | Landing |
| `/home` | Start something, or open a past report |
| `/interview`, `/discussion` | Setup |
| `/session/[id]` | Microphone check, then the live room |
| `/report/[id]` | The report |

Colours are the `bodhi-*` tokens in `app/globals.css`. Use `bodhi-clay-strong` for anything with words on it; `bodhi-clay` is too light for text.
