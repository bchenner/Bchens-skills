---
name: agent-md-cleanup-protocol
description: Strip out the agent rules that were written to steer an older model (how to talk, how to think, how hard to work) and keep every rule about the project and its pipeline. Use when moving to a new model, when asked to clean up, prune or reset CLAUDE.md, AGENTS.md, GEMINI.md, memory, output styles or hooks, or when an agent feels boxed in by its own instructions.
---

# Agent.md Cleanup Protocol

Rules about how an agent should behave are patches for the model they were written for. A new model has different defaults, so an old patch now fights a problem that is gone. Cut those rules whole, and let the new model show its own defaults. Rules about the work stay.

## The test

Ask of each rule: **does it describe the work, or the worker?** Work stays. Worker goes.

| Rule | About | Verdict |
|---|---|---|
| "Create tests for your code before merging" | the work | keep |
| "The video process is script, then voice, then video" | the work | keep |
| "Never push to `master` without my yes" | the work: a permission | keep |
| "User-facing copy uses US spelling" | the work: what ships | keep |
| "Speak in ASD-STE100 format" | the worker: voice | cut |
| "Be concise, no preamble, no emoji" | the worker: voice | cut |
| "Think step by step. Double-check yourself. Don't be lazy" | the worker: effort | cut |
| "Never ask questions, just proceed" | the worker: temperament | cut |
| "Use at most 3 subagents", "stop after 150 messages" | the worker: dosage | cut |

Edge cases:

- **A mixed rule is split.** From "Write tests before merging and be extremely thorough", keep the first half in its own words.
- **What ships is work.** Style rules for the product, its docs, commits and customer text stay. Style rules for the agent's replies go.
- **A guardrail is work,** whatever its tone: permissions, money, secrets, privacy, deploys, deletion, other people's data.
- **A fact is work:** paths, commands, names, decisions, known traps.
- **A rule with a real incident behind it** ("the build broke because…") is work.

## Steps

### 1. Find every place that puts text in the agent's head

A rule cut in one file and still loaded from another is not cut. Check them all, at user and project level:

- `CLAUDE.md`, `CLAUDE.local.md`, `AGENTS.md`, `GEMINI.md`, `.cursorrules`, `.cursor/rules/`, `.windsurfrules`, `.github/copilot-instructions.md`, nested copies in subfolders, and every file they import
- output styles, agent definitions, the memory folder and its index
- `settings.json`, `settings.local.json` and their equivalents: hooks that print text or block replies, environment variables that feed those hooks
- installed skills and plugins whose job is to change behavior

Done when you have a list of files, each marked as read.

### 2. Sort

Put every rule in one of three lists: **cut**, **keep**, **ask**. Quote the rule and name its file and line. "Ask" is for rules you cannot place with the test, for whole skills and plugins, and for anything outside the scope the user gave you.

Done when every rule in every file from step 1 is in one list.

### 3. Ask once

Show the cut list and the ask list together and get one answer for all of it. Skip this step if the user already told you to go ahead and the ask list is empty.

### 4. Back up, then delete completely

Copy each file you will change to a dated folder outside the repo and outside the agent's config folder. Then delete:

- the rule, its heading if nothing is left under it, and its examples
- every duplicate of it in the other files
- what enforces it: the hook entry, the hook's script, its environment variable, its state files
- its memory file and that file's line in the index

Leave clean files: no "removed" notes, no commented-out rules, no softer replacement. Kept rules keep their exact wording.

### 5. Check

- The diff has only deletions, apart from split rules.
- A search for the key words of each cut rule finds nothing in the files from step 1.
- Settings files still parse, and no hook points at a file that is gone.
- Every rule on the keep list is still there.

### 6. Report

What was cut, by file. The close calls you kept, so the user can overrule you. Where the backup is. Add that instructions load when a session starts, so the change shows in the next one.
