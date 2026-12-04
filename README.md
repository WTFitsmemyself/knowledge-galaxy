# Knowledge Galaxy

A JARVIS-style assistant for your markdown notes. It indexes the notes, draws them as a 3D galaxy you can fly through, answers questions from them through a local chat server, and talks and listens using the browser's own speech engine.

## What's inside

| Path | Purpose |
|---|---|
| `src/app/` | Next.js pages: the galaxy (`Galaxy.tsx`) and the API routes `/api/graph`, `/api/chat`. |
| `src/lib/voice.ts` | All voice code: speaking, listening, pause buffer, voice routes, mute. |
| `src/lib/chat.ts`, `score.ts` | Note scoring and the model call. History is stored in Postgres. |
| `db/schema.sql`, `scripts/import-notes.ts` | Tables and the notes importer. |
| `notes/` | The markdown notes (30 samples included). |
| `tests/` | `node --test` for voice, scoring and the notes scanner. |

Stack: Next.js + TypeScript, PostgreSQL, Node route handlers (one language and one process for UI and API).

## Setup

```bash
npm install
cp .env.example .env            # optional; or copy config.example.json to config.json and paste your key
npm run db:up                   # Postgres 17 in Docker on 127.0.0.1:5433
npm run db:import               # load notes/ into the database (rerun after changing notes)
```

`config.json` and `.env` are gitignored. `config.json` wins where both set a value. Next.js reads `.env` itself; the key can also be exported as `ANTHROPIC_API_KEY`.

## Run

```bash
npm run dev          # http://127.0.0.1:4700
```

Open it in Chrome or Edge. `npm run build && npm start` runs the production build.

## Chat

`POST /api/chat` with `{"question": "..."}`. Notes are scored by keyword overlap (titles count triple), the top 6 go to the model, and the reply is `{"answer": "...", "nodes": [ids]}`. The matching notes light up in the galaxy. The last 6 messages are kept in the `messages` table.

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

## Checks

```bash
npm run lint && npm run typecheck && npm test
```

CI runs the same commands on every pull request. Versions are listed in [CHANGELOG.md](CHANGELOG.md).

## License

MIT, see [LICENSE](LICENSE).
