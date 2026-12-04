# Handoff

## Done
- Headroom proxy installed and always on (launchd, port 8787). Hermes `base_url` points at it. See the memory note.
- Knowledge Galaxy migrated to Next.js + TypeScript + PostgreSQL + Node route handlers. Tags v1.0.0 to v1.4.0, one per step. `git checkout v0.9.1` is the last Python version.

## Next
1. **Run the voice test plan in Chrome** (never run against the new app: local Chromium was missing). Start with `npm run db:up && npm run db:import && npm run dev`.
2. Push `main` and tags (`git push origin main --tags`), then turn on branch protection per CONTRIBUTING.
3. Put `config.json` `base_url` without `/v1` is no longer needed; the code strips it.
