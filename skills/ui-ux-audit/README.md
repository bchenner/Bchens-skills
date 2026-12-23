# ui-ux-audit

A [Claude Code](https://claude.com/claude-code) skill that audits **every** page, button, menu, dialog and interaction of a web app, tests each finding, builds a **working demo** of the fixes (Today / Improved on the same screen), and writes the product's own **UX standard** and **UI standard** (motion is a part of the UI standard). Hooks then make later agents read and follow them.

```
/ui-ux-audit ./my-app
/ui-ux-audit ./my-app --only settings
/ui-ux-audit standards ./audit
```

## Why

Asking an agent to "review the UX" gives you a list of opinions about the screens it happened to open. This skill makes each of the usual failures fail a check:

| Problem | Check |
|---|---|
| Only some screens were looked at | A crawl presses every control, opens every menu and dialog (two levels deep), for every role, on desktop and phone; the inventory needs a verdict on every row |
| A checker's output passed for an audit | Script findings are candidates; verdicts come from pictures, code and doing the tasks |
| "Fixed" because the code looks right | Each fix has a probe that must fail on today's version and pass on the improved one |
| The "before" was a mock-up | Real captures, same state, real components |
| A demo of pictures | The demo must work: `demo-check` presses every control and fails a dead one |
| Standards nobody follows | One-page card, and a hook that refuses interface edits until it was read |
| Motion that is "excessive, clunky" | A motion standard with times, curves and moments, and a lint for CSS, utility classes and animation libraries |
| Pressing real buttons on a live system | Safe mode lets only reads leave the browser; full mode is for a throwaway copy |

## What it measures by itself

Accessible names and roles, contrast on the real background, text under 12 px, clipped text and numbers, touch target size, field labels, input types, icon-only buttons, generic labels, disabled controls without a reason, controls that look clickable and are not (and the reverse), dead clicks, time to first response, layout shift, focus visibility and order, keyboard traps, dialogs (name, focus in, Escape, focus back), menus that do not close, native confirm boxes, destructive controls next to frequent ones, primary buttons per view, nested boxes, mixed control heights, type scale, surfaces, radii, tables, images, endless animation, animation of layout, overshoot, long durations, reduced motion, sideways scroll, zoom lock, axe-core. All as candidates for a person to judge.

## The rules

`standards/rules.json`: 58 UX rules, 27 UI rules and 17 motion rules, each with why, a test and its sources (Norman, Cooper, Raskin, Tidwell, Krug, Johnson, WCAG 2.2, and lessons from real audits). Each product keeps, changes or drops each rule with a reason, and adds its own.

## Install

```bash
npx skills add bchenner/Bchens-skills --skill ui-ux-audit --global
cd ~/.claude/skills/ui-ux-audit && npm install && npx playwright install chromium
node scripts/uxa.mjs selftest      # about a minute, 58 checks
```

Needs Node 20+ and Claude Code.

## Commands

`node scripts/uxa.mjs` lists them: `init`, `login`, `scan`, `crawl`, `inventory`, `candidates`, `sheet`, `todo`, `verdict`, `probe`, `standards`, `check`, `demo`, `demo-check`, `report`, `hooks`, `lint`, `selftest`.

`demo` serves the real app on one address, today's version or the improved one on the same page and session, with a switch and a list of what changed that jumps to each fix.

## License

MIT
