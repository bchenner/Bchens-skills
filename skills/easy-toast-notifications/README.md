# Easy Toast Notifications

A Claude Code skill that shows a desktop toast and plays a sound each time Claude ends its turn, so you can work in another window and come back when Claude is done.

- **Title:** the project folder. **Text:** the Claude tab's name (your renamed tab, or Claude Code's generated title).
- **Stays on screen** for 10 seconds by default, 1 to 60 seconds if you change it.
- **Sound:** any `.wav` you pick. It plays even when Do Not Disturb mutes toast sounds.
- **Turn it on or off by asking Claude.** Nothing changes until you do: installing the skill never edits your settings by itself.
- Runs in the background, so Claude never waits for it. Nothing to install on Windows.

## Install

Pick one:

```bash
# As a skill
npx skills add bchenner/Bchens-skills --skill easy-toast-notifications --global
```

```text
# As a plugin, inside Claude Code
/plugin marketplace add bchenner/Bchens-skills
/plugin install easy-toast-notifications@bchens-skills
```

Then ask Claude: **"turn on toast notifications"**. Claude turns them on and sends a test toast.

## Use

Ask Claude in plain words, or run the script yourself:

| Ask Claude | Or run |
|---|---|
| Turn on toast notifications | `node scripts/notify.mjs on` |
| Turn them off | `node scripts/notify.mjs off` |
| Are toast notifications on? | `node scripts/notify.mjs status` |
| Send a test toast | `node scripts/notify.mjs test` |
| Show it for 15 seconds | `node scripts/notify.mjs set seconds=15` |
| Use the tada sound | `node scripts/notify.mjs set "sound=C:\Windows\Media\tada.wav"` |

Run the scripts from the skill's folder. Without Node, [SKILL.md](SKILL.md) has the steps to set it up by hand.

## How it works

`on` adds one `Stop` hook to `~/.claude/settings.json` and copies the hook scripts to `~/.claude/hooks/turn-notify/`. It changes nothing else, keeps a backup of your settings as `settings.json.turn-notify.bak`, and never adds a second hook when you run it again. `off` removes only that hook.

At the end of each turn the hook reads the project folder and the session's transcript for the tab's name, then hands the toast to a hidden helper and exits. The helper shows the toast, plays the sound, hides the toast when the time is up and writes each step to `~/.claude/hooks/turn-notify/notify.log`.

| Platform | Toast | Sound | Status |
|---|---|---|---|
| Windows 10 and 11 | Windows PowerShell toast | `.wav` through Windows PowerShell | Tested |
| macOS | `osascript` banner (macOS sets how long it stays) | `afplay` | Untested |
| Linux | `notify-send` | `paplay` or `aplay` | Untested |

## Troubleshooting

- **No toast on Windows:** Settings > System > Notifications: turn on notifications and "Windows PowerShell". Do Not Disturb sends toasts straight to the notification center.
- **No sound:** read `~/.claude/hooks/turn-notify/notify.log`. Each turn writes "toast shown", then "sound played" or "sound failed" with the reason. If it says "sound played" and you heard nothing, check the volume mixer for Windows PowerShell.
- **No log lines after a turn:** the hook did not run. Ask Claude whether toast notifications are on, and check that `~/.claude/settings.json` is valid JSON.

## Uninstall

Ask Claude to turn toast notifications off, then delete the skill folder (or `/plugin uninstall easy-toast-notifications`) and `~/.claude/hooks/turn-notify/`.

## License

MIT
