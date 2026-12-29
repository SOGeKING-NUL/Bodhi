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
| `NEXT_PUBLIC_POSTHOG_KEY` | Counts visits with PostHog. Leave it empty while developing: nothing is loaded or sent |
| `NEXT_PUBLIC_STUDIO` | `1` keeps the studio pages in a production build. See below |

`BACKEND_URL` and every `NEXT_PUBLIC_` name are read at build time. `next build` stops if `NEXT_PUBLIC_API_URL` is missing; `BACKEND_URL` defaults to it. `next dev` without either talks to a hosted backend that is not part of this repo's deployment, so set both to `http://localhost:8000`.

## Pages

| Path | What |
|---|---|
| `/` | Landing |
| `/example` | A whole report on a made-up candidate |
| `/privacy` | What is kept, and who else handles it |
| `/home` | Start something, or open a past report |
| `/interview`, `/discussion` | Setup |
| `/session/[id]` | Microphone check, then the live room |
| `/report/[id]` | The report |

## Where things are

| Folder | What |
|---|---|
| `app/(site)` | The pages |
| `components/cabin` | The design: `theme` (colours, type, day, dusk and night), `ui` (buttons, fields, scenes), `scene` (the opening room and the phones' film of it), `people`, `paper`, `landing` |
| `components/setup`, `session`, `report` | The screens behind the pages |
| `lib` | `api.ts` (HTTP), `live.ts` (the socket of a call), `audio.ts` (microphone and player), `watch.ts` (camera checks), `visits.ts` (counting visits) |
| `app/studio`, `scripts` | How the site's own pictures are made |

Every colour of a page is a variable in `components/cabin/theme/palette.css`; the drawn room and people have theirs in `components/cabin/ui/paint.ts`, `components/cabin/people/tones.ts` and `face.ts`, and `components/cabin/scene/set.ts`. `app/layout.tsx` repeats two for the browser's own bar, which cannot read a variable. Nothing else may add one.

## The studio

The film of the opening scene, the pictures of the people and the rooms behind them are taken from pages under `/studio`, by `scripts/film/shoot.mjs`, `scripts/people/pictures.mjs` and `scripts/room-pictures.mjs` (each says how to run it). `next dev` serves those pages. A production build leaves them out unless `NEXT_PUBLIC_STUDIO=1`.
