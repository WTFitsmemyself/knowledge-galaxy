# Contributing to the Knowledge Galaxy

Thanks for wanting to contribute. This project is small and personal, so the bar
for a new contribution is deliberately low: **small, reviewable, non-breaking**.
Anything that touches the voice pipeline or the chat flow needs a quick human
check before it is merged.

## How to contribute

1. **Fork** the repo and clone your fork.
2. **Create a branch** from `main` for your change.
3. **Make the change** — prefer editing the smallest file that carries the logic.
4. **Test locally** (where possible):
   - Run `python3 build.py` to regenerate `viewer/graph-data.js`.
   - Start `server.py` and open `http://127.0.0.1:4700/`.
   - For speech changes, use a real browser with a microphone and verify with
     `?mute=1` that nothing speaks when it should be silent.
5. **Open a Pull Request** with a short description of what changed and why.

## What you can add

- **Voice commands / voice routes:** push a new entry onto the `VOICE_ROUTES`
  list in `viewer/index.html`. Each entry is `{ pattern: RegExp, handler: string }`
  where `handler` is one of the keys in `handleVoiceCommand` (or add a new one).
  Do not edit the core `onResult` logic if you can avoid it.
- **New notes:** add `.md` files anywhere under `notes/`. Run
  `python3 build.py` to rebuild `viewer/graph-data.js` before committing.
- **README / docs:** fix typos, clarify a setup step, or add a section.

## What to avoid

- **God files:** keep a single file that does too much under the spotlight.
- **Secrets:** never commit API keys or tokens. `config.json` is gitignored.
- **Big refactors:** this repo favors the smallest change that works.
- **Dependencies:** the viewer uses CDN scripts only; do not add npm packages.

## Voice pipeline at a glance

```
mic button  -> webkitSpeechRecognition (continuous)
   |
   | onResult (final text)
   v
processVoice()  --> route matched?  -> handleVoiceCommand() (bypasses brain)
   | no match?   -> buffer.append()   -> scheduleFinish(FINISH_MS=900)
   |                          pause > FINISH_MS -> submitQuestion() -> /chat
```

## Review checklist

Before marking a PR ready:

- [ ] Builds and the page loads (`python3 build.py` + server start)
- [ ] Voice route tests pass for the new command
- [ ] No secrets added
- [ ] `graph-data.js` regenerated and committed
- [ ] PR description explains behavior changes
