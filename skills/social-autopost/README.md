# Social autopost

A skill for Claude Code and other agents that posts finished videos to your **YouTube, TikTok, Instagram and Facebook** accounts. You hand over the files, the agent works in YouTube Studio, TikTok Studio or Meta Business Suite in a browser you can watch, and you get the links back.

- **One video or a plan:** "post this now", or "one a day at 6 pm from Monday, on all four". The platforms publish scheduled videos by themselves, so your computer can be off.
- **Title, caption, tags, thumbnail:** yours, or written from what is in the video.
- **You stay in charge:** you sign in yourself, the first upload on an account is private or a draft, and nothing goes public before your yes. After that, one yes can cover a whole plan.
- **Honest labels:** it asks about AI content and paid promotion, and sets each platform's label.
- **Checked:** it looks at the account after each upload and catches a wrong visibility or time.

It does not make videos. Make them in [PatchWork](https://www.patchworkvideo.com/) or anywhere else, export, and pass the file.

## Read this first

The platforms have rules against automation, and an agent that clicks for you can fall under them. They can limit or close an account. YouTube's [Terms](https://www.youtube.com/t/terms) do not allow access "using any automated means" without written permission, and [Meta's](https://www.facebook.com/legal/terms) do not allow accessing or collecting data by automated means without permission. For steady or unattended posting, many videos a day, or an account you cannot risk, use the official API or a scheduling service that uses it:

| | Official API for your own account |
|---|---|
| [YouTube](platforms/youtube.md#the-official-api) | Yes. Since November 2026 it can post public videos without an audit |
| [Instagram, Facebook](platforms/meta.md#the-official-api) | Yes, for a professional Instagram account and for a Page |
| [TikTok](platforms/tiktok.md#the-official-api) | Hardly: without an audit only private posts, and no audit for private use |

This skill does not include an API uploader.

## Install

```bash
npx skills add bchenner/Bchens-skills --skill social-autopost --global
```

You need Node 18+ and an agent with a browser: [T3 Code](https://t3.codes) (its shared browser is the main way) or Claude in Chrome. `ffprobe` (part of [FFmpeg](https://ffmpeg.org/)) is optional: with it, length, shape and broken exports are checked before the upload.

Instagram needs a professional account (free) that is connected in Meta Business Suite. Facebook needs a Page.

## Use

```text
/social-autopost my-video.mp4, YouTube @myhandle, private first
/social-autopost all videos in D:\exports, TikTok and Instagram @myhandle, one a day at 18:00 from Monday
```

The agent asks what it cannot know, for example whether the video has realistic AI content or is paid promotion.

## What is tested

| Part | YouTube | TikTok | Instagram | Facebook |
|---|---|---|---|---|
| Plan, approvals, limits, time zones, no double uploads (`node scripts/selftest.mjs`) | Yes | Yes | Yes | Yes |
| The whole loop in T3 Code's browser, on the practice pages (Windows) | Yes | Yes | Yes | Same page as Instagram, not run on its own |
| A private or draft upload on a real account | Once, 2026-12-31 | **Not yet** | **Not yet** | **Not yet** |
| Scheduled and public videos on a real account | **Not yet** | **Not yet** | **Not yet** | **Not yet** |
| Claude in Chrome | **Not yet** | **Not yet** | **Not yet** | **Not yet** |

The TikTok and Meta guides are written from the platforms' help pages. Their real screens can look different, so stay with the agent on the first run.

Try it without an account: ask the agent to do a practice run.

## Files

- `SKILL.md`: the steps and the rules
- `platforms/`: `youtube.md`, `tiktok.md`, `meta.md` (Instagram and Facebook). Screens, rules, numbers and API, with sources
- `scripts/plan.mjs`: the posting plan. No network, no login
- `scripts/practice.mjs`, `fixtures/`: the practice pages
- `scripts/selftest.mjs`: the tests

The upload history (account names, links, dates) stays in `~/.social-autopost/` on your computer.

## License

MIT
