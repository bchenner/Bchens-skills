# The volume pass: what if there were 100?

Demo data is always the right size. Real people have none, or 3, or 400. For every collection, ask "what if there were 100?", then seed it and look. Rules: UX-58 to UX-62, UI-28, UX-34.

## 1. List the collections
Every repeated thing on every screen, for every role:
- rows, cards, chips, filter pills, radio and checkbox groups
- menus, selects, switchers (account, workspace, brand, product), tabs, steps
- chart series and legend items, notifications, toasts, avatars, tags, search results

Also list every place that shows a number (counts, money, badges) and every place that shows a typed name.

For each one, find its **ceiling**. In order:
1. **The product's real limit.** Look in the code (`MAX_`, `limit`, `cap`), in database checks and triggers, and in plan limits.
2. **No limit:** ten times what the heaviest real user has.
3. **Nothing known:** 1000.

Write each collection at each count as a state row in `extra-inventory.json`, so `check` asks for a verdict on every one:

`{"id":"V-07","where":"member: new link","name":"handle picker at the ceiling (50)"}`

## 2. Seed the ladder
Seed each collection at each step:
- 0
- 1
- normal (what a typical user has)
- the ceiling minus 1
- the ceiling
- one more (try to add it)
- 1000, when there is no ceiling

Every list also gets the longest real name and the biggest real number. Where people type names, add mixed scripts too (emoji, Arabic, Chinese).

How to seed:
- Use the product's own code path, or SQL on the throwaway database, never on live data ([run-safely.md](run-safely.md)).
- Make one heavy user per collection that has a ceiling, so one wall doesn't hide another.

## 3. Look at each count, at 390 and 1440 px
1. **The question.** Does the top of the screen still answer what the person came for, or is that pushed down by a wall?
2. **The top task at the ceiling.** Count the presses. Can you reach item 73 by typing? (UX-59)
3. **Rows of chips, pills or tabs.** More than two lines on a phone is a finding. (UX-59)
4. **Menus.** A menu taller than the screen, or one with no type to filter past about 10 items, is a finding.
5. **Counts.** Is it the real total or the length of the loaded page? "Showing 50" when 400 exist is a wrong number. (UX-60)
6. **Speed.** Slow the CPU 4 times and the network to Fast 3G. Time the first use and a filter key. Read each query for its limit. (UX-60)
7. **Limits.** Is "N of M" there before the wall? At the wall, is the way on on the same screen? One more: does the refusal name the limit and the way on? (UX-61)
8. **Many at once.** If people manage dozens of something, can they act on many together? (UX-62)
9. **Numbers.** The biggest real value in every number place, with no cut and no overflow. (UI-28)

## 4. What to do at volume
| Count it really reaches | Answer |
|---|---|
| up to about 7 | Show them all: chips, segments, radios |
| 8 to about 30 | A menu or list with type to filter. Recent, pinned or most used first. In a row: the top 5 and "+N more" |
| 30 to about 1000 | Search first, then groups, sort, and paging or windowing. Counts are totals from the server. Select many, act once |
| more | Search and saved filters only. Never load them all |
| near a limit | "N of M" from about 80 %. At the limit, the way on (remove, archive, upgrade, ask) on the same screen |

**Example.** A creator links social accounts and picks one for each post. Built with 2 accounts, the accounts are chips in the dialog and pills in a filter row, with a limit of 50 and no way to remove one. Ask "what if there were 100?":
- **The picker:** chips → a select with type to filter, last used first.
- **The filter row:** the top 5 by use and "+N more" → a menu with search.
- **The limit:** "48 of 50" beside Add, Remove on each account, and a refusal that says both.

## 5. Write it down
- Each finding names its rule.
- The answers go into `standard.json` → `volume` (`{what, where, ceiling, answer}`). The standards print them, so whoever builds the next screen knows the count it must hold.
- In the report, say which collections you seeded to their ceiling and which you could not.
