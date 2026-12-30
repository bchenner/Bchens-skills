# YouTube autopost

A skill for Claude Code and other agents that puts finished videos on your YouTube channel. You hand over the files, the agent works in YouTube Studio in a browser you can watch, and you get the links back.

- **One video or a plan:** "post this now", or "one a day at 6 pm from Monday". YouTube publishes scheduled videos by itself, so your computer can be off.
- **Title, description, tags, thumbnail:** yours, or written from what is in the video.
- **You stay in charge:** you sign in yourself, the first upload on a channel is private, and nothing goes public before your yes. After that, one yes can cover a whole plan.
- **Checked:** it looks at the channel after each upload and catches a wrong visibility or time.

It does not make videos. Make them in [PatchWork](https://www.patchworkvideo.com/) or anywhere else, export, and pass the file.

## Read this first

YouTube's [Terms](https://www.youtube.com/t/terms) do not allow access "using any automated means" without written permission. An agent that clicks for you can fall under that, and YouTube can limit or close a channel. For steady or unattended posting, many videos a day, or a channel you cannot risk, use the [official API](platforms/youtube.md#the-official-api). Since November 2026 it can post public videos without an audit. This skill does not include an API uploader.

## Install

```bash
npx skills add bchenner/Bchens-skills --skill youtube-autopost --global
```

You need Node 18+ and an agent with a browser: [T3 Code](https://t3.codes) (its shared browser is the main way) or Claude in Chrome. `ffprobe` (part of [FFmpeg](https://ffmpeg.org/)) is optional: with it, length, shape and broken exports are checked before the upload.

## Use

```text
/youtube-autopost my-video.mp4, channel @myhandle, private first
/youtube-autopost all videos in D:\exports, one a day at 18:00 from Monday
```

The agent asks what it cannot know: is it made for kids, does it have realistic AI content, is it paid promotion. It answers YouTube's questions with that.

## What is tested

| Part | Status |
|---|---|
| Plan, approvals, limits, time zones, no double uploads | Tested (`node scripts/selftest.mjs`) |
| The whole loop in T3 Code's browser, on the practice page | Tested, Windows |
| One private upload on a real channel in T3 Code's browser: title, description, thumbnail, tag, the three answers, and the check afterwards | Tested once, 2026-12-31, already signed in |
| Scheduled and public videos, changing a video that is up, and big files on a real channel | **Not tested yet** |
| Claude in Chrome | **Not tested yet** |

Try it without an account: ask the agent to do a practice run.

## Files

- `SKILL.md`: the steps and the rules
- `platforms/youtube.md`: YouTube's screens, rules, numbers and API, with sources. TikTok can be added next to it
- `scripts/plan.mjs`: the posting plan. No network, no login
- `scripts/practice.mjs`, `fixtures/practice.html`: the practice page
- `scripts/selftest.mjs`: the tests

The upload history (channel names, links, dates) stays in `~/.youtube-autopost/` on your computer.

## License

MIT
