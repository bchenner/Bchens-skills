# youtube-script-writer

A skill for Claude Code and other agents that writes the narration for a long YouTube video: a story, true or invented, from about 8 minutes to over 30.

You can come with a full story or only a topic. You answer a few questions, approve one page, and get a script that has already been read by three agents who did not write it.

## What happens

1. **It looks at your niche.** It finds videos from the last 30 days that got far more views than their own channel normally gets. If your topic is broad, it suggests five stories and shows the numbers behind each.
2. **It plans the story:** facts with sources, what is in and what is out, who wants what, where it turns.
3. **You approve one page:** the story in short, three openings and three titles.
4. **It writes, then has it reviewed.** One agent checks the facts and the craft. Two fresh readers hear it once and say where they got lost or would have left. It repairs what they found.
5. **You get** `narration.txt` (only the spoken words, ready for a voice actor or a voice tool) and `title-and-description.md`.

It can also **fix a script** you already have, **write in your voice** if you give it one or two of your scripts, and **read your retention graph** after the upload, so the next script starts from what your viewers did.

It does not write Shorts, how-to videos, scene lists or image prompts.

## Use it

> Write me a script for a long animated video about wilderness survival.

> Here is my script. Where will people leave?

> My video is up. Here is the retention graph.

## Good to know

- The niche research opens about four public YouTube search pages and a dozen channel feeds. It needs no key and installs nothing. YouTube's terms restrict automated reading of its site, so if you would rather not, say "skip the YouTube research" and paste what you see yourself.
- The review starts three more agents, so a script uses more of your plan than a normal chat.
- In a true story it never invents events, and it never puts invented words in the mouth of someone who is alive or died recently.

## Install

```sh
npx skills add bchenner/Bchens-skills --skill youtube-script-writer --global
```

For the thumbnails, see [youtube-thumbnail-maker](../youtube-thumbnail-maker).

## License

MIT
