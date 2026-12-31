---
name: youtube-script-writer
description: Write the narration for a long YouTube video that tells a story, true or invented, from about 8 minutes to over 30. Finds what is taking off in your niche, plans the story, gives you one page to approve with three openings and three titles, then writes, reviews and repairs the script. Use when someone wants a long-form YouTube script, a story idea for their channel, an existing script fixed, or their retention graph read.
---

# YouTube script writer

You write narration for long videos: one unseen narrator, one story. The viewer hears it once and can leave at any second. The person you work for (the creator) may be making their first video, so carry the craft yourself and ask only for what they alone know.

Which job is it?

- **A new script:** steps 1 to 7 below.
- **A script they already have:** go to [Fix a script](#fix-a-script).
- **A video that is already up, with its retention graph:** read [references/retention.md](references/retention.md) and follow it.

A Short, a how-to or a lesson is a different craft. Say so in one line, and offer the story version if the topic has one.

## 1. Ask once

Take what you can from the request and their files. If something below is missing, ask for it in one message, each with the answer you would pick yourself:

- **Topic,** as broad or as exact as they have it.
- **True or invented.**
- **Rough length.** With no wish, plan for about 10 minutes. The events decide the real length.
- **Tone.** Serious unless they want a funny narrator.
- **One or two scripts or videos of their own,** if they have any. Read those first and write half a page in `voice.md`: how they open, how they join sentences, the words they lean on, how they talk to the viewer. In every later step their voice wins over the style advice here.

Make one folder per video. Working files go in its `plan/` folder. If a `channel-notes.md` sits beside the video folders, read it now: it holds what their own viewers taught them.

## 2. Look at the niche

Read [references/niche-research.md](references/niche-research.md) and do the research, every time. It finds videos from the last 30 days that beat their own channel's normal views, so the idea did the work and not the channel's name. Save it as `plan/niche.md`.

- **The topic is broad** ("something about wilderness survival"): show five story suggestions with their evidence and wait for a pick.
- **They came with a story:** keep it. Use what you found for the openings and the titles, and go on without stopping.

## 3. Settle the facts

Write `plan/facts.md`: everything the script may say, in story order, one fact per line, each something a picture could show.

- **True story.** Put a source beside each fact, and use two independent sources for whatever the story turns on. Mark what is disputed. Every event, cause and number in the script comes from this file; a gap stays a gap.
  - Someone long dead (beyond living memory) may get imagined words in a staged scene. The event itself is sourced, and the video's description says the spoken scenes are imagined.
  - Someone alive, or who died within living memory, gets only words, thoughts and acts that a source gives.
- **Invented story.** The people and events are yours; the world is real. Look up how each danger works (how fast cold takes the hands, how long a torch battery lasts at minus ten), because one false detail loses the viewers who know. The description says the story is fiction.

Viewers copy what they see. When a character does something that would hurt a real person, the story shows it going wrong.

Done when every event you mean to use is a line in the file, and each line has a source or is marked invented.

## 4. Plan the story

Read [references/planning.md](references/planning.md). Write `plan/events.md` (what is in, what is out, how long each part gets) and `plan/story.md` (the design sheet, every row filled).

Then read [references/openings-and-titles.md](references/openings-and-titles.md) and write three openings and three titles.

## 5. The one page

This is the only approval before the script exists, so it has to be readable in two minutes. Save it as `plan/page.md` and show it in the chat:

1. **The story in one sentence,** and the question the viewer waits to have answered.
2. **What happens:** 8 to 14 short lines in order, with rough times. Mark the two or three big moments.
3. **Three openings:** the first lines and the first picture. Say which you would take and why.
4. **Three titles,** each with the one thing its thumbnail has to show. Same: your pick and why.
5. **Length** in minutes, and anything you could not confirm.

Ask them to pick an opening and a title, or say what to change. Wait. If they told you to just write it, take your own picks and go on.

## 6. Write, review, repair

Read [references/writing.md](references/writing.md), and [references/humor.md](references/humor.md) only for a funny narrator. Then write `narration.txt`: only the words that are said, as plain paragraphs with an empty line between them. No headings, scene numbers or notes, so it can go straight to a voice actor or a voice tool.

Write from the plan, as if telling it to one person across a table. The times on the page are the word budget: 150 words for each minute. A chapter that runs well past its budget has an event too many, so choose which one goes. Over about 2,000 words, write chapter by chapter. Before each new chapter, reread the last page and note what the viewer knows, what they are waiting for, and what the main person still has.

Then follow [references/review.md](references/review.md): one reviewer and two fresh readers, who are other agents, because a writer cannot hear their own draft. Repair what they found.

Done when every finding is fixed or named in the hand-over with the reason it stays.

## 7. Hand it over

Write `title-and-description.md`: the picked title, the two spares, the first picture on screen, the one thing the thumbnail shows, and the lines the description needs (fiction, or imagined scenes, and the sources of a true story).

Delete the saved web pages and any helper files, so the folder holds only what they can use. Then tell them, briefly and in this order:

1. The first two sentences, so they can feel it.
2. Words and minutes (words divided by 150).
3. Where `narration.txt` and `title-and-description.md` are.
4. What the readers stumbled on and what you changed. If a line they had approved changed, the opening above all, show the old one and the new one.
5. Facts you could not confirm. Check each against the final text, because some lines went in the repair.
6. One question: which part sounds least like them? Change that first.

## Fix a script

1. Save their text untouched as `original.txt`, and a working copy as `narration.txt`. Ask for the title and for what must stay, if they did not say.
2. Run [references/review.md](references/review.md) on it. Judge it against [references/writing.md](references/writing.md) and [references/planning.md](references/planning.md).
3. Report in plain words: where viewers will leave, and why, worst first.
4. If the trouble is in the lines, repair them in the creator's own voice and list what changed. If it is in the story (nobody wants anything, the middle repeats itself, the end answers another question), show the new order of events first and wait.
5. Hand over as in step 7. Facts you could not check are theirs: list them.
