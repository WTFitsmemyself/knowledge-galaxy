# Pull Request

Thanks for taking the time to improve this repo. Please fill in the items
below — a PR with no description is hard to review.

## What does this PR do?

(1-3 sentences on the change and why.)

## How was it tested?

- Build / run steps, URLs, commands.
- What you saw in the browser or on the server.

## Checklist

- [ ] `npm run lint`, `npm run typecheck` and `npm test` pass
- [ ] If notes changed: `npm run db:import` still works
- [ ] No secrets or API keys added
- [ ] The change touches only what it should (no unrelated files)

---
If this PR changes voice, confirm you ran the manual plan in CONTRIBUTING.md in
Chrome or Edge. New commands go through `registerVoiceRoute()`, not the core.
