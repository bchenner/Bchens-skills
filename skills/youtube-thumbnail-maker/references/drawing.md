# Drawing a thumbnail in code

Two uses. **With a picture** from [picture.md](picture.md), read parts 1, 3, 7, 8 and 9: composing, light, words, placing a picture, finishing. **With no picture,** read all of it and draw everything.

The page is 1280 x 720. SVG does most of the work: paths, gradients, blurs, masks, blend modes. CSS and a canvas are fine too. Set any random number from a fixed seed, so the picture stays the same at every render.

What makes code art look cheap is thin lines, flat even light, stock circles and boxes, and many small things. What makes it look made is one light, big shapes, and few edges that matter.

## 1. Compose in three values

Before any detail, block the picture in dark, middle and light, as five or six big shapes. Render it. If the idea does not read now, no detail will save it.

- **The subject fills a third of the picture or more.** Go closer than feels right, and let the frame cut into it. When the idea is a tiny person in a huge place, the place is the subject, and the person sits against the brightest or emptiest spot in it.
- **Put the subject on a left or right third,** with room on the side it looks or moves toward. That room is where a word can go.
- **Light against dark.** The darkest dark touches the lightest light at the focal point, and nowhere else.
- **Lines lead in.** Ridges, tracks, beams, glances and ropes all run toward the focal point.
- Keep the lower right corner empty of anything that matters: the time stamp covers a fifth of the width and a sixth of the height there. Keep faces and words 40 px away from every edge.

## 2. One way of drawing

Choose how the picture is drawn before you draw it, write it in `ideas.md`, and draw every single thing that way.

- **Cut shapes,** the safe choice. Each thing is a flat base color, one darker shape on its shadow side and one lighter shape where the light hits, all with clean edges. Detail is a few strong marks: a seam, a buckle, three claws. It looks like a printed poster, and it holds up at any size.
- **Soft paint.** Large shapes with slow gradients, a few hard edges only at the focal point, haze between the planes.
- **The look of their video,** when you can see a frame of it.

Two things give code away at once:

- **Swollen forms.** Shapes blown up with emboss, bump light, shiny highlights or a dark rim all around look like an old computer game. Cloth turns into cushions, hands into balls, arms into tubes. Give a form its volume with the edge of its shadow shape.
- **Texture everywhere.** Knitting, fur, leather and rock side by side all shout. One surface in the picture may have texture, the one the picture is about. The rest stays plain.

A flat black silhouette next to a shaded figure looks like a collage. Far things are simpler and paler, in the same way of drawing.

## 3. One light

Decide where the light is and draw everything from that.

- **The light has a color, and the shadow has the opposite one.** A warm lamp in blue night, a cold window in a brown room. Two or three strong colors in all, and grays that lean toward them.
- **Rim light** separates a dark figure from a dark ground. Draw the shape in the light's color, then again on top, darker, moved a few pixels away from the light. Clip it to the body.
- **Light falls off.** A radial gradient on the things near the lamp, not just around the lamp. Snow, smoke and dust in the beam get brighter.
- **Everything stands on something.** A soft dark shape under each figure and object, longer away from the light.

## 4. Depth

Use at least three planes: something dark and out of focus very near, the subject, and the far world. With distance, things get paler, bluer, softer and less contrasted. Put a thin veil of haze (a low-opacity gradient) **between** planes, not over everything.

## 5. People

- **Pose first.** Draw the person as one filled silhouette. If the pose does not tell the story as a black shape, change the pose. Curved spine, weight on one leg, arms away from the body so they read.
- **Real proportions for a realistic world:** about seven heads tall, elbows at the waist, hands as big as the face. For a cartoon world, a head three or four times too big and simple hands.
- **Build with paths, not with boxes.** Limbs taper. Clothes hang from the shoulders and fold at the elbows, the waist and the knees: three or four folds, not twenty.
- **Faces are hard, so choose the angle that helps you:** from behind, in profile, under a hood, lit from below, only the eyes. A back view facing something terrible is often stronger than a face.
- When a face is the subject, make it big and simple: the brow and the upper lid carry the feeling, the eyes look at the thing that matters, the mouth stays closed unless they are shouting. Shade it as planes (forehead, cheek, nose, jaw), light side and dark side, with one clean edge between them.
- **Hands:** a mitten shape with one or two separated fingers beats five wrong ones. The wrist is narrower than the hand. A hand that holds something shows the thumb lying across the fingers, and the thing comes out on both sides of the fist.
- **Arms and legs have a joint.** Show where the elbow bends, with the sleeve folding there.

## 6. Things and places

- **Show each thing from the side that names it.** A boot from the side has a toe, a heel and laces; from the sole it is a potato. A jacket needs its collar, a sleeve and the hem. Test it: fill the thing with black, alone, at the size it has at 168 pixels wide. If you cannot name it, turn it, make it bigger, or take it out.
- **Cloth hangs from where it is held.** Narrow and pinched at the hand, wide at the far end, with folds that all start at the hand and a ragged, flying edge.
- **Draw the odd detail exactly.** One object with the right parts (the lamp's wire cage, the torn strap) makes the rest believable.
- **Break straight lines.** Snow sags on a roof, ropes hang, wood splits. Give long edges a few uneven points.
- **Texture sits on form.** A noise filter clipped to one surface and set to a blend mode, never one layer over the whole picture.
- **Repeat with change.** Trees, waves and rocks: three shapes of different size and lean, bigger and darker toward the viewer. Vary the gaps.
- **Weather is a few big marks and many small ones.** Fast snow is short streaks in one direction, larger and blurrier near the viewer.

## 7. Words

None, or one to four. Use them only when the picture needs them, and never the title again.

- At least an eighth of the height (90 px), better 130 px and up. One line, two at most.
- **A layout to start from:** two short lines stacked in the corner away from the subject, 140 to 155 px, the first in white, the second in one accent color, with a dark outline and a soft dark patch behind. It is set up in `templates/picture.html`. Take the accent color from the niche row or from the light in the picture.
- The words say what the picture cannot: whose bed it is, that it is the wrong valley, that the marks are new. If they only name what everyone sees, leave them out.
- Thick letters, in white or the light's color, on the quiet part of the picture. Give them contrast with a dark ground behind or a soft shadow. A thin hard outline in a dark version of the ground color helps on busy pictures.
- **Impact** and **Arial Black** are on both Windows and Mac. For another look, download a free font next to the page and load it from the file (a web link to a font does not load in time):

```bash
curl -sL -o Anton.ttf "https://github.com/google/fonts/raw/main/ofl/anton/Anton-Regular.ttf"
```

```css
@font-face { font-family: "Anton"; src: url("Anton.ttf"); font-display: block; }
```

- A number needs a thing beside it that shows its size.
- Words can live in the scene: scratched in ice, on a sign, on the side of a crate.

## 8. Their own picture

Put the file in the folder and place it with `<image href="hero.png" ...>`. Use the largest version they have; a small one goes soft at full size.

- As a **background:** crop to its strongest part, darken the edges, and quiet the area behind the subject.
- As the **subject:** cut it out with a mask path if it has a background, and give it the scene's light: a color layer clipped to it, a rim on the light side, a shadow on the ground.
- Leave the person as they are. Do not change the face, body or clothes of a real person.

## 9. Finish

- A soft dark edge around the picture and a breath of glow on the light, both barely there.
- Look at it at 168 pixels. Then remove one thing. If it reads better, leave it out.
- Leave out frames, logos, arrows, red circles and big glows on everything. They look like every other thumbnail.

## Pieces to build with

```html
<!-- glow that spreads from a light -->
<radialGradient id="lamp"><stop offset="0" stop-color="#fff3c4"/><stop offset=".25" stop-color="#ffb84d" stop-opacity=".85"/><stop offset="1" stop-color="#ff8a1f" stop-opacity="0"/></radialGradient>
<circle cx="420" cy="380" r="360" fill="url(#lamp)" style="mix-blend-mode:screen"/>

<!-- rim light: the same shape twice, the top one shifted away from the light and clipped -->
<clipPath id="body"><path d="..."/></clipPath>
<g clip-path="url(#body)"><path d="..." fill="#ffc477"/><path d="..." fill="#141b2a" transform="translate(9 4)" filter="url(#soft)"/></g>

<!-- cut shapes: base, shadow and light, all kept inside the same silhouette -->
<clipPath id="arm"><path d="..."/></clipPath>
<g clip-path="url(#arm)"><rect width="1280" height="720" fill="#c8382c"/><path d="..." fill="#7d1f24"/><path d="..." fill="#f0694a"/></g>

<!-- rough surface, only on the one shape that has texture -->
<filter id="rough"><feTurbulence type="fractalNoise" baseFrequency=".02 .09" numOctaves="4" seed="3"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="linear" slope=".5"/></feComponentTransfer><feComposite in2="SourceGraphic" operator="in"/><feBlend in="SourceGraphic" mode="multiply"/></filter>

<!-- uneven edge on a clean path -->
<filter id="wobble"><feTurbulence type="fractalNoise" baseFrequency=".03" numOctaves="2" seed="7"/><feDisplacementMap in="SourceGraphic" scale="9"/></filter>
```

```html
<!-- many marks from a fixed seed, drawn on a canvas that lies over the SVG -->
<canvas id="snow" width="1280" height="720" style="position:absolute;inset:0"></canvas>
<script>
  let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const c = document.getElementById('snow'), k = devicePixelRatio; c.width = 1280 * k; c.height = 720 * k; c.style.width = '1280px';
  const g = c.getContext('2d'); g.scale(k, k); g.lineCap = 'round';
  for (let i = 0; i < 260; i++) { const near = rnd() ** 3, x = rnd() * 1280, y = rnd() * 720, l = 6 + near * 60;
    g.strokeStyle = `rgba(235,243,255,${0.25 + near * 0.4})`; g.lineWidth = 1 + near * 6; g.beginPath(); g.moveTo(x, y); g.lineTo(x - l, y + l * 0.35); g.stroke(); }
</script>
```
