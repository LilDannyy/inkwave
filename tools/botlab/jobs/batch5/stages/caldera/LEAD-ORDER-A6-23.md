# A6.21 is merged; A6.23: a bot's dash check knows what the boss's hand does to its line (the lead, 2026-12-24, 06:45)

Branch `b5-caldera-a6-16`, worktree `/Users/danielosling/Desktop/1/st-b5-caldera-dash`, fast-forwarded to the release
head 7a51ea1a (A6.13 to A6.21 all in). This file is the binding order for round A6.23.

## What the lead's smoke found at 7a51ea1a
`MAP=caldera MODE=boss`, `tools/botlab/tests/sub-dash.js` with `boss` (plain node): **2/3**. The row
"… and from all round it, no dash a bot takes ends in the lava; some go past the body, each to where the check
said (0.5 m …)" reads `{"asked":265,"took":163,"met":79,"wet":[],"worst":0.77}`. The same run with 4475e80d's tree
(before A6.21): 3/3, `"worst":0.45`, the same three counts. Twice the same at the head: it is not chance.
Logs: `/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/lead-merged/s6/` (subdash-head.log,
subdash-head2.log, subdash-before.log; the "before" tree is `lead-merged/before-4475/`).

The lead's reading (check it, do not take it on trust): A6.16 taught the bot's flight check
(`airLanding` in `src/game/kits/dash.js`) what HULLBREAKER's body does to a dash, by its own copy of the push
(`bossPush`: the way out, the step, the part into the boss taken out of the dash's direction). Since A6.21 the
boss ALSO asks `_keepLine` in every frame it has a dashing body in hand (`src/boss/boss.js` `_pushOne`): where the
rest of the line leads onto a spot the stage's pushOk refuses (the causeway's side: a dry drop of 1.2 m is refused
as the lava is, ruling 44 a) the line is turned along the lip by up to 45 degrees or cut. The check does not know
that, so a dash it called good comes down up to 0.77 m from where it said. Nothing ends in the lava (`wet` is
empty; seven seeded Boss matches with Dash Pellet squads: 0 lava deaths each, logs in `lead-merged/s5/`).

## Ruling
**Ruling 50 (A6.21 meets A6.16).** A dash a bot takes beside the boss lands where its check said, within 0.5 m,
as before A6.21: the flight check flies the line as the boss's hand will leave it. A dash the hand would turn by
over 30 degrees, or stop short of half its way, is refused by the rule the check already has (`turned`: a bot is
not sent where it did not ask to go). What the BOSS does to any body is not changed by this round, by one bit.

## The order, A6.23
One builder; small. Under `src/` ONLY `src/game/kits/dash.js`, and `src/boss/boss.js` ONLY so far as the check
needs to ask the very code the boss runs (a method the check can call with a spot, a line and what is left of it,
in place of a second copy); each hunk tagged `[b5-caldera]`.
1. FIRST reproduce (the two runs above) and name every dash of the ring that ends over 0.5 m from the check's
   landing: start, direction asked, where the check said, where it came, and what `_keepLine` did to its line
   (turned by how much, or cut to what) in which frames. Say whether the lead's reading holds. If the cause is
   something else, stop and report it before building.
2. The mend by ruling 50. Think about, and answer each in the report with what you measured:
   - one code, not two: `_keepLine` reads the body (`lineLeft(a)`: what the dash still carries; `S.pushOk(a, …)`
     asks from the body's own feet; `E.ox, E.oz`: the line as pressed). The check flies a body that has not
     pressed yet. Give the boss's method what it needs as arguments, or set the body's spot for the call and put
     it back (bubbleHold.js `aside` does that for pushOk), so that both callers run the same lines;
   - the boss's own result must be the same number for number: no reordering of its arithmetic;
   - when the hand has the body: in the check the same frames as `bossPush` answers (the way out is not null);
   - the cut: `_keepLine` shortens what is left of the line. How the check's `way()` and its run-out follow that;
   - stages without pushOk (Calamari, Treehills, Kelpline, Bluestone): the boss asks the line 0 times there; the
     check must ask 0 times too;
   - the cost of one check beside the boss, before and after (A6.16 measured it; `review-tools/node/cost.mjs`).
3. Tests, `tools/botlab/tests/sub-dash.js`, the `boss` section: the ring's row passes again with its 0.5 m bound
   unchanged. Add ONE row that stands on this round's fault: the ring (or a second one at a boss pose you choose
   by a lip, where the hand keeps many lines) with the count of dashes whose line the hand turned or cut, each
   within 0.5 m of the check's landing; it must FAIL with 7a51ea1a's dash.js and boss.js (show the run) and pass
   with yours. Print how `asked`, `took`, `met` moved from 265 / 163 / 79 and why (how many more are refused as
   'turned').
4. Proof, plain node (before = 7a51ea1a):
   - the boss is the same: `review-tools/a6-18-review/mine0.mjs` and `mine.mjs` on their seeds, and
     `review-tools/a6-21-review/rv.mjs` on two of its seeds: every press identical to 7a51ea1a (position by
     position, not only the death counts); `review-tools/a6-18/far.mjs` identical; boss-push `only=rolls` 7/7 and the
     default parts 39/39; `bosslava-trace.js` 14/14 with the push's cost lines;
   - no squad with a Dash Pellet, no change: one seeded Boss match on caldera with kits that carry no dash, and one
     on each of calamari, treehills, kelpline, bluestone with dash kits: per-frame hash identical to 7a51ea1a
     (how: `review-tools/a6-21-review/hashes.sh`, `review-tools/node/mhash.mjs`);
   - the bots: `review-tools/node/dashm.mjs` (SUB=dash MODE=boss) on seeds 24, 31, 39, 119 and WEAPON=blade 4, 21,
     42 and ten more seeds of yours: 0 lava deaths each; the dashes asked and taken (gAsk, gTake, aAsk, aTake) and
     the deaths by the boss, before and after, in one table;
   - sub-dash.js on caldera in Turf War (the parts the node harness can build): unchanged.
5. The report: `LEAD-REPORT-A6-23.md` (a NEW file) with what is owed to the Mac mini for this round as exact
   command lines (it adds to section 4 of LEAD-REPORT-A6-21.md and to A6.16's lines; nothing is queued: the Mac
   mini is paused by the user).
6. In Electron on this Mac TWO single runs: `MAP=caldera MODE=boss PAGE=tools/botlab/tests/sub-dash.js
   PAGE_ARGS=boss WATCHDOG=900000` and `MAP=caldera MODE=boss PAGE=tools/botlab/tests/boss-push.js
   PAGE_ARGS='only=rolls' WATCHDOG=3600000`.

**If it does not come clean within about an hour** (the boss's own numbers move, a hash differs, a bot's dash ends
in the lava): leave `src/` exactly as 7a51ea1a has it and change ONLY the test row, so that it says what is true:
a dash whose line the hand turned or cut (tell them apart by what `_keepLine` did, not by the distance) ends dry,
on a spot the stage allows, and is counted; every other dash that meets the body stays under the 0.5 m bound. Then
write down exactly what the check does not know, with your scenes, for batch 6.

Then a short read-only review.
