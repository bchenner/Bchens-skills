# What went wrong before, and what stops it now

Collected from earlier audits and standards work on real products.

| What happened | What stops it now |
|---|---|
| Only the surface was audited; the user's examples were taken as the whole scope | The inventory lists every page, menu, dialog and control; `check` names each one nobody judged |
| Menus inside menus, error states and empty lists were never opened | The crawl opens surfaces two levels deep; states are rows in `extra-inventory.json` |
| Only the signed-in, full-of-data view was seen | Every role is crawled, also the new user with nothing |
| 848 findings, nobody could act | One finding per cause, ranked by what users notice; the demo fixes the worst first |
| A checker's list was handed over as the audit | Candidates are not verdicts. Judge with the pictures, the code and the task |
| A "fixed" claim came from reading code | A probe runs in a browser: red on today, green on improved |
| A test passed on the broken version too, so it proved nothing | `check` fails a probe that is green today |
| Before and after showed different states, or the "before" was drawn by hand | Same state, real captures, real components |
| The user could not tell what changed | One change at a time, named, with its place; a switch on the same screen |
| It looked the same as before, or like boxes were ticked | Step 6 ends with a look at the whole; then say honestly what changed |
| UX work re-skinned the product, or flattened what people loved | `preserve` comes first and is on the first page of both standards |
| Two design systems were live, because the old guide still taught the old one | The standard is made from measured values, and old guides are replaced, not joined by another |
| Every screen got explainer text, welcome dialogs and captions; users refused them | UX-04. Clear labels; help on demand |
| "Excessive, clunky, not elegant": pictures that fly, blur, glow, tilt, long stagger, overshoot | MO-07. Short distance, one thing, a spring with no bounce, mostly fades |
| Motion played again on each redraw | MO-14: animate by identity after the render, not by class |
| Agents never read the standard: a rule in a Markdown file is not enough | The gate refuses the edit until the card was read, per session and per subagent, again after a compact |
| The standard grew long and was skimmed | A one-page card is what must be read; the two documents are the reference |
| Rules came without a test, so people argued taste | Every rule has a test. A rule with no test is cut |
| An audit pressed real buttons on a live system | Safe mode lets only reads leave the browser; full mode is for throwaway copies |
| Hover menus were the only way, or opened while crossing the screen | UX-30 |
| A status was shown by color alone, twice in one product | UX-48, and a grayscale look |
| Presets were the only way to enter a number | UX-27 |
| Screens were judged with demo-sized data: a handle picker and a filter row made of chips were tried with 2 handles, in a product that allows 50 and has no way to remove one | The volume pass: every collection seeded to its ceiling and one more, UX-58 to UX-62, UI-28, and `volume` in the standard |
| Agents checked a screenshot folder exists, and never opened one | "Look at every picture" is a step, and verdicts name the picture |
