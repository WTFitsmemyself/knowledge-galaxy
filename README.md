# Knowledge Galaxy

A JARVIS-style assistant for your markdown notes. It indexes the notes, draws them as a 3D galaxy you can fly through, answers questions from them through a local chat server, and talks and listens using the browser's own speech engine.

## What's inside

| Path | Purpose |
|---|---|
| `build.py` | Scans `notes/**/*.md` and writes `viewer/graph-data.js`. |
| `server.py` | Serves `viewer/` on `127.0.0.1:4700` and answers `POST /chat`. |
| `viewer/index.html` | The page: galaxy, chat box, mic button, status line. |
| `viewer/voice.js` | All voice code: speaking, listening, pause buffer, voice routes, mute. |
| `notes/` | The markdown notes (30 samples included). |
| `tests/` | `node --test` for voice, `unittest` for the server. |

The stack is Python standard library plus the `anthropic` package on the server, and one static page with no build step in the browser.

## Setup

```bash
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
cp config.example.json config.json   # then paste your key into it
```

`config.json` is gitignored. If you prefer environment variables, see `.env.example`; `config.json` wins where both are set. Do not end `base_url` with `/v1`, the SDK adds it.

## Run

```bash
python3 build.py            # only after adding or changing notes
.venv/bin/python server.py
```

Open <http://127.0.0.1:4700/> in Chrome or Edge.

## Chat

`POST /chat` with `{"question": "..."}`. Notes are scored by keyword overlap, the top 6 go to the model, and the reply is `{"answer": "...", "nodes": [ids]}`. The matching notes light up in the galaxy.

## How voice works

Everything is the browser's Web Speech API. No speech service, no cost.

- **Speaking.** Every answer is read aloud with `speechSynthesis`. The voice is the first match of: a Japanese female voice (Kyoko, O-Ren, Nanami, Haruka, Ayumi, Sayaka), any Japanese voice, a known English female voice, the browser default. A Japanese voice reads English with an accent; that is the "anime" sound. To change it, edit `pickVoice()` in `viewer/voice.js`.
- **First click.** Browsers block audio until you interact with the page. Anything spoken before your first click waits in a queue and plays on that click. The page queues a greeting this way.
- **Listening.** The mic button starts `webkitSpeechRecognition`. What you say goes through the same `/chat` flow as typing. Click the button again to stop.
- **Pauses.** The recogniser finalises a phrase whenever you pause. The page does not send it yet. It waits `FINISH_MS` (900 ms, first line of `viewer/voice.js`). Any new speech in that window is appended and restarts the wait. Only the pause that ends your thought sends the whole sentence.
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
pip install -r requirements-dev.txt
ruff check --isolated --select E4,E7,E9,F . && node --check viewer/voice.js   # lint
mypy server.py build.py                                                      # typecheck
python -m unittest discover -s tests && node --test                          # tests
```

CI runs the same commands on every pull request. Versions are listed in [CHANGELOG.md](CHANGELOG.md).

## License

MIT, see [LICENSE](LICENSE).
