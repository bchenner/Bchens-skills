---
name: youtube-thumbnail-maker
description: Make three different YouTube thumbnails for a long video, ready for YouTube's own A/B test. Starts from a frame of the video, the creator's own picture or an image tool they have, then crops, lights and adds the words in code, and checks each one at phone size. Use when someone wants a thumbnail for a YouTube video, new thumbnail ideas, or a weak thumbnail replaced.
---

# YouTube thumbnail maker

A thumbnail is a promise seen for half a second at the size of a stamp. You make three, each with a different promise, and YouTube's test shows which one the viewers want.

**Nobody can pick the winner by looking.** In a blind test on 211 pairs of real story-video thumbnails, a hit and a flop from the same channel each time, AI agents found the hit about half the time, with or without rules for good thumbnails. So your job is three that are well made, true and really different. Never tell the creator that one of them will win.

This is for long videos (16:9).

## 1. Know the promise

Read what they gave you: a script, a title, a `title-and-description.md`, or one line about the video. Write down:

- **The question** the video answers near its end.
- **The title.** With no title yet, write one yourself and say so.
- **What is really in the video:** people, places, things, numbers, moments. The thumbnail shows only these.
- **The look of the video:** its colors, how its people are drawn, the main person's clothes and hair.

Make a `thumbnails/` folder beside the script and work there.

## 2. See the neighbours

The thumbnail will sit in a row with others, so look at the row. Follow [references/niche-row.md](references/niche-row.md): save about nine thumbnails of videos that do well in this niche right now, and look at them on one sheet. Write in `thumbnails/ideas.md`:

- **the kind of picture they use:** photo, painted scene, cartoon figure; how finished it looks; how close; how many words
- **the situations they show**

Match the first: yours must look as finished as its neighbours, or it reads as amateur work. Bring your own situation, and never copy a picture, a character or a line of text.

## 3. Ten ideas, then three

Write at least ten ideas in `ideas.md`, one sentence each: what the viewer sees, and the question it puts in their head. Take them from different places: the worst moment, the odd object, the size of the danger, the choice, the thing that is missing, the moment just before.

Keep three that differ in **subject** and in **question**. The same scene from three sides is one idea, and a test between three versions of one idea teaches nothing. For each finalist, check:

- **One focal point.** The eye lands in one place, and everything else points at it.
- **Three things at most:** for example a person, an object, a word.
- **The moment before the answer.** It opens the question and keeps the result back.
- **It adds to the title.** Cover the title: does the picture say something new? Together they make one sentence.
- **True, and no stronger than the video.** An animal that only stares in the story does not roar here. Viewers who feel tricked leave early, and watch time decides the test. Write a **truth check** in `ideas.md`: for each finalist, the line of the script it comes from, and everything in the picture that you had to invent, such as the main person's looks.

## 4. Get the pictures

Follow [references/picture.md](references/picture.md). The picture decides how good the thumbnail can look, so take the best source they have, in this order:

1. a frame of the video
2. a picture of their own
3. an image tool you can use here, after they said yes to the cost
4. an image app they use themselves, with prompts from you
5. a flat illustration drawn in code, when they want that or nothing else is possible

Tell them in one message which source you will use for the three ideas, and what you need from them. Then wait. With frames or pictures already in the folder, go on without asking.

The first time, read [references/example.md](references/example.md), one whole set from idea to result.

Build each thumbnail on its picture: copy [templates/picture.html](templates/picture.html) to `thumbnails/thumb-1.html` (then 2 and 3), and follow "Building the thumbnail on the picture" in [references/picture.md](references/picture.md): crop, join, clean, lift, enlarge, recolor, words. ([templates/thumbnail.html](templates/thumbnail.html) is the empty page for drawing in code.) Render with the command in [references/render.md](references/render.md), look at it, fix the worst thing, render again. Expect three or four rounds. When the picture itself is weak, get another picture. Light and text do not save it.

## 5. Check at the size people see

Render the check sheet ([references/render.md](references/render.md)). It shows each thumbnail large, at 168 pixels wide, in gray, with the time stamp drawn over the corner, and in the row with its neighbours. Go through every line:

- At full size, is every face clean: open eyes, no spots, no cut edge around the head?
- At 168 pixels, can you say what it is in one second?
- In gray, does the subject still stand apart from what is behind it?
- Can you read every word at 168 pixels? Letters are at least an eighth of the height.
- Is the lower right corner free (a fifth of the width, a sixth of the height)?
- In the row, does yours look as finished as the others?
- Can you name every object in the picture without knowing the story?
- Side by side, are they three ideas?

Then, if you can start another agent, give it only the three small pictures and ask: "What do you see, and what do you want to know?" When its answer is not your idea, change the picture. This shows whether people understand it. It does not show whether they will click.

Done when all three pass every line. Fix or replace one that does not; a weak third is worse than a new idea.

## 6. Show them

Save the finals at 3840 x 2160 as `thumb-1.png`, `thumb-2.png`, `thumb-3.png`. Show the pictures themselves in the chat if you can, and give the paths. For each: the idea in one line, the question it asks, and the title that goes with it. Say which one you would upload first, and that this is a guess.

Ask what they dislike about each one: the idea or the picture. Offer to swap any of them for another idea from the list, or to change one. Then repeat steps 4 and 5 for that one.

## 7. Let the viewers decide

This is the step that finds the winner, so do not let them skip it. Tell them how to test all three:

1. On a computer, open the video's details in YouTube Studio, and under Thumbnail choose the A/B test. It takes up to three thumbnails. The account needs YouTube's advanced features turned on. Upload your first choice first: with no clear winner, YouTube keeps that one.
2. YouTube shows them to different viewers and picks by **watch time**, not by clicks. It can take up to two weeks.
3. Upload all three at full size (YouTube takes files up to 50 MB). If one is under 1280 x 720, YouTube shows all of them in low quality.

Ask them to come back with the winner. Write it in `ideas.md` with the losers, because the next video starts from what this one learned.
