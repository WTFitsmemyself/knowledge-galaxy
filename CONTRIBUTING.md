# Contributing

Small, reviewable, non-breaking changes are welcome. By taking part you agree to the [Code of Conduct](CODE_OF_CONDUCT.md). Security problems go through [SECURITY.md](SECURITY.md), not public issues.

## How to contribute

1. Fork the repo and create a branch from `main`.
2. Set up as in the [README](README.md#setup), then `pip install -r requirements-dev.txt`.
3. Make the change. Add or update a test when you change logic.
4. Run the checks from the [README](README.md#checks). All must pass.
5. Open a pull request and fill in the template.

Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/): `feat(voice): ...`, `fix(server): ...`, `docs: ...`, `ci: ...`. Add a line to `CHANGELOG.md` for anything a user would notice.

## Branch protection

`main` is meant to be protected with these settings (GitHub: Settings, Branches, add a rule for `main`):

- Require a pull request before merging. No direct pushes.
- Require status checks to pass: the `check` job from the CI workflow.
- Require branches to be up to date before merging.
- Do not allow force pushes or deletions.

Maintainers follow the same rules.

## What you can add

- **Voice commands.** Call `registerVoiceRoute(pattern, handler)`. Do not edit the core of `viewer/voice.js` for a new command. See the README.
- **Notes.** Add `.md` files under `notes/`, run `python3 build.py`, and commit the new `viewer/graph-data.js`.
- **Docs.** Fixes and clarifications.

## What to avoid

- **Secrets.** Never commit keys or tokens. `config.json` and `.env` are gitignored; keep it that way.
- **New dependencies.** The page has no npm and no build step. The server uses the standard library plus `anthropic`.
- **Big refactors.** Open an issue first.

## Voice changes need a real browser

The automated tests fake the browser. Before a voice PR, also run the manual plan below in Chrome or Edge with a microphone, and say in the PR that you did.

1. Load the page. Nothing speaks. Click anywhere: the greeting speaks.
2. Click the mic. Say one sentence with a half-second pause in the middle. One combined question is sent.
3. Say "stop", then "wait". The status line shows `heard "stop"` and `heard "wait"` at once.
4. In the console run `galaxy.registerVoiceRoute(/^galaxy ping/i, () => console.log('pong'))`, say "galaxy ping". `pong` is logged and no `/chat` request is made.
5. Open `/?mute=1`. Ask something. No sound, the status line still changes.
6. Ask by voice and watch the status line go `listening`, `thinking`, `speaking`, `listening`.
