# Security

## Reporting a problem

Do not open a public issue. Use GitHub's private reporting: the **Security** tab of this repository, then **Report a vulnerability**. If that button is missing, message the owner through their GitHub profile and share details only in private.

Include what you did, what happened, and what you expected. You should get a reply within a week.

## Supported versions

Only the latest tagged version on `main` gets fixes.

## What to know about this project

- The server binds to `127.0.0.1` only and has no authentication. Do not expose port 4700 to a network.
- The API key lives in `config.json` or the environment. Both `config.json` and `.env` are gitignored, and `config.json` sits outside `viewer/`, so the browser cannot fetch it.
- Your questions and the matching note excerpts are sent to the model provider set in `base_url`.
- In Chrome, speech recognition sends microphone audio to Google.
- The page loads `three` and `3d-force-graph` from jsDelivr at pinned versions.

If a key was ever committed, revoke it first, then report it.
