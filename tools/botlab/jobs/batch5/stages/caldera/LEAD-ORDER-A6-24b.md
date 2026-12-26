# A6.24b: the leap ask made cheap, and the review's small things (the lead, 2026-12-24, 18:00)

Branch `b5-caldera-a6-24`, worktree `/Users/danielosling/Desktop/1/st-b5-caldera-dash`, at the A6.24 builder's
head b2670828 (game commits fd788812, 3c6ea66d, a3d85e9c; the test part in 02635872). This file is the binding
order for the ONE redo pass of round A6.24. `LEAD-ORDER-A6-24.md` (ruling 54, the findings, the proof list) stays
in force wherever this file does not say otherwise.

## What the review found
Record: `review-tools/a6-24-review/review-a6-24.json`; the reviewer's scripts in `review-tools/a6-24-review/s/`
(`leapcost.mjs`, `costk.mjs`, `oracle.mjs`, `oracle2.mjs`, `oracle3.mjs`, `into.mjs`, `natural.mjs`, `away.mjs`,
`away2.mjs`, `kinds.mjs`, `lab.mjs`, `lab2.mjs`, `clock.mjs`, `cling.mjs`, `mbot.mjs`); its logs and trees are in
`.botlab/b5-scratch/caldera-a6-24-review/` (read-only; `before/` is 913db8a1, `m1` to `m3` are its partial
removals of the mend).

The mend does what ruling 54 wants: leaps cancelled 77 → 5 of 360 (walking boss, 60 Hz), dead only with the push
down in every row, 0 dead by the hand after the release in 4,800 leaps, every body not in a leap identical, nine
matches hash-identical, the flight model never called a wet flight dry in 2,271 sampled asks. Verdict **redo** on
one major:

- **Major: the cost.** One ask of a bent leap flies up to 8 whole flights (`leapDry`: 4 spots × with and without
  drag), and a frame can ask three times (`_flies` twice, `_cutLeap` twice more). Measured (`leapcost.mjs`
  SEED=9361, N=300 × stand/walk/turn): one ask mean 2.16, median 0.62, p99 8.98, max 14.4 ms; the whole push in a
  frame with a leap in hand mean 0.65, p99 7.87, max 14.5 ms (before the mend 0.05 / 0.23 / 1.7). By kind
  (`costk.mjs` SEED=9362): the kid's own line mean 0.46, max 1.5 ms; a BENT line mean 4.29, p99 11.7, max 14.0;
  zero speed mean 1.7, max 2.6. 429 of 1074 frames with an ask are over 2 ms.
- Minor 1: one leap in about 8,700 still dies by the hand although a dry cut existed: `_handNext` foresaw a touch
  that did not come, so the cuts were never asked (`s/oracle3.mjs SEED=9341 N=300`, walk 232).
- Minor 2: row 2 of the test part `leap` calls a death "nothing was dry" without checking that the cuts were
  asked; with `_cutLeap` switched off the row still calls all 12 deaths proven.
- Minor 3: one leap at the boss goes deeper (`into.mjs SEED=8 HZ=120 N=400`, turn-339: 0.062 → 0.561 m, over
  0.3 m for 0 → 0.217 s); it meets the boss 38 degrees off its side, outside the 45 degree rule, and runs on
  along the body. No set's deepest or longest is worse.
- Minor 4: row 1 at `hz=120` is 3 of 100 for a bound of 2.
- Minor 5: `mbot.mjs` gives 361 / 0 / 154, not 913db8a1's 361 / 3 / 165: the hand now lets a bot's leap go on too.

## The lead's judgment
A6.24's behaviour is what was ordered; it is NOT merged as it stands, because of the cost. There is one redo
pass, this one, and it is bounded: **if its review is not a pass, the mend is shelved** (the branch stays for
batch 6, the release keeps 913db8a1's `src/`). No third pass.

## Ruling 55 (the leap ask: its cost, and what the review left to rule)
- **(a) Cost.** In a frame with a leaping kid in hand, the whole push for that body: **p99 at most 1.0 ms, at most
  1 frame in 200 over 2 ms, none over 4 ms**, measured in plain node with nothing else of ours running, at 60 Hz
  on three seeds and on one seed each at 30 and 120 Hz. And the worst case is bounded by the code itself, not by
  the luck of the sets: **a fixed top number of whole flights per body per frame**, stated in the code and
  counted. Ruling 30's lines for frames with no leap (bosslava-trace) do not move.
- **(b) Safety is not traded for cost.** Dead only with the push rises in NO row against 913db8a1 (as before).
  Against b2670828: dead by the hand after the release stays 0 in the kinds sets; over all rows of section 3 of
  `LEAD-REPORT-A6-24.md` together, dead only with the push rises by no more than 2 and in no single row by more
  than 1; saved leaps are not fewer by more than 5 % in any row. The flight model must still never call a wet
  flight dry at 60 Hz (0 in at least 2,000 sampled asks flown for real), and at 30 and 120 Hz no more often than
  b2670828 does.
- **(c) Leaps at the boss** are measured by the deepest overlap and the time over 0.3 m deep (per set: the
  largest of each, and the sums): not worse than 913db8a1 in any set. Time in the boss's outline at ANY depth may
  rise by a few per cent: a grazing leap that keeps its line passes through the rim instead of being stopped
  there; that is ruling 54 working. The one stray leap (minor 3) is to be mended.
- **(d) Row 1's bound** is 2 in 100 at 60 Hz (the default) and 4 in 100 at 30 and at 120 Hz (913db8a1: 13 to 57).
- **(e) A bot's leap in the hand is covered by ruling 54** like a player's. `mbot.mjs N=200 SEED=5` is now
  expected to give 361 taken (the bot's own check: this number must not move), no more than 3 dead, and its
  flights may differ.
- **(f) The builder's three choices are accepted**: a leap counts as aimed at the boss within 45 degrees of
  straight into it; the cuts are asked only in the last frame the boss has the leap; the kid's own line is tried
  first. (The reviewer removed each in turn and a row failed each time.)
- **(g) A landing on a roof counts as dry** only with proof: the count of leaps in the sets that land on a roof at
  the new head, and how many of those end in the lava (it must be 0).

## The order, A6.24b
One builder. Under `src/` ONLY `src/boss/boss.js` and `src/game/kits/mitts.js`; under `tools/botlab/tests/` only
`boss-push.js`. Each hunk tagged `[b5-caldera]`. A bot's own leap check (`botFlightOk` → `flyLeap` with no `st`)
must still get the same answer, number for number, as at 913db8a1. Every body not in a Mitts leap: not one bit
different from 913db8a1.

1. **The cost, to ruling 55 (a).** First measure where the time goes at b2670828 (flights per ask and per frame,
   ms per flight, by kind: own line, bent, cut, zero speed), then cut it. Starting points, yours to weigh by the
   death tables:
   - the centre flight decides most answers: fly it first, stop at the first wet one (as now), and for a dry one
     do not fly the whole arc again from 0.12 m to each side and on: check the floor round where the centre
     flight LANDS and where it STOPS (there, and dry for the time ruling 54 asks) from those offsets, and fly a
     second whole flight only where the centre flight met a face or ran close past an edge;
   - no second flight for the drag when the first met no face (already so; keep it);
   - an answer stands while nothing it rests on has changed: the same spot, velocity and lava time asked twice in
     one frame (`_flies` then `_cutLeap`) is flown once; and a flight judged dry last frame still holds if the body
     is now where that flight put it one frame on, with the velocity it had there;
   - before the last frame in hand a bent line needs less: the hand will ask again next frame;
   - a hard cap: at most N whole flights for a body in a frame (you choose N from the measurements; 3 or 4 looks
     right); a candidate that cannot be asked within the cap counts as NOT dry (the safe side: today's code), and
     the order of asking puts the kid's own line first.
   Export a small counter for the tests (flights flown and asks made for a body in the frame, and the highest
   seen), as `MITTS_BOT` does for the bots.
2. **The stray deep leap (minor 3).** A leap that is over 0.3 m deep in the boss counts as aimed at it from then
   on (or the free pass is refused while the asked line itself leads into the body in the next frames): yours to
   choose; `into.mjs SEED=8 HZ=120 N=400` turn-339 must come out no deeper than at 913db8a1, and (c) must hold on
   all nine `into.mjs` sets of the A6.24 report.
3. **The missed cut (minor 1)**: mend it ONLY if it fits within the cap of item 1 (for instance: remember that the
   flight was wet and the cuts were not asked because a touch was foreseen, and ask them in the next frame if the
   touch did not come). If it does not fit, leave it, and say so in the report: one leap in 8,700.
4. **The test part `leap` of `boss-push.js`.**
   - row 2 proves its (c) cases for real: each death by the hand after the release is flown again from the last
     frame in hand with all horizontal speed out, and with the part toward the missing floor out; it is a (c) case
     only if both end in the lava. Fixed limits for every seed, beside the half-of-913db8a1 bound of the default
     seed: deaths by the hand after the release at most 1 in 200 leaps, and at most ONE of them in a run that is
     not a (c) case (printed with its scene);
   - row 1 takes ruling 55 (d)'s bounds by `hz`;
   - a new row: the flights flown for one body in one frame never exceed the cap (a count, the same on every
     machine), and the row prints the push's cost in frames with a leap in hand (mean, p99, max, frames over
     2 ms). The row fails on the count, and on the cost only when p99 is over 2 ms (twice the ruling's limit, so
     that a loaded machine does not trip it); the ruling's own limits are judged from your node measurement;
   - rows 1 and 2 must still FAIL on 913db8a1's files and pass at your head; the new row must fail at b2670828.
5. **Proof, plain node.** Everything of item 4 of `LEAD-ORDER-A6-24.md` again at the new head, because the same
   two files change again:
   - not in a leap, nothing moves (against 913db8a1): mine0, mine, rv on two seeds, far, roll2, kinds with every
     kind but mitts `SEED=11 N=250`; the nine match hashes (three Boss matches on caldera: Dash Pellet, default,
     Mitts squad; calamari, treehills, kelpline, bluestone; two Turf matches on caldera with Mitts bots);
   - pages: boss-push `only=rolls` 7/7, the default parts with `leap` at 60 Hz, `only=leap;hz=30` and
     `only=leap;hz=120`; bosslava-trace 14/14 with its cost lines (unmoved); boss-wedge with `SEED=1`, `2`, `3`
     3/3 each and `only=turn`; sub-dash `boss` 4/4; lava-leap 3/3; mitts-flight 2/2; mitts-special 2/2; dashm on
     seeds 24, 31, 39, 119 and blade 4, 21, 42: no lava death;
   - the sets of section 3 of `LEAD-REPORT-A6-24.md`, the same seeds and rates, in ONE table of three columns:
     913db8a1, b2670828, your head (the first two may be taken from the A6.24 logs in
     `.botlab/b5-scratch/caldera-a6-24/log/` where the same command was run; say which were taken and which run
     again), judged by ruling 55 (b);
   - the model, with the reviewer's oracle scripts: at least 2,000 sampled asks at 60 Hz flown for real, and 500
     each at 30 and 120 Hz: said dry and was wet (must be 0 at 60 Hz), said wet and was dry, how far off the
     landing is; the roof count of ruling 55 (g). Use the lab without its "y under -0.2 is dead" shortcut (the
     review found that it miscounts low blocks);
   - leaps at the boss: the nine `into.mjs` sets (deepest, longest over 0.3 m, their sums, ended in the lava) at
     913db8a1, b2670828 and your head; `mbot.mjs N=200 SEED=5` by ruling 55 (e); the cling probe;
   - the cost: `leapcost.mjs` on SEED=21, 9361 and 9362 at 60 Hz and on one seed at 30 and at 120 Hz, each run
     ALONE (no other node run of yours at that moment) and three times; `costk.mjs` by kind; flights per frame:
     the highest seen. A frame over a limit that is not over it at the same place in the other two runs is the
     machine, and is said so with the three numbers.
6. **The report**: `LEAD-REPORT-A6-24b.md` (a NEW file). Its section "owed to the Mac mini" is the COMPLETE list
   for the whole round (A6.24 and this pass), exact command lines, ready to be pasted into the final record's
   boss block. Nothing is queued: the Mac mini is paused by the user.
7. **Electron on this Mac, TWO single runs at the FINAL code**: `MAP=caldera MODE=boss
   PAGE=tools/botlab/tests/boss-push.js PAGE_ARGS='only=leap' WATCHDOG=3600000` and `MAP=caldera MODE=turf
   PAGE=tools/botlab/tests/mitts-flight.js WATCHDOG=900000`.

**If ruling 55 (a) cannot be met with (b) holding**: commit only states in which (b) and the identity proofs
hold, say in the FIRST line of the report that the cost limit is missed and by how much, and what stood in the
way. Add no test row that fails at your head. The lead then shelves the mend.

How you run things: at most TWO node runs of yours at any moment (the A6.24 builder had three for some seconds),
the cost runs alone. About three hours in all.

Then a read-only review.
