# How to judge

## First, the person
1. Who is it, what did they come for, how often, on which device?
2. Do each top task by hand, from the first screen, as that person. Count presses, page changes, waits, things to remember, and every moment you stopped to think. Write them in `audit.json` → `tasks`.
3. The first minute of a new user: what do they see, what can they do, when is the first success?
4. What is wrong when it goes wrong: cut the network, let the session end, send bad data, press twice.

## Each page (answer all; a "no" is a finding)
1. Five-second look: which product, which page, where am I, what can I do, what is the main thing?
2. Does it answer the question the person came with, at the top, without scrolling?
3. One main action. Is it the right one for this state?
4. What on it is there for us and not for them? Cut it.
5. Is anything here twice? Is anything needed elsewhere?
6. Can every number be read alone: of what, when, compared with what?
7. Empty, loading, error, stale, many, too long: is each one drawn? And at each collection's ceiling: does the page still answer its question, does each row of chips stay in two lines, does the limit show before it is hit ([volume.md](volume.md))?
8. What is the next step from here?
9. On a phone, with a thumb, in sunlight?
10. Without a mouse? Without color? Without motion?

## Each control
Needed? · The right control? · Says what happens? · Looks like what it is? · Answers the pointer, the press, the key? · Right place and emphasis? · What when it cannot work? · What when it fails? · Is the answer where the eye is? · Can it be undone? · Same as its twin elsewhere?

## Each menu and dialog
Opens where expected, named like its opener · focus in, kept, returned · Escape and outside press · order by use, stable · never over what it is about · phone: a sheet, reachable, not under the keyboard · what is lost when it closes by accident?

## Each message
Needed at all? · In the person's words? · What happened, what now, as a button? · Long enough, dismissable, kept if it matters? · Above what covers it, below nothing?

## Each movement
Which of the four jobs? · Frames look right? · Not slower than the person? · Off with reduced motion?

## The whole
Put all pages side by side: one product? Put all buttons, all dialogs, all tables, all headings on one sheet each: same family? What is the loudest thing on each page, and should it be?

Severity: **P0** blocks people, loses work or money, or shuts someone out · **P1** people notice, stumble or distrust · **P2** polish people feel · **P3** only we see it.
