# Review

Three agents who did not write the script: one reviewer who knows the plan, and two readers who know nothing. Start all three at the same time. Tell the creator in one line that this takes a few minutes.

If you cannot start other agents here, do the same three passes yourself, one after another, and write each answer down before you look at the next. Say in the hand-over that the passes were your own.

First run the count, so nobody argues about it: `wc -w narration.txt`, or in PowerShell `(Get-Content narration.txt | Measure-Object -Word).Words`.

## The reviewer

Give it the paths to `narration.txt`, the `plan/` folder, `writing.md`, `planning.md` and (for a funny script) `humor.md`, and this task:

> You did not write this script. Assume it has problems. Read the plan and the two guides, then the narration, and return only findings, worst first: the line it is about, which rule it breaks, and a fix of one line.
> Check, in this order:
> 1. **Facts:** every event, number and name is in facts.md, and none got stronger on the way. No invented words for a real person who is alive or died within living memory.
> 2. **Things:** follow each object, injury and hour of daylight from first line to last. What was lost stays lost.
> 3. **The design sheet:** each row's test, against the script and not the plan.
> 4. **Side stories:** each stretch of 20 seconds (50 words) or more without the main person. How long, how far from the last one, and does it stop an action?
> 5. **The promise:** the word count between each return of the opening's threat.
> 6. **Every rule in writing.md,** including the table of lines to replace. Search the file for the stock phrases and long dashes; the eye slides over them.
> 7. **The end:** what closes the question, and how many beats follow.

## The two readers

Give each only `narration.txt`. No plan, no title, no summary. Each gets this task:

> You are a viewer. You hear this once, in the order it comes, while doing something else. Read the file about five paragraphs at a time. After each part, before you read on, write one or two lines:
> - What is happening, and what do you want to know now?
> - Did you lose who, where or why? Quote the line.
> - Would you skip ahead or leave here? Quote the line.
> - Did you feel something, or laugh? At what?
>
> After the first two sentences, stop and answer: what is going on, and what question do you have?
> At the end: the last picture in your head, the one thing you would tell a friend, the part you would cut, and five sentences that sound written instead of said.

## Repair

1. Fix every place where both readers lost the thread, wanted to leave, or wanted nothing.
2. If a reader's question after the first two sentences is not the question in the plan, rewrite the opening.
3. If neither reader was asking what a side story answers, move it to where they do ask, or cut it to one line.
4. Fix the reviewer's findings. When a finding and a reader disagree, the reader wins, because they are the viewer.
5. Read the repaired parts aloud together with the lines around them. When you rewrote more than a quarter of the script, send it to one new reader.

Fix only what failed. A line that nobody stumbled on stays.
