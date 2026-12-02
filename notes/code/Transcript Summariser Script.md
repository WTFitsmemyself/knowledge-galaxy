# Transcript Summariser Script

A Python command line tool: takes an audio file, transcribes it locally with Whisper, then asks an LLM for pains, goals, objections and three verbatim quotes. Output is markdown that drops into the client folder.

Used after every [[Discovery Call Script]] and each interview in the [[User Research Sprint]]. Saves about an hour per call.

Keys live in environment variables, never in the repo, as described in [[Secrets and Environment Hygiene]]. Built with the habits from [[Python Project Skeleton]].
