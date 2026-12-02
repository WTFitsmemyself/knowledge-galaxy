# Design Tokens Pipeline

Figma variables export to JSON, a Python script transforms them into CSS custom properties, a Tailwind config and a Swift file. One source, three outputs. The script is 120 lines, standard library only.

It runs in CI on every push to the tokens folder, see [[GitHub Actions for Solo Projects]]. Naming rule: category, role, scale, for example color-text-muted.

Consumers: [[Figma Component Library]], [[Accessibility Audit Routine]] and the [[Developer Handoff Protocol]]. #python #tokens
