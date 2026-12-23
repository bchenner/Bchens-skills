# Writing the standards

Two documents and a card, generated from `rules.json` (which rules, with tests) and `standard.json` (what this product decided).

| File | Holds |
|---|---|
| `UX-STANDARD.md` | what must not change, words, top tasks, places, states, decisions where rules disagree, UX rules, checklist |
| `UI-STANDARD.md` | what must not change, tokens, components, UI rules, **motion** (may it move, tokens, moments, what stays still, rules), checklist |
| `CARD.md` | the one page agents must read: P0 and P1 rules, words, motion times, checklist |

## `standard.json`, field by field
- `audience`: who, how often, which device. One or two sentences.
- `authority`: what wins over what, with the product's own documents named.
- `preserve` `{what, source}`: the look, mechanics and tone that must survive.
- `glossary` `{use, not, means}`: from the strings the scan found and what users say.
- `tasks` `{name, who, steps_today, steps_goal}`: counted, not guessed.
- `places` `{name, kind, job}`: one job each. Two places with one job is a finding.
- `states`: what each place shows when loading, empty, failed, full.
- `volume` `{what, where, ceiling, answer}`: one row for each collection. Its ceiling (the real limit, else the heaviest user × 10, else 1000) and what it shows at volume: all shown, a menu with type to filter, search and paging, "N of M" ([volume.md](volume.md)).
- `tensions` `{tension, answer}`: for example, clear against consistent, dense against calm, mode or no mode, one way or many.
- `surfaces, text, colors, type, space, radii, heights, layers` `{token, value, use}`: **measured** (the crawl's `facts`), with the product's token names. Where today has 13 sizes, write the 6 that stay, and make the rest a finding.
- `components` `{name, use, not}`: the product's own parts.
- `motion`: `tokens` (the MO-03 set in the product's names), `moments` (opens, closes, arrives, list changes, marker moves, progress, a button reports, the view travels), `still` (with the reason).
- `checks`: commands that really exist in the project.

## Rules
Each rule in `rules.json` is kept as it is, `"status": "changed"` (edit the text, give `reason`), or `"status": "dropped"` with `reason`. Add the product's own as `UX-P1`, `UI-P1` … each with a test. Back-test: run every rule against three things the user praised and three they refused. A rule that fires on loved work is too wide; a refusal no rule catches needs a rule.

Never two standards for one thing. If the product has tokens, a brand page or a motion page, the standard points to them as the source and holds only what they do not.
