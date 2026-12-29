# Deployment

There are two ways. The first runs the whole product and is the one behind [bodhi.ut34v.dev](https://bodhi.ut34v.dev).

1. [Everything on one server](#everything-on-one-server)
2. [The backend alone, on Hugging Face Spaces](#the-backend-alone-on-hugging-face-spaces)

## Everything on one server

The files in `deploy/` run the website, the backend and Redis on one Linux server with Docker, behind Caddy, which gets the HTTPS certificate itself. 2 CPUs and 4 GB of memory are enough, building included.

1. Point a domain at the server and open TCP 80 and 443, both in the cloud provider's firewall and in the server's own.
2. Install Docker with the Compose plugin.
3. In the home folder of a user who may run Docker: `git clone -b rebuild https://github.com/SOGeKING-NUL/Bodhi.git bodhi`. The branch matters: `main` does not have the `deploy` folder yet. The unit file for automatic updates expects the user `ubuntu` and the folder `/home/ubuntu/bodhi`; change `User` and `ExecStart` in it if yours differ.
4. In `deploy/`: `cp .env.example .env && chmod 600 .env`. Fill in the settings that are not secret:

   | Name | What it is |
   |---|---|
   | `SITE_HOST` | The address people type, without `https://` |
   | `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Clerk's public key |
   | `CLERK_FRONTEND_API_URL` | Clerk's address for your app, e.g. `https://your-app.clerk.accounts.dev` |
   | `NEXT_PUBLIC_POSTHOG_KEY` | Counts visits. Leave it empty for no counting. In the PostHog project, switch on cookieless tracking, or the visits are thrown away |

5. Run `./secrets.sh`. It asks for `DATABASE_URL`, `OPENROUTER_API_KEY`, `SARVAM_API_KEY` and `CLERK_SECRET_KEY` without showing them.
6. Run `docker compose up -d --build`.

On its first start the backend creates any tables and columns it is missing in `DATABASE_URL`. It never drops or rewrites one. Choose a Postgres region close to the server: every page waits for a few round trips.

Check it:

```bash
curl https://<address>/api/health
# {"status":"ok","sessions_survive_restart":true,"busy":0}
```

`sessions_survive_restart` is `false` when Redis could not be reached. `busy` counts the calls and reports now running.

### Afterwards

- **New version, by itself:** set this up once on the server. It then looks for a new commit every minute, builds it while nobody is on a call, and goes back to the old version if the new one is not healthy. The first run always builds. It resets tracked files to the commit, so don't edit them on the server; `.env` is not touched. Whoever can push to the branch can run code on the server.
  `sudo cp bodhi-update.* /etc/systemd/system/ && sudo systemctl daemon-reload && sudo systemctl enable --now bodhi-update.timer`
  Its log: `journalctl -u bodhi-update -n 50`. Pause it until the next restart of the server: `sudo systemctl stop bodhi-update.timer`. It follows `rebuild`; for another branch add `Environment=BRANCH=main` to the service.
- **New version, by hand:** `git pull && docker compose up -d --build`. It drops calls in progress; people who reconnect carry on where they were.
- **New address:** change `SITE_HOST` in `.env`, then `docker compose up -d --build`. The site has its address built in, so it has to be built again. The same goes for the two `NEXT_PUBLIC_` settings.
- **New secret:** `./secrets.sh`, then `docker compose up -d`.
- **Stop, and keep the data:** `docker compose down`. Adding `-v` also deletes the certificate and the live sessions.
- **What went wrong:** `docker compose logs --tail 100 backend`

A Clerk key that starts with `pk_test_` works on any address. A `pk_live_` key works only on the domain it was made for.

## The backend alone, on Hugging Face Spaces

The older way, for when the website is hosted somewhere else. Creating a new Docker Space needs a paid Hugging Face plan (as of December 2026).

A Space runs one container, built from a file named `Dockerfile`, and sends all HTTPS and WebSocket traffic to one port. Ours is 7860. The website is deployed separately.

| File | Becomes, in the Space |
|---|---|
| `backend/Dockerfile.hf` | `Dockerfile` |
| `backend/README.hf.md` | `README.md`. The block at its top sets the port, and the table lists every setting you need |
| `backend/requirements.txt`, `backend/src/` | the same |

### Redis has to be outside the Space

**Set `REDIS_URL` to a Redis the Space can reach over the internet. Without it, every interview and discussion in progress is lost each time the Space restarts.**

A Space restarts when you push, when you change a setting, and after it has been asleep. Its disk is wiped as well, so running Redis inside the container would not help. Use a hosted Redis with TLS (`rediss://`). Turn eviction off (`noeviction`): a full Redis that evicts keys deletes live sessions.

If Redis cannot be reached when the server starts, it logs `REDIS IS NOT REACHABLE` and keeps sessions in memory until its next restart. It does not switch back by itself, so fix the URL and restart the Space. `/health` tells you which one is in use.

Finished reports, profiles and resumes are in Postgres and are not affected.

### First time

1. Create a Space with the Docker SDK (blank template), and an access token with write permission. The token is the password for `git push`.
2. Add the settings listed in `backend/README.hf.md`.
3. Clone the Space next to this repo and run `git lfs install && git lfs track "*.ttf"` in it, once. `src/fonts` holds the font that Hindi needs in PDF reports, and the Hub can refuse binary files pushed without this.
4. Push the code, as below.
5. In the website's settings, set both `BACKEND_URL` and `NEXT_PUBLIC_API_URL` to `https://<user>-<space>.hf.space`, then build it again: they are read at build time.

On its first start the server creates any tables and columns it is missing in `DATABASE_URL`. It never drops or rewrites one.

### Pushing a version

From the repo root, with the Space cloned next to it:

```bash
SPACE=../bodhi-space
rm -rf "$SPACE/src"
git archive HEAD:backend src requirements.txt .dockerignore | tar -x -C "$SPACE"
git show HEAD:backend/Dockerfile.hf > "$SPACE/Dockerfile"
git show HEAD:backend/README.hf.md > "$SPACE/README.md"
cd "$SPACE" && git add -A && git commit -m "Deploy" && git push
```

This copies only what is committed, so a local `.env` cannot end up in the Space. The build starts on push; follow it in the Space's Logs tab.

The website and the backend rely on each other's latest API, so deploy both together. A push restarts the server and drops calls in progress. With Redis set, people who reconnect carry on where they were.

### Check it

```bash
curl https://<user>-<space>.hf.space/health
# {"status":"ok","sessions_survive_restart":true,"busy":0}
```

`false` means the server could not reach Redis.

### Keep in mind

- **One worker.** A live call is held in the process that answered it, so do not add workers to the start command.
- **Sleep.** A Space on free hardware goes to sleep when nobody uses it, and the next visitor waits for it to start.
- **The server runs no models itself.** The smallest hardware is enough.

| Problem | Cause |
|---|---|
| The log says `... is required` or `Authentication is not configured` | A setting is missing |
| Signed-in requests answer 503 | The server cannot reach Clerk. Check `CLERK_FRONTEND_API_URL` |
| The Space builds but never becomes ready | `app_port` in `README.md` and the port in `Dockerfile` differ |
