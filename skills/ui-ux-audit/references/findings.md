# Findings

`findings.json`:
```json
{
  "summary": "two sentences: the state of the interface and the worst of it",
  "findings": [{
    "id": "F01", "title": "The form forgets what you typed when the save fails",
    "sev": "P0", "rules": ["UX-42", "UX-38"], "where": "member: orders > Add order",
    "today": "What happens now, as the person sees it, with numbers",
    "why": "What it costs this person",
    "fix": "What to do. Concrete enough to build",
    "preserves": "what must still work",
    "evidence": ["orders-desktop--add-order.png", "src/orders/form.tsx:88"],
    "status": "fixed", "probe": "F01.mjs", "before": "F01-today.png", "after": "F01-improved.png"
  }],
  "keep": ["What works and must survive"],
  "notChecked": ["What you could not check, and why"]
}
```
`status`: `fixed` (in the demo, proven) · `proposed` (designed, not built) · `open` (known, no fix yet) · `blocked` (with `note`: by what).

- **One cause, one finding.** 40 low-contrast labels from one token are one finding with 40 places.
- **Write it as the person meets it.** "You cannot tell which plan is active", not "missing aria-current". The technical name goes into evidence.
- **Every finding carries its fix.** A finding nobody can act on is a complaint.
- **Check it is not a decision.** Search the product's docs. A locked decision is `keep`, or a question for the user, not a finding.
- **Doubt it once.** Reproduce it in a clean window. Is it the tool, the seed data, or the product?
- Order by what users notice, then by how cheap the fix is.
