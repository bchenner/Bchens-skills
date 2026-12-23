# The inventory: 100 %, smallest unit

| Type | One row for |
|---|---|
| `page` | each route for each role, also invalid, not found, no permission |
| `surface` | each dialog, menu, popover, sheet, tooltip, toast |
| `control` | each button, link, field, tab, switch, row action. The bar on every page is judged once (`shell`); equal rows of a list are one row |
| `state` | loading, empty, one, many, at the ceiling, one past it, too long, error, stale, offline, no permission, busy, done. Written by you in `extra-inventory.json` |

`extra-inventory.json`: `[{"id":"X-01","where":"member: orders","name":"error: the save fails"}]`.

**Volume.** Each collection at each count of the ladder is a state row ([volume.md](volume.md)).

**Reach it.** A route can have `"setup": "setup/open-filter.mjs"` (`export default async ({ page }) => …`) that brings the page into a state before the crawl, `"wait": "selector"`, `"press": false`, `"views": [...]`. To force states: abort a request (`page.route(url, r => r.abort())`), delay it, answer with an empty list, set the clock, go offline.

**Objects, whole.** When one object is looked at, look at all of it: every file it is made of · every surface (header, body, list, footer, badge) · every menu and submenu and whether each item really does something · every interaction (click, double click, drag, wheel, right click, Tab, Enter, Space, Escape, arrows, touch) · every animation and redraw · every theme.

**Bulk verdicts.** `$U verdict <dir> "<place>" ok --looked <picture>` is for rows you really looked at. `na` needs a reason.
