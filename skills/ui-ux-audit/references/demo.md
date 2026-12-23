# A working demo

The user presses it and feels the difference. Take the highest rung that works:

1. **The real app, fixed**, on the throwaway copy: a second checkout with the fixes, next to today's. `uxa demo` puts both behind one address with the switch. The truth, but only on this computer. The probes run here.
2. **The real components, bundled** into one page with made-up data: today's source and the fixed source as two bundles behind one switch. Server parts are replaced by small stand-ins (router, data reads, form actions) that answer like the real ones, with a delay. Runs anywhere, can be shared. The usual choice.
3. **Snapshots that work**: the real rendered pages and their opened menus and dialogs, saved by the crawl, joined so that a press shows the real next state; the fixes are laid over them.
4. **A replica**, rebuilt by hand from tokens and screenshots. Say so on the page. Only for parts the others cannot reach.

## What it must have
- **Today / Improved** on the same screen, in the same state, one press, always visible. The place and what was typed stay when you switch.
- **A list of what changed**, worst first. Press one: it goes there, does what is needed to show it (opens the dialog, fails the save), and points at it. One sentence each, no essay.
- **Every control on a shown screen works**, also those that did not change. Forms accept, lists filter, menus open, saves take a moment and answer.
- **The bad days**: a way to see new user, busy user, slow, offline and failed save.
- Desktop and phone width. Keyboard. Both themes if the product has them.
- Made-up data that is plainly made up. No real names, no keys, no calls to the product's servers.
- It starts on the screen with the biggest difference. No welcome.

## Build it
- Put fixes in the real source first (rung 1), one commit or patch for each finding, so they can be taken over. The bundle is built from that source.
- Keep to the product's tokens and components. A demo that invents a look is a different proposal.
- The demo's own frame (switch, list) is quiet and plainly not part of the product.

## Check it
`$U demo-check <file>` (self-contained, no errors, no dead control, phone) and `$U probe --target improved`. Then use it for five minutes as each kind of user: switch half way through a form, press things twice, go back. Look at 390 and 1440 px.

Show it as a page the user can open (an artifact, or a local file), with the worst finding first.
