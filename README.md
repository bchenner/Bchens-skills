# Bchen's skills

Skills for Claude Code and other agents that read `SKILL.md`.

| Skill | What it does |
|---|---|
| [agent-md-cleanup-protocol](skills/agent-md-cleanup-protocol) | Strip out agent rules written for an older model; keep everything about the project. |
| [file-structure-audit](skills/file-structure-audit) | Audit where a repo's rules live and overhaul it so agents follow them. |
| [session-handoff](skills/session-handoff) | End a session with a summary a fresh agent can continue from. |
| [easy-toast-notifications](skills/easy-toast-notifications) | A desktop toast and a sound each time Claude ends its turn. |
| [ui-ux-audit](skills/ui-ux-audit) | Audit every page and control of a web app, then write and enforce its UX standard. |
| [book-to-framework](skills/book-to-framework) | Turn books into tested rules and checklists for a project. |
| [tutorial-to-curriculum](skills/tutorial-to-curriculum) | Turn a YouTube tutorial or playlist into a training manual with tests. |
| [youtube-script-writer](skills/youtube-script-writer) | Write the narration for a long YouTube story, from niche research to a reviewed script. |
| [youtube-thumbnail-maker](skills/youtube-thumbnail-maker) | Make three different YouTube thumbnails for an A/B test, checked at phone size. |
| [creator-scanner](skills/creator-scanner) | Break down a TikTok or Instagram creator's most viral videos. |
| [gsheets](skills/gsheets) | Read, write and format Google Sheets with a service account. |
| [oat-refresh](skills/oat-refresh) | Sync a TikTok creator roster sheet into a dashboard and scrape new videos. |
| [social-autopost](skills/social-autopost) | Post finished videos to YouTube, TikTok, Instagram and Facebook through the browser, one or a whole posting plan. |

## Install

One skill, for all your projects:

```bash
npx skills add bchenner/Bchens-skills --skill agent-md-cleanup-protocol --global
```

Leave out `--skill` to pick from a list. Or as a plugin, inside Claude Code:

```text
/plugin install agent-md-cleanup-protocol --marketplace bchenner/Bchens-skills
```

By hand: copy a folder from `skills/` to `~/.claude/skills/`. Some skills need more (Python packages, a key): see the README or `SKILL.md` in the folder.

## License

MIT
