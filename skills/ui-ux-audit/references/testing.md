# Testing: red today, green after

`probes/F01.mjs`:
```js
export const view = 'phone', role = 'member';        // optional; also: reduced = true, scheme = 'dark'
export default async ({ page, goto, tools }) => {
  await goto('/orders');
  const c = await tools.contrast('.hint');
  return { pass: c >= 4.5, note: `${c.toFixed(2)}:1` };
};
```
`audit.json` → `targets`: `{ "today": "http://localhost:3100", "improved": "http://localhost:3200" }`. The same probe runs on both, so find things the way a person does (role, name, text), not by a class that only one version has.

- Run it on `today` **first**. It must fail, for the reason the finding names. An error is not a fail.
- The `note` is a measurement people can read: "3.1:1", "5 presses", "focus on body", "no answer for 4 s".
- Tools: `goto, settle, audit, contrast, box, count, text, attr, focused, tab, shift, ack, motion, frames`.

| To prove | Probe |
|---|---|
| Fewer steps | do the task, count presses and page changes |
| Nothing lost | type, then fail the save, reload, Escape, Back; read the field |
| A real answer | act; find the message; measure how far it is from the control |
| Says why | press when it cannot work; read the reason |
| Error has a way on | `page.route(…abort)`; find the retry control; press it |
| Keyboard | `tools.tab()`, `tools.focused()`; the whole task without a mouse |
| Focus returns | open, Escape, `tools.focused()` |
| Nothing shifts | `tools.shift(() => …)` under 0.05 |
| Answers at once | `tools.ack(sel)` under 100 ms, with the CPU 4 times slower (CDP `Emulation.setCPUThrottlingRate`) |
| Double press | `dblclick`; count requests |
| State in the address | set it, `page.reload()`, compare; `page.goBack()` |
| Motion | `tools.motion()`: names, times, properties; `tools.frames()` and look |
| Reduced motion | `export const reduced = true` |
| Clear words | the text is there, or is gone. Then ask: does a person who never saw it know what happens? |

What a script cannot prove (is it clearer? does it feel right?) is shown: a pair of pictures in the same state, and the demo. Best of all, three people and three real tasks.
