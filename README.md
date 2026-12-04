# Knowledge Galaxy

A JARVIS-style assistant for your markdown notes. It draws the notes as a 3D galaxy you can fly through, answers questions from them with an LLM, and talks and listens through the browser's own speech engine. No paid speech service.

**Stack:** Next.js 16 + TypeScript (UI and API routes), PostgreSQL 17, Node 22. The model is called through the Anthropic SDK, so any Anthropic-compatible endpoint works.

## Contents

[Quick start](#quick-start) · [Configuration](#configuration) · [Deploy](#deploy) · [How it works](#how-it-works) · [Use your own notes](#use-your-own-notes) · [How voice works](#how-voice-works) · [API](#api) · [Scripts](#scripts) · [Troubleshooting](#troubleshooting) · [Versions](#versions)

## Quick start

Needs Node 22+ and Docker.

```bash
git clone git@github.com:WTFitsmemyself/knowledge-galaxy.git && cd knowledge-galaxy
npm install
cp config.example.json config.json   # paste your API key (or see Configuration)
npm run db:up                         # Postgres in Docker on 127.0.0.1:5433
npm run db:import                     # load notes/ into the database
npm run dev                           # http://127.0.0.1:4700
```

Open it in Chrome or Edge, click once anywhere (browsers block sound before that), then type or press the mic.

## Configuration

Values come from `config.json` first, then the environment. `config.json` is read on every request, so you can change the key without a restart. Both `config.json` and `.env` are gitignored.

| Setting | `config.json` | Environment | Default |
|---|---|---|---|
| API key | `api_key` | `ANTHROPIC_API_KEY` | none (chat returns 503) |
| Model | `model` | `GALAXY_MODEL` | `claude-opus-5-5` |
| Endpoint | `base_url` | `ANTHROPIC_BASE_URL` | the official API. A trailing `/v1` is stripped, the SDK adds it. |
| Database | none | `DATABASE_URL` | `postgres://galaxy:galaxy@127.0.0.1:5433/galaxy` |

Next.js loads `.env` by itself. `.env.example` lists every variable.

## Deploy

The app has **no login**. Anyone who can reach it can spend your API key and read your notes. Keep it on localhost, or put authentication in front of it (see below).

### Option A: Docker Compose on a server (recommended)

Runs the app and its own Postgres. Needs Docker on the server.

```bash
git clone git@github.com:WTFitsmemyself/knowledge-galaxy.git && cd knowledge-galaxy
cat > .env <<EOF
POSTGRES_PASSWORD=$(openssl rand -hex 16)
ANTHROPIC_API_KEY=sk-ant-...
# ANTHROPIC_BASE_URL=...
# GALAXY_MODEL=...
EOF
docker compose -f docker-compose.prod.yml up -d --build
docker compose -f docker-compose.prod.yml run --rm app node --experimental-strip-types scripts/import-notes.ts
```

The app listens on `127.0.0.1:4700` only. Data lives in the `galaxy-prod_dbdata` volume. To update:

```bash
git pull && docker compose -f docker-compose.prod.yml up -d --build
```

Re-run the import command after changing anything in `notes/` (it replaces the notes and links and keeps the chat history).

### HTTPS and a password (needed for the microphone)

Browsers only allow the microphone on `https://` or `localhost`, so a public deployment needs TLS. Caddy does both TLS and a password in a few lines. Make the hash with `caddy hash-password`, then use this `Caddyfile`:

```
galaxy.example.com {
    basic_auth {
        you <paste-the-hash-here>
    }
    reverse_proxy 127.0.0.1:4700
}
```

### Option B: no Docker on the server

Needs Node 22+ and a PostgreSQL database you can reach.

```bash
npm ci
export DATABASE_URL=postgres://user:pass@host:5432/dbname ANTHROPIC_API_KEY=sk-ant-...
npm run db:import
npm run build
npm start                              # port 4700; use systemd or pm2 to keep it alive
```

### Option C: Vercel or another serverless host

Works with a hosted Postgres (Neon, Supabase, RDS). Set `DATABASE_URL` and `ANTHROPIC_API_KEY` in the project settings, run `DATABASE_URL=... npm run db:import` once from your machine, and deploy. There is no `config.json` there, so use the environment. Add authentication first, for example Vercel's deployment protection. Chat answers can take several seconds, so check your plan's function time limit.

### Backups

```bash
docker compose -f docker-compose.prod.yml exec db pg_dump -U galaxy galaxy > backup.sql
```

Notes come from `notes/` and can be re-imported; only the `messages` table (chat history) is worth backing up.

## How it works

```
browser  ──  Galaxy.tsx (3d-force-graph + three)  ──  voice.ts (speech in and out)
   │
   ├─ page load        server reads notes + links from Postgres
   └─ POST /api/chat   score notes by keywords (title x3) ─▶ top 6 + last 6 messages ─▶ model ─▶ answer + note ids
                                                                                        │
                                                         answer is spoken, notes light up, history saved to Postgres
```

| Path | Purpose |
|---|---|
| `src/app/Galaxy.tsx` | The galaxy, chat box, mic button, status line. |
| `src/app/api/graph`, `api/chat` | The two API routes. |
| `src/lib/voice.ts` | All voice code. |
| `src/lib/chat.ts`, `score.ts` | The model call and note scoring. |
| `src/lib/notes.ts` | Reads `notes/` and finds links between notes. |
| `db/schema.sql` | Tables: `notes`, `links`, `messages`. |
| `scripts/import-notes.ts` | Loads `notes/` into Postgres. |
| `tests/` | `node --test` suites for voice, scoring, notes. |

Chat uses plain keyword scoring, not embeddings: simple and free, but a question that shares no words with a note will not find it.

## Use your own notes

1. Replace the files in `notes/` with your own `.md` files. Folder names become the groups (colours in the galaxy).
2. Run `npm run db:import` (or the Docker import command above).
3. Reload the page.

Two notes are linked when one mentions the other's title, or both contain the same `[[wikilink]]`. The first 700 characters of each note go to the model.

## How voice works

Everything is the browser's Web Speech API. No speech service, no cost.

- **Speaking.** Every answer is read aloud with `speechSynthesis`. The voice is the first match of: a Japanese female voice (Kyoko, O-Ren, Nanami, Haruka, Ayumi, Sayaka), any Japanese voice, a known English female voice, the browser default. A Japanese voice reads English with an accent; that is the "anime" sound. To change it, edit `pickVoice()` in `src/lib/voice.ts`.
- **First click.** Browsers block audio until you interact with the page. Anything spoken before your first click waits in a queue and plays on that click. The page queues a greeting this way.
- **Listening.** The mic button starts `webkitSpeechRecognition`. What you say goes through the same `/chat` flow as typing. Click the button again to stop.
- **Pauses.** The recogniser finalises a phrase whenever you pause. The page does not send it yet. It waits `FINISH_MS` (900 ms, first line of `src/lib/voice.ts`). Any new speech in that window is appended and restarts the wait. Only the pause that ends your thought sends the whole sentence.
- **Interrupts.** "stop" or "wait" said on their own skip the wait and act at once. Both silence the assistant. "stop" also throws away what you said so far. "wait" keeps it, so your next words continue the sentence.
- **Voice routes.** A list of `pattern` plus `handler` pairs, checked before a sentence goes to `/chat`. The first match runs and the brain is not called. Typed questions skip the routes.
- **Status line** (top left): `idle`, `listening`, `thinking`, `speaking`, or an error.
- **While it speaks** the mic ignores everything except "stop" and "wait", so it does not answer itself.

### Adding a voice command

Do not edit `voice.js`. Register a route from your own code:

```js
import { registerVoiceRoute, speak } from './voice.js';
registerVoiceRoute(/^what time is it/i, () => speak(new Date().toLocaleTimeString()));
```

From the browser console the same function is at `galaxy.registerVoiceRoute`.

### The `?mute=1` flag

Open <http://127.0.0.1:4700/?mute=1> and that tab never speaks. The check is inside `speak()`, the only function that makes sound, so nothing can go around it. Listening and the status line still work.

### Browser support

| Browser | Speaking | Listening |
|---|---|---|
| Chrome, Edge (desktop) | yes | yes |
| Safari | yes | partial, not tested |
| Firefox | yes | no, the mic button shows an error in the status line |

Chrome sends microphone audio to Google to transcribe it. Recognition language is fixed to `en-US`.

## API

| Route | Description |
|---|---|
| `GET /api/graph` | `{ nodes: [{id, label, group, excerpt}], links: [{source, target}] }` |
| `POST /api/chat` | Body `{"question": "..."}` (max 10 KB). Returns `{answer, nodes}`. Errors: 400 bad body, 503 no API key, 502 model failure. |

```bash
curl -s localhost:4700/api/chat -d '{"question":"what is my pricing formula"}'
```

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Dev server on port 4700. |
| `npm run build` / `npm start` | Production build and server. |
| `npm run db:up` | Start the dev Postgres (Docker, port 5433). |
| `npm run db:import` | Load `notes/` into the database. |
| `npm run lint` / `typecheck` / `test` | The checks CI runs on every PR. |

## Troubleshooting

| Symptom | Fix |
|---|---|
| Chat says "No API key yet" (503) | Set `api_key` in `config.json` or `ANTHROPIC_API_KEY`. |
| Chat says `NotFoundError` or `/v1/v1` | `base_url` points at the wrong place. The app strips one trailing `/v1`; check the rest. |
| Page error, `ECONNREFUSED 5433` | Postgres is not running: `npm run db:up`. |
| Galaxy shows no notes | Run `npm run db:import`. |
| Nothing is spoken | Click the page once. Also check the URL has no `?mute=1`. |
| Mic button shows an error | Use Chrome or Edge, allow the microphone, and use `localhost` or HTTPS. |
| Port 4700 in use | Stop the other process, or run `npx next dev -p 4701`. |

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Security reports: [SECURITY.md](SECURITY.md). Code of conduct: [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).

```bash
npm run lint && npm run typecheck && npm test
```

## Versions

Every step is an annotated git tag, listed in [CHANGELOG.md](CHANGELOG.md). `v0.9.1` is the last Python version; `v1.x` is the Next.js + Postgres rebuild.

## License

MIT, see [LICENSE](LICENSE).
