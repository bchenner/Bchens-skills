# Where the picture comes from

One picture for each of the three ideas, saved in `thumbnails/` as `hero-1.png`, `hero-2.png`, `hero-3.png`.

## 1. A frame of the video

The best source: it is true, and the first seconds of the video will look like the thumbnail.

If the video file is there and `ffmpeg` is installed, put one frame every 12 seconds on sheets of 36 and look at the sheets. A half-hour video gives five sheets and takes seconds, because this reads only the keyframes:

```bash
ffmpeg -v error -skip_frame nokey -i video.mp4 -an -vf "fps=1/12,scale=320:-1,tile=6x6" frames-%02d.jpg
```

The time of a picture is about 12 x (36 x sheets before it + pictures before it on its sheet) seconds. Around each moment you like, look closer, one frame every half second for 12 seconds, then save the best one at full size:

```bash
ffmpeg -v error -ss 246 -i video.mp4 -t 12 -an -vf "fps=2,scale=320:-1,tile=6x4" close-1.jpg
ffmpeg -v error -ss 252.5 -i video.mp4 -frames:v 1 hero-1.png
```

Choose frames for the idea, not for beauty. When no single frame shows it, join two. Both come from the video, so they fit together. With a real person, join only shots of the same scene. Delete the sheets when you are done.

**Look at every face at full size before you build.** A frame freezes what was moving: a half-closed eye, a blurred hand, raindrops that look like white spots on a cheek. Step a few frames forward or back to a clean one. What stays on a drawn face, clean in code. For a real person, take another frame.

Without `ffmpeg`, ask them for screenshots of the moments you name. A frame often needs more than a crop: bigger subject, darker ground, one light.

## 2. A picture of their own

A character sheet, a photo, a drawing. Use the largest version. Leave a real person as they are: do not change the face, body or clothes, and do not put them into a scene they were never in.

## 3. An image tool here

Look at the tools you have. If one of them makes images, tell them its name, that you need three pictures to start with, and what that costs if the tool can say so. **Wait for a yes, because it is their money.** Make one picture for each idea, look at all three, and ask again before you make more than three extra ones.

If the video has a character, give the tool a frame or the character sheet as a reference, so it is the same person.

## 4. Their own image app

Write one prompt for each idea in `thumbnails/prompts.md`. They make the pictures in the app they like, save them in the folder, and tell you. Go on with the row, the words and the layout while you wait.

## 5. Drawn in code

For flat, simple pictures, or when they want no image tool. Tell them before you start that it will look like a flat illustration, and ask if that fits their video. Then follow [drawing.md](drawing.md) from the start. Expect four to eight rounds for each one. At each round, name the one thing that looks most computer-made, and redraw its shape.

## A prompt that gives a thumbnail

Write it as a description of one finished picture, 60 to 120 words:

- **What is happening, to whom,** in the first sentence.
- **How close.** The subject fills a third of the picture or more. Say where it stands: left third, right third.
- **The kind of picture:** the one the video uses. With no video yet, the kind the niche row uses. Name what it looks like ("painted scene with rough brush marks", "photo from a wildlife film"), and no living artist, studio or channel.
- **One light:** where it comes from and its color, and what stays dark.
- **An empty, quiet area** where the word will go.
- 16:9 at the largest size the tool has, best 3840 x 2160. A picture of 1280 x 720 goes soft in the final. **No text or letters in the picture.** You add the words in code, where they stay sharp.
- **The same person in all three.** Repeat hair, hat and clothes in every prompt, also when only a hand or a sleeve shows. The tool invents what you leave out.
- **Animals, machines and tools by their marks,** not only by name: "black bear with cinnamon fur, no shoulder hump, straight face, tall ears". The name alone often gives a more famous relative.
- **The thing that raises the question is big.** Something small in the distance disappears at 168 pixels. Ask for it closer or larger than it would really be.

[example.md](example.md) has three prompts that worked, and what each one got wrong.

Then look at the result at full size: hands, eyes, the number of legs, straps that go nowhere, things that are not in the story. Ask for a new one when something is wrong, because viewers find it.

## Building the thumbnail on the picture

Copy [../templates/picture.html](../templates/picture.html) to `thumb-1.html`, put in the picture, and work in this order. Render after each step.

1. **Crop.** Scale up and move until the subject fills a third or more and stands on a left or right third. Cut away everything that does not help the idea.
2. **Join** a second frame, if one does not show the idea.
3. **Clean** spots off drawn faces.
4. **Lift the subject.** If it sinks into the dark, brighten only that part.
5. **Enlarge the small thing** that raises the question, if it is hard to see.
6. **Recolor** what does not match the story, such as a sleeve in the wrong color. Never on a real person.
7. **Words** in the corner away from the subject, off the lower right corner.

The five fixes. Draw each mask roughly around the part, in the picture's own places. The blur hides its edge.

```html
<!-- lift: the masks and the filter go into <defs>, the <g> goes right after the picture -->
<mask id="part"><path d="M0 0H480L560 180L520 340H0Z" fill="#fff" filter="url(#wide)"/></mask>
<filter id="lift" color-interpolation-filters="sRGB"><feComponentTransfer><feFuncR type="gamma" exponent=".6" amplitude="1.1"/><feFuncG type="gamma" exponent=".62" amplitude="1.08"/><feFuncB type="gamma" exponent=".62" amplitude="1.08"/></feComponentTransfer></filter>
<g mask="url(#part)"><image href="hero-1.png" width="1280" height="720" filter="url(#lift)"/></g>

<!-- join: the second frame shows through a shape, such as a window, a door or half of the picture. Draw a frame or a dark line over the seam -->
<clipPath id="window"><path d="M640 -10H1225V405H612Z"/></clipPath>
<g clip-path="url(#window)"><image href="hero-1b.png" width="1280" height="720" transform="translate(215 -85) scale(1.08)"/></g>
<path d="M611 405H1225V-10" fill="none" stroke="#7a522f" stroke-width="22"/>

<!-- clean: the same picture moved 24 to the right, seen only on the spot, so plain skin from beside it covers it. Move it up or left where that brings plain skin -->
<filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.5"/></filter>
<mask id="spot"><circle cx="407" cy="425" r="10" fill="#fff" filter="url(#soft)"/></mask>
<g mask="url(#spot)"><g transform="translate(24 0)"><image href="hero-1.png" width="1280" height="720"/></g></g>

<!-- enlarge: the small thing sits at 228,155 and grows 2.5 times around that point. Needs a plain ground such as sky -->
<mask id="small"><ellipse cx="228" cy="155" rx="56" ry="24" fill="#fff" filter="url(#narrow)"/></mask>
<g transform="translate(228 155) scale(2.5) translate(-228 -155)"><g mask="url(#small)"><image href="hero-2.png" width="1280" height="720"/></g></g>

<!-- recolor: gray first, then the new color on top -->
<mask id="sleeve"><path d="M-20 572L150 543L245 590L288 740H-20Z" fill="#fff" filter="url(#narrow)"/></mask>
<g mask="url(#sleeve)"><g style="isolation:isolate"><image href="hero-3.png" width="1280" height="720" style="filter:grayscale(1) brightness(2.6)"/><rect y="500" width="400" height="260" fill="#b3231c" style="mix-blend-mode:multiply"/></g></g>
```

To put a person from one frame on the place from another, cut them out first: trace a mask path just inside their outline, or, if Python with OpenCV is installed, cut by color and save a `hero-1-cut.png` with a clear background. Then look at the edge at full size, because a rim of the old background shows at once.

These repair a good picture. When the pose, the anatomy or the idea is wrong, get a new picture.
