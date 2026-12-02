# Accessibility Audit Routine

Contrast, focus order, target size, motion. I check contrast with a small Python script that reads the token JSON from the [[Design Tokens Pipeline]] and fails any text pair below 4.5 to 1.

Keyboard walk through every flow. Screen reader pass on the two most important screens. Reduced motion variant for anything that moves.

Findings are logged as issues in the client repo, and the summary goes into the [[Developer Handoff Protocol]] so nobody can say they did not know. #a11y
