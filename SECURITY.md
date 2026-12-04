# Security

## Reporting a problem

Do not open a public issue. Use GitHub's private reporting: the **Security** tab of this repository, then **Report a vulnerability**. If that button is missing, message the owner through their GitHub profile and share details only in private.

Include what you did, what happened, and what you expected. You should get a reply within a week.

## Supported versions

Only the latest tagged version on `main` gets fixes.

## What to know about this project

- The app has no authentication and the database password is the dev default from `docker-compose.yml`. Run it on localhost only; the compose file binds Postgres to `127.0.0.1`.
- The API key lives in `config.json` or the environment. Both `config.json` and `.env` are gitignored, and `config.json` is read only on the server, never sent to the browser.
- Your questions and the matching note excerpts are sent to the model provider set in `base_url`.
- In Chrome, speech recognition sends microphone audio to Google.
- Dependencies are locked in `package-lock.json`.

If a key was ever committed, revoke it first, then report it.
