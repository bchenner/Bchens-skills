---
name: easy-toast-notifications
description: Turn Claude Code's end-of-turn toast notification on or off, test it, change its sound or how long it shows, or set it up on a new machine. The notification is a desktop toast plus a sound each time Claude ends its turn, titled with the project folder and showing the Claude tab's name. Use when the user asks to enable, disable, toggle, mute, unmute, test, fix, install or share turn-end (Stop hook) toasts, notifications or sounds.
---

# Easy toast notifications

A global `Stop` hook in `~/.claude/settings.json`. Each time Claude ends its turn, in any project:

- **Toast:** title = the project folder, text = the Claude tab's name (a renamed tab's name, else Claude Code's generated title). It shows for 10 seconds by default.
- **Sound:** a `.wav` file (Windows default: `Windows Notify Calendar`). It plays even when Do Not Disturb mutes toast sounds.
- The hook runs in the background (`async`) and hands the work to a hidden helper, so Claude never waits for it.

Windows is the main platform (toast through Windows PowerShell, nothing to install). macOS (`osascript`, `afplay`) and Linux (`notify-send`, `paplay`) are supported by `hooks/notify.sh`; on macOS the system decides how long a banner stays.

## Commands

Run the control script with Node, from this skill's base directory (shown when the skill loads):

```bash
node "<base directory>/scripts/notify.mjs" <command>
```

| User asks | Command |
|---|---|
| Turn on, set up, install, fix after an update | `on` |
| Turn off, mute, stop the notifications | `off` |
| Is it on? What sound? | `status` |
| Show one now | `test` |
| Change how long it shows (1 to 60 s) | `set seconds=15` |
| Change the sound | `set "sound=C:\Windows\Media\tada.wav"` |

- `on` copies the hook scripts to `~/.claude/hooks/turn-notify/`, writes `config.json` there with defaults if it is missing, and adds one `Stop` hook to `~/.claude/settings.json`. It is safe to run again: it replaces its own hook and never adds a second one.
- `off` removes only this skill's `Stop` hook. Other hooks and settings stay as they are.
- Before each write, the old settings file is copied to `settings.json.turn-notify.bak`.
- After `on` or `off`, run `status` and tell the user the result in one or two lines. After `on`, run `test` too.

Running sessions pick up the change at their next turn. If one does not, the user restarts that session.

## Set it up for a new user

1. Get the skill, one of two ways:
   - `npx skills add bchenner/Bchens-skills --skill easy-toast-notifications --global`
   - In Claude Code: `/plugin marketplace add bchenner/Bchens-skills`, then `/plugin install easy-toast-notifications@bchens-skills`
2. In Claude Code, ask to turn on toast notifications. Claude runs `on`, then `test`.

The skill does nothing until `on` runs: installing it never changes the settings by itself.

## When Node is not available

Do the same by hand:

1. Copy `hooks/notify.ps1` and `hooks/worker.ps1` (Windows) or `hooks/notify.sh` (macOS, Linux) to `~/.claude/hooks/turn-notify/`.
2. Read `~/.claude/settings.json`, then add this entry under `hooks.Stop` with the Edit tool, keeping every other key. Use the user's real home path, with forward slashes on Windows:

```json
{ "hooks": [{ "type": "command", "async": true,
  "command": "powershell.exe -NoProfile -ExecutionPolicy Bypass -File \"C:/Users/<user>/.claude/hooks/turn-notify/notify.ps1\" 2>/dev/null || true" }] }
```

On macOS or Linux the command is `bash "/home/<user>/.claude/hooks/turn-notify/notify.sh" 2>/dev/null || true`. To turn it off by hand, remove that entry.

## Troubleshooting

- **No toast on Windows:** Settings > System > Notifications: Notifications on, and "Windows PowerShell" on. Do Not Disturb keeps toasts in the notification center.
- **No sound:** read `~/.claude/hooks/turn-notify/notify.log`. Each turn writes "toast shown", then "sound played" or "sound failed" with the reason, then "toast hidden". With "sound played" but nothing heard, check the volume mixer for Windows PowerShell and the output device.
- **No log lines at all after a turn:** the hook did not run. Run `status`; if it is on, check that `settings.json` is valid JSON.
