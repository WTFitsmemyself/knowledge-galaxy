# Changelog

Every version is an annotated git tag. Newest first. `git show <tag>` prints the tag message and the diff.

## v1.6.0 — gothic companion

- `src/lib/persona.ts`: the whole persona in one commented block (under 300 words), plus a brain line rebuilt from `config.json` (`model`, and local or cloud from `base_url`). Persona and brain line come first and never change between turns; notes and the question come after.
- Notes now need a score of 2 to count, and only a very short question (3 words or fewer) borrows the previous one. Small talk gets no notes, so the camera stays still.
- Camera: one source note flies the camera and opens its panel; four or more light the whole cluster.
- Voice: English female voice (prefers Google UK English Female, Samantha and similar), pitch 1.3, rate 1.0, all in one commented block at the top of `voice.ts`. Markdown, emoji, `*actions*` and "kya" are stripped before speaking.
- Boot line is "Hello, senpai." and the screen shows the real note count from the graph data.
Roll back: `git checkout v1.5.0`.

## v1.5.0 — deployment

- `Dockerfile`, `docker-compose.prod.yml` (app + Postgres, own project name `galaxy-prod`), `.dockerignore`. Tested: built, imported 30 notes, `/` returned 200 and `/api/graph` returned 30 nodes and 150 links.
- README rewritten: quick start, configuration table, three deploy options, HTTPS and password, backups, API, troubleshooting.
Roll back: `git checkout v1.4.0`.

## v1.4.0 — old stack removed, CI and docs updated

Migration step 5 of 5.
- Removed `server.py`, `build.py`, `viewer/`, the Python requirements and Python tests. Everything they did now lives in `src/`.
- CI: `npm ci`, lint, typecheck, test, build. No Python.
- README, CONTRIBUTING, SECURITY, PR template and `.env.example` rewritten for the new stack.
Roll back to the Python version: `git checkout v0.9.1`.

## v1.3.0 — galaxy and voice in React + TypeScript

Migration step 4 of 5.
- `src/app/Galaxy.tsx`: the galaxy, chat box, mic button and status line as one client component. The page (`page.tsx`) reads the notes from Postgres on the server.
- `voice.js` moved to `src/lib/voice.ts` with types. Behaviour and tests unchanged.
- `window.galaxy.registerVoiceRoute` still works for the test plan.
- Checked: typecheck, lint, 11 tests and `next build` pass; the page renders its markup. **Not yet checked in a real browser** (the local Chromium was missing): run the voice test plan once.
Roll back: `git checkout v1.2.0`.

## v1.2.0 — API routes in Node

Migration step 3 of 5. Same behaviour as `server.py`, now TypeScript on top of Postgres.
- `GET /api/graph`: notes and links from the database.
- `POST /api/chat`: same note scoring, same prompt, same errors (400, 503, 502). History now lives in the `messages` table, so it survives restarts.
- `config.json` and the environment variables work as before. A trailing `/v1` in `base_url` is stripped, which fixes the `/v1/v1` error.
- Checked live: the same question picks the same notes (5, 2, 19) as the Python server.
Roll back: `git checkout v1.1.0`.

## v1.1.0 — notes in PostgreSQL

Migration step 2 of 5.
- `db/schema.sql`: `notes`, `links`, `messages` (chat history, replaces the in-memory deque).
- `src/lib/notes.ts`: TypeScript port of `build.py`. A test checks it gives the exact same 30 notes and 150 links as `build.py`.
- `npm run db:up` starts Postgres, `npm run db:import` loads the notes.
Roll back: `git checkout v1.0.0`.

## v1.0.0 — Next.js + TypeScript shell

Migration step 1 of 5. The old Python server and `viewer/` still work and are untouched.
- Next.js 16 + TypeScript app in `src/` (`npm run dev` serves on 4700, so stop `server.py` first).
- `docker-compose.yml`: PostgreSQL 17 on `127.0.0.1:5433`. `DATABASE_URL` added to `.env.example`.
- Backend choice: Node, as Next.js route handlers, so frontend and backend share one TypeScript codebase and one process.
Roll back: `git checkout v0.9.1`.

## v0.9.1 — repo health docs

- `README.md` rewritten: setup, run, how voice works, `?mute=1`, browser support, checks.
- `CONTRIBUTING.md` rewritten: workflow, branch protection settings, manual voice test plan.
- Adds `CODE_OF_CONDUCT.md` (Contributor Covenant 2.1) and `SECURITY.md`.
- PR template no longer points at the removed `VOICE_ROUTES` list.

## v0.9.0 — CI

- `.github/workflows/ci.yml`: install, lint (`ruff`, `node --check`), typecheck (`mypy`), tests (`unittest`, `node --test`) on every PR and on pushes to `main`.
- Issue templates renamed from `.md` to `.yml`. They were written as issue forms, which GitHub only reads from `.yml` files.
- `build.py` and `server.py`: two one-line changes so lint and typecheck pass. No behaviour change.

## v0.8.0 — key from the environment

- `server.py`: `ANTHROPIC_API_KEY`, `ANTHROPIC_BASE_URL` and `GALAXY_MODEL` fill in whatever `config.json` leaves out. `config.json` still wins, and is now optional.
- Adds `.env.example`, `requirements.txt`, `requirements-dev.txt`, `tests/test_server.py`.
- `.gitignore` now covers `.env`, tool caches and `node_modules/`.

## v0.7.1 — review fixes

Fixes from `/ponytail-review` of v0.7.0:

- **Echo loop:** when speech ends, the recogniser is restarted so the tail of the assistant's own voice is not sent back to `/chat` as a question.
- **Double mic click:** a stale recognition session can no longer call `start()` on the new one.
- **Leaner unlock:** only `click` unlocks audio. Enter in the form fires a click too, so the `keydown` listener was not needed.
- One more test: mic results reach the buffer and the echo flush runs.

## v0.7.0 — working page again

- `viewer/index.html` goes back to the v0.1.0 script (galaxy renders, bloom is back) and imports `voice.js`. All inline voice code from v0.2.0 to v0.5.0 is gone.
- Typing and voice share one `ask()` that posts to `/chat`. Every answer is spoken.
- A greeting is queued on load and spoken on the first click.
- The answer box shows the sentence that was sent, so a combined voice message is visible.
- `window.galaxy.registerVoiceRoute` is available in the console.

## v0.6.0 — voice module

- New `viewer/voice.js`: one module that owns speaking, listening, the pause buffer, voice routes and the mute flag. Not loaded by the page yet.
- `FINISH_MS = 900` is the first line of code. Interim results restart the timer too, so a long second half of a sentence cannot split it.
- `registerVoiceRoute(pattern, handler)` is exported; `stop` and `wait` are registered through it.
- Speech before the first click is queued and played on that click.
- `tests/voice.test.mjs`: 8 tests, run with `node --test`. No dependencies.

## v0.5.1 — changelog

Adds this file and tags v0.1.0 to v0.5.0 on the existing commits. No code change.

## v0.5.0 — inline voice reshuffle (`0baa9e4`)

- Moves the inline voice code around and removes the bloom glow.
- **Broken:** `SR`, `recognition`, `listening`, `buffer` and `finishTimer` are declared twice. The page script still does not parse.

## v0.4.0 — callable route handlers (`ab003f0`)

- Voice route handlers become functions instead of string names.
- **Broken:** `VOICE_ROUTES` is declared twice, so the page script no longer parses at all.

## v0.3.0 — docs and templates (`4019eb9`)

- Adds `README.md`, MIT `LICENSE`, `CONTRIBUTING.md`, issue and PR templates.
- The status line is no longer reset to idle right after an answer. Still broken as in v0.2.0.

## v0.2.0 — first voice attempt (`fde0137`)

- Adds speaking, a mic button, `FINISH_MS = 900`, `VOICE_ROUTES`, `?mute=1` and a status line, all inline in `viewer/index.html`.
- **Broken:** the `colour` helper was deleted, so the page throws `ReferenceError` and the galaxy does not render.
- Speech before the first click is dropped, not queued.

## v0.1.0 — baseline (`80b3d12`)

Notes indexer (`build.py`), 3D galaxy viewer, and the `/chat` server. Everything works. No voice.
