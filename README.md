# Knowledge Galaxy

A 3D knowledge galaxy built from your markdown notes. It indexes notes, renders
them as a glowing 3D force graph you can fly around, and can answer questions by
searching your notes through a local chat server.

## What's inside

| File | Purpose |
|---|---|
| `build.py` | Scans every `notes/**/*.md`, writes `viewer/graph-data.js` with `const GRAPH = {nodes, links}`. Node ids are array indexes. |
| `server.py` | Serves `viewer/` on `127.0.0.1:4700` and answers `POST /chat`. |
| `config.json` | API key + model + base URL (the browser can never fetch this; it lives in the project root). |
| `notes/` | Your markdown notes (30 sample notes about a 26-year-old digital nomad). |
| `viewer/` | The single-page 3D viewer (no npm, no build step, no framework). |

## Run it

1. Copy `config.example.json` to `config.json` and paste your key:

   ```bash
   cp config.example.json config.json
   ```

2. (Optional) Regenerate the graph index if you add notes:

   ```bash
   python3 build.py
   ```

3. Start the server:

   ```bash
   cd ~/knowledge-galaxy
   .venv/bin/python server.py
   ```

4. Open <http://127.0.0.1:4700/>.

`config.json` is gitignored (it holds the key). `config.example.json` is the
template; `server.py` re-reads it on every request, so you can paste a key and
refresh without restarting.

## Chat brain

- `POST /chat` with `{"question": "..."}`.
- Every note is scored by keyword overlap (title matches weighted higher).
- Top 6 notes go into the system prompt for the Anthropic Messages API.
- A short rolling history (last 6 turns) keeps follow-ups natural.
- The answer is returned as `{"answer": "...", "nodes": [indexes]}`.

## Voice interface

The viewer adds a microphone button and a status line. All audio is browser-native
(Web Speech API) — no paid services.

- **Speaking** uses `speechSynthesis`. It prefers a Japanese (`ja-*`) voice,
  then a female-sounding voice, then the first available voice.
- **Listening** uses `webkitSpeechRecognition` (continuous, interim results).
  Recognition finalizes on a `FINISH_MS` (900ms) silence window, not on the first
  final result. If you speak again before the timer fires, the buffer is extended
  and the timer restarts. The last pause that outlasts `FINISH_MS` sends the
  combined sentence.
- **Interrupt words** (`stop`, `wait`, `help`, etc.) are in `VOICE_ROUTES` and
  are checked before the sentence ever reaches the brain — they short-circuit and
  fire instantly.
- **`?mute=1`** in the URL blocks every sound in that tab (useful for testing
  from a background tab).
- **Status line** shows `idle`, `listening`, `thinking`, `speaking`.
- Audio is locked until your first click on the page (browser autoplay policy).

## Tech

- Frontend: single HTML page using `3d-force-graph` (CDN pinned) + `three`
  (CDN pinned). No npm, no build step, no framework.
- Backend: Python 3 standard library `http.server` + `anthropic` (in `.venv`).
- Notes index: Python standard library.
