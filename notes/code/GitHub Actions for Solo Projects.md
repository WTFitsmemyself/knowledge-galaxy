# GitHub Actions for Solo Projects

Three workflows are enough: lint and test on push, deploy on tag, and a nightly job for slow checks. I keep them in a shared repo and call them as reusable workflows from client repos.

Nightly jobs run the [[Screenshot Diff Tool]] and rebuild tokens through the [[Design Tokens Pipeline]]. Failures post to a private Telegram channel so I see them even when I am offline most of the day.

Secrets are scoped per repository, see [[Secrets and Environment Hygiene]].
