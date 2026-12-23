# session-handoff

A [Claude Code](https://claude.com/claude-code) skill that produces a structured
end-of-session handoff in chat, so you can `/clear` and a fresh agent picks up
exactly where the last one stopped.

The handoff is written for a future instance of the agent, not for a human
stakeholder: decisions locked, what shipped, key files (absolute paths), running
state (background shell IDs, dev servers, worktrees), verification commands, and
open questions — always the same fixed template, so nothing load-bearing gets
dropped between sessions.

## When it triggers

Say "session handoff", "wrap up session", "hand off", "handoff summary", or
anything near-equivalent. It also fires proactively when you mention you're
about to `/clear` without having run it.

## What it does and doesn't do

- **Chat output only.** It never writes the handoff to a file and never updates
  memory — you paste it into the next session (or just continue in the same
  window after `/clear` with it in your clipboard).
- **No filesystem audits.** It synthesizes the current session only — no
  `git log`, no glob sweeps. If the agent didn't touch it this session, it's
  not in the handoff.
- **Fixed structure, every time.** Empty sections say "none" instead of being
  omitted; background process IDs always come with their kill command.

## Install

```sh
npx skills add bchenner/Bchens-skills --skill session-handoff --global
```

Then start a session and say "session handoff" whenever you're wrapping up.

## License

MIT
