# Python Project Skeleton

Every script starts the same way: pyproject.toml, a src folder, ruff, pytest, and a Makefile with run, test and lint. I use uv for environments because it is fast on bad cafe wifi.

Rule of thumb: standard library first, one dependency only when it replaces more than fifty lines. Type hints on public functions, nothing fancy.

The skeleton is a template repo. [[Transcript Summariser Script]], [[Invoice Generator Script]] and the [[Screenshot Diff Tool]] all started from it.
