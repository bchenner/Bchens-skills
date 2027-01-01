# youtube-thumbnail-maker

A skill for Claude Code and other agents that makes three different thumbnails for a long YouTube video, ready for YouTube's own A/B test.

## What happens

1. **It reads your script or your idea** and finds the question the video answers.
2. **It looks at the thumbnails that do well in your niche right now,** so yours looks as finished as they do.
3. **It writes ten or more ideas and makes three,** each a different picture with a different question. The picture comes from your video, from a file of yours, or from an image tool you have. It asks before it spends anything.
4. **It checks each one** at phone size, in gray, and in a row with its neighbours, and keeps fixing it.
5. **You get three PNGs** at 3840 x 2160 and the steps for YouTube's A/B test, which finds the winner. Nobody can pick it by looking, and the skill does not pretend to.

A frame from your video or a picture of your character gives the best result. With no picture and no image tool, it writes prompts for the image app you use, or draws a flat illustration in code for free.

## Use it

> Make thumbnails for the script in this folder.

> I need a thumbnail for my video "Fourteen Nights on the Ice". Here is a frame from it.

## Good to know

- An image tool can cost money. Drawing in code is free, and it always looks like a flat illustration.
- It needs Chrome, Edge or Brave on the computer. Windows already has Edge.
- To see the niche it opens one or two public YouTube search pages. YouTube's terms restrict automated reading of its site. If you would rather not, give it a screenshot of the search page.

## Install

```sh
npx skills add bchenner/Bchens-skills --skill youtube-thumbnail-maker --global
```

For the script, see [youtube-script-writer](../youtube-script-writer).

## License

MIT
