# Screenshot Diff Tool

Playwright opens the staging site at three viewport widths, takes screenshots and compares them to exported Figma frames with a pixel diff. Anything above two percent difference is flagged in an HTML report.

It is the fastest way to prove that the build drifted from the design. I run it in the QA step of the [[Developer Handoff Protocol]] and nightly through [[GitHub Actions for Solo Projects]].

Written in Python from the [[Python Project Skeleton]]. #python #qa
