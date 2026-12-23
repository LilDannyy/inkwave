# A6.18 came back; A6.21: a roll or a dash the boss SHOVES never leads off its floor either (the lead, 2026-12-24, 04:15)

Branch `b5-caldera-a6-18`, worktree `/Users/danielosling/Desktop/1/st-b5-caldera-roll`. This file is the binding order
for round A6.21 (a file of its own, so the branches merge without a conflict in LEAD-NOTES.md).

## A6.18 came back (code 8cc3140a, head 6e40815d): the bent line is mended; ACCEPTED as built, one hole left
Builders' report `LEAD-REPORT-A6-18.md` (two builders); code review `review-tools/a6-18-review/review-a6-18.json` (its
scripts beside it; logs in `/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-18-review/`):
REDO on ONE major that is older than the round, three minors, no blocker. Under `src/` only `src/boss/boss.js`
changed (+34 -3: `lineOf`, `lineLeft`, `_keepLine`, the call in `_pushOne`).
- Ruling 28's own fault is gone. The reviewer found no line the boss BENT that ends in the lava: 25,830 own presses
  (twins, dualies, dash; 30/60/144 Hz): push-only deaths 401 before, 21 after, and of the 21: 12 still die with the
  push off from the press on, 9 are walk-offs with the stick held. A real PlayerController on a pad: 36 before, 0
  after (1320 presses), 0 of 450 at 144 Hz. The builders: adv3 7201 8 to 0; own 5513 73 to 0 (60 Hz), 0 at 30 and
  144 Hz; a pad with twins, dualies and dash 60 to 0 (2400 presses).
- Nothing else changed: far from any refused spot every press identical; 40 + 110 matches: over the bound 0, into a
  solid 0, to and fro 0, squad lava deaths 0, stuck over 5 s 0; the fight the same (sunk 30 of 40 on both trees;
  all six moves played); calamari, treehills, kelpline, bluestone hash-identical, `_keepLine` reached 0 times there.
- The tests are honest: on the old boss.js 'rolls' is 2/6 (the 8 named scenes 8 of 8 dead) and 'ease' fails on lava
  alone; at the head 6/6 and 5/5. The push's cost: 0.017 to 0.032 ms average, 0.14 to 0.20 ms p99 (ruling 30 met).
- THE MAJOR (older; the builders' Open 1 shown in mid-roll): a roll or dash the boss SHOVES without bending its
  line is never asked. `boss.js:340` calls `_keepLine` only if the line was bent; a push along the line, or a slide
  by another way, moves the kid 0.13 m a frame for two or three frames and the roll ends in the lava with the stick
  LET GO. 3 in 12,390 presses made in a scene's first frames (mine0.mjs SEED=44105 ids 3942 and 6691, dualies at a
  charge; SEED=44106 `N=700 HZ=60 MO=charge AFTER=free,boss` id 1512, a Dash Pellet). Each is dry with the push off
  for the whole scene and dry with it off from the press on; all three die at 938f088a as well.

## Rulings
**Ruling 42 (proof b of A6.18).** The 6 deaths left in dashp.mjs are the trial's own walk into the lake (one
direction held blindly for 1.6 s; all 6 die with the push off after the roll): proof b is met.

**Ruling 43 (bent OR shoved: this round).** Ruling 28 is widened: while the boss's push has a body in hand
(`_pushOne` runs for it), the line of its roll or dash never leads off its floor, whether the boss bent that line or
only shoved the body along it. The price is accepted: a kid's own roll or dash toward a lip, pressed while the boss
has it in hand, goes on along the lip or ends at it, as its walk has since A6.3. A roll pressed when the boss no
longer touches the kid is the kid's own, also right after a shove (the reviewer's fourth minor: no order).

**Ruling 44 (noted, no order; batch 6).** (a) pushOk refuses any drop over 0.5 m, dry or not: a kid in the boss's
hand cannot roll or walk off the Pour Floor's dry 0.6 m step (pushOk should tell a dry drop from the lava).
(b) A body the boss comes over while it turns on the spot can be over 0.3 m deep for 0.55 to 0.63 s (two cut rolls
in 25,830 presses; an idle kid there 0.50 to 0.53 s): with ruling 26, look for a way out in every frame for a body
that deep. (c) One net to-and-fro of a dash at a charging boss on some seeds (6181 at 30 Hz, 44801 at 60 Hz), the
same on 938f088a.

## The order, A6.21
One builder; small. Under `src/` ONLY `src/boss/boss.js`, tagged `[b5-caldera]`.
1. By ruling 43, at the call of `_keepLine` in `_pushOne`: the line is asked in every frame the push has the body in
   hand (`if (D) {` in place of `if (bent || (D && (D.x !== Dx || D.z !== Dz))) {`: the builders' own variant of
   Open 1, tried by the second builder and by the reviewer in scratch trees, NOT yet in the branch). Keep what
   `_keepLine` needs of the pressed line (`E.ox`, `E.oz`: no farther along the lip than the kid's own press had);
   take out what is then dead. Think about, and answer each in the report with what you measured:
   - the three named scenes live, with the stick let go;
   - a roll ALONG a lip beside the boss still goes on (your own row: at least 0.86 of the free way) now that every
     in-hand frame asks, and a line the boss never touches is identical to the bit (far.mjs);
   - how many of a kid's own rolls and dashes pressed in the boss's hand are now turned or cut, and how far they
     still go (the price of ruling 43, in numbers; the reviewer: all lava deaths in the charge set 68 to 58);
   - deep spells over 0.3 m: not longer and not more than at 6e40815d (the reviewer's second minor is the measure);
   - 30, 60 and 144 Hz; twins, dualies, the Dash Pellet, an air dash; a real stick (stick.mjs);
   - the bots' dash check (A6.16, seeds 24, 31, 39) and the cost (ruling 30: avg <= 0.15 ms, p99 <= 0.5 ms).
2. Tests, `tools/botlab/tests/boss-push.js` part 'rolls': the three scenes by name (they must die on 6e40815d's
   boss.js and live on yours: show the run); dualies as a kind of their own; for every push-only death the row
   lists, the same scene once more with the push switched off from the press on, so a kid shoved BEFORE its press
   (its own roll: ruling 43) is told apart from one shoved IN its roll; that kind is printed as information and
   does not fail the row. The push-only death count itself is not loosened. Options written after a comma
   (`only=rolls,seed=...`) are either read or fail loudly, never silently dropped. A comment beside the to-and-fro
   and deep rows names the known older seeds (6181, 44801, 44802: ruling 44).
3. Proof, plain node (before = 6e40815d; and 938f088a where a count needs it):
   - the reviewer's mine0.mjs seeds 44105 and 44106 and mine.mjs seeds 44102 to 44104 (25,830 presses): push-only
     deaths, each one left named with its kind (shoved before the press; a walk-off with the stick held);
   - your own.mjs 5511 to 5513 and adv3 7201, 7302 (TWO=1): still 0; stick.mjs 9101 to 9103: still 0;
   - 'rolls' at its default seed and at 6181, 44801, 44802, 44803 at 30/60/144 Hz; boss-push, every default part;
     'ease' at 60 Hz on calamari, treehills and kelpline;
   - 40 seeded Boss matches (dash, twins, default, Mitts squads): over the bound 0, into a solid 0, to and fro 0,
     squad lava deaths 0, stuck over 5 s 0; sunk and downs a match beside 6e40815d's;
   - hashes: calamari, treehills, kelpline, bluestone identical to 6e40815d; Highmark far.mjs identical;
   - bosslava-trace on six seeds (twins and dash among them) with the cost lines; probe-bosscamp on 10 seeds;
     boss-check; boss-wedge `only=turn`.
4. In Electron on this Mac, single runs: `MAP=caldera MODE=boss PAGE=tools/botlab/tests/boss-push.js
   PAGE_ARGS='only=rolls' WATCHDOG=1800000` and one bosslava-trace. Everything else of an Electron gate goes into
   the report under "owed to the Mac mini" with the exact command lines, as ONE complete list for A6.18 and A6.21
   together (the Mac mini is paused by the user: queue NO job).
Report: `LEAD-REPORT-A6-21.md` (a NEW file).

If the variant brings anything the proof forbids (a roll along a lip stopping beside the boss, a body over the
bound or in a solid, a new to-and-fro, the fight changed), put `src/boss/boss.js` back to 6e40815d's and say exactly
what you found: then A6.18 ships as it is and the shoved line goes to batch 6 with your evidence.

Then a short read-only review.
