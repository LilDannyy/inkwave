# A6.20 came back and is accepted; A6.22: no held body left at a height with no floor over a sinking stone (the lead, 2026-12-24, 06:05)

Branch `b5-caldera-a6-15`, worktree `/Users/danielosling/Desktop/1/st-b5-caldera-crown`. This file is the binding order
for round A6.22 (a file of its own, so the branches merge without a conflict in LEAD-NOTES.md). A6.21 is the boss
round in the other worktree; there is no A6.22 there.

## A6.20 came back (code a24a2d8a, head 5883a130): the stone beside the shore is mended for most, two cases are left
Builder's report `LEAD-REPORT-A6-20.md`; code review `review-tools/a6-20-review/review-a6-20.json` (its pages, scripts
and its prototype patch beside it; logs in
`/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-20-review/runs/`): REDO, no blocker,
TWO majors (both older than the round: the same trials hang on 65da4611), four minors. Under `src/` only
`src/game/bubbleHold.js` changed (+23 -4).
- The stone: the builder's nine paired runs (8100 trials): over 0.1 s in the air 86 before, 7 now, all 7 pressing
  kids at a static kerb or coping. The reviewer's own 6030 trials (six seeds, 60/30/120 Hz): 58 before, 5 now.
- Still a wall: my-wall on caldera and Halyard at 60/30/120 Hz: 0 through, every row identical to 65da4611; steps
  0 through; depth into one bubble at rest at most 0.20 m before and after.
- Nothing else moved: the lookout 0 in the air at 60/30/120 Hz; part 'stone' 2/6 on the old file, 6/6 at the head;
  bubble-push whole in node: caldera 84/84 at 60 and at 30 Hz, Halyard 82/82; Turf War hashes identical to
  d878dfe0; the builder's Electron run caldera `hz=60;n=40`: 84/84.
- MAJOR 1: a STANDING kid still hangs up to 0.44 m over a sinking stone for 1.9 s where a kerb is within a step's
  height of its foot: `lift()`'s first probe (a step UP) finds the kerb's rim and returns before it asks the floor
  below. my-sink.js 30 Hz `SEED=632 seed=556`: race5, start (-23.615, -2.752), r 2.1 (trace `runs/tr3-race5`); and
  60 Hz `SEED=611 seed=31337`: a walking kid on race5~ at (21.838, 0.149), 0.25 m, 1.07 s (`runs/tr2-race5`).
- MAJOR 2: `aside()` gives up where the walls push the lower body UP off a kerb's corner (collideBody moves a body
  aside only where the contact normal is fairly level): first "does not fit" with 0.008 to 0.049 m, later "too far"
  with 0.45 m (the kerb's far side). my-sink.js 30 Hz `SEED=632 seed=556`: race1~, start (19.109, 13.664),
  pressing: 0.438 m, 2.13 s (`runs/tr3-race1`; my-pocket.js at that spot: the nearest spot that fits is 0.05 m
  away at t 71.83, 0.13 m at 72.1, 0.30 m at 73.4).

## Rulings
**Ruling 45 (A6.20).** Accepted as built (a24a2d8a) and merged into `b5-caldera-final` with A6.19. The two lines
the builder left to me: (a) the one `sink.js` trial at 0.117 s (seed 407, 60 Hz) is the bubble's ordinary push at a
STATIC coping, the same seven frames on 65da4611: accepted, it is not the sinking floor. (b) The built dearest
cost scene (four bodies all put aside in every frame: +0.36 ms over d878dfe0) is accepted as a built case; the
limit of +0.3 ms at the median holds for the four usual scenes (at most +0.13).

**Ruling 46 (this round).** A body an enemy bubble holds on a sinking floor is never left at a height where there
is no floor. Two cases, each with ruling 40's limits unchanged (no more than SLIDE, 0.1 m, in one frame in all;
only onto a spot where the body fits; only onto the same floor; never onto a spot the stage's pushOk refuses from
one it allows; never THROUGH a bubble):
(a) a kerb or lip within a step's height of the mark that the body did NOT step onto does not end `lift()`: it
    goes on and asks the floor below;
(b) where the wall's own answer is too far or does not fit at the lower floor, the body goes to the NEAREST spot
    that fits within what is left of SLIDE in this frame.

**Ruling 47 (noted, no order; batch 6).** (a) A pressing kid half up a STATIC kerb or coping beside a stone, held
beside it at the kerb's height (the report's causes A and B: up to 2.58 s, 0.80 m; reviewer: race1 y 1.5, 1.33 s):
older, a static lip; likely mend "a held grounded body with no floor under it at its new height goes back to its
mark's height". (b) A squid pressed at a static step's face, 0.29 m: older. (c) Kids that go under with a stone
behind a bubble (109 of 6030 free trials, 112 before; a replay of the same keys without the bubble lives): a
bubble is a wall on a sinking stone too, and who stays behind it goes under with the stone: accepted as play. The
one part of it for batch 6: a bubble's push that sets a standing kid from a kerb ONTO a stone in its last seconds
(pushOk during the warning), with the bots' own "back onto doomed floor" item.

**Ruling 48 (the end of the bubble rounds).** A6.22 is the LAST round on bubbleHold.js before Highmark's record.
Whatever it leaves that is no blocker goes to batch 6 with its evidence.

## The order, A6.22
One builder; small. Under `src/` ONLY `src/game/bubbleHold.js`, tagged `[b5-caldera]`.
1. By ruling 46, in `lift()` and `aside()`: start from the reviewer's working prototype
   `review-tools/a6-20-review/prototype-fix.patch` (both mends: `lip` goes on to the downward probe unless the body
   stepped up; a ring search of 0.02 m steps up to `SLIDE - m.aside`, 16 directions, `fits()` at the low floor,
   then the same floor probe and pushOk as now). On the reviewer's seeds it took the cases over 0.1 s from 2 to 0
   of 1350 (30 Hz, seed 556) and from 2 to 1 of 720 (60 Hz, seed 31337; the one left is the pressing kid up on the
   kerb at y 1.5, ruling 47 a), with bubble-push caldera 60 Hz 84/84. It was NOT run at 120 Hz, on Halyard, on
   my-wall, for cost, for the hash or for the depth into a bubble. Think about, and answer each in the report with
   what you measured:
   - (a) and the RISE: a floor that rises under a standing body's mark (Organ L in the rise, A6.15's rows; a stone
     is never rising, an Organ is) also gives a higher hit with the body not "up" in that frame: what does the
     downward probe then find, and is every A6.15 and A6.19 row unchanged;
   - (b) WHICH WAY the ring search goes: the nearest spot that fits may lie toward the bubble, toward the lava side
     of the stone, or off the stone. The probe and pushOk stand as now; say whether a preference is needed (first
     the way collideBody pointed, or away from the nearest bubble's middle) and show the numbers either way: the
     deepest a body gets into a bubble over a whole sinking against a24a2d8a (one bubble at rest: 0.20 m; two or
     drifting: 1.19 m placed, 2.01 m blown), with no row rising by more than 0.15 m, and nobody out at a bubble's
     far side who was not there on a24a2d8a (the reviewer's race1 trial, age 60 Hz, is the one to read again);
   - the COST of the search: it may run only in the refused case. The four usual scenes stay under +0.3 ms at the
     median over d878dfe0. Build the dearest scene for the search as well (four bodies, the search running in
     every frame with no spot found): if that comes to more than 1.0 ms in all, bound it (8 directions, or one
     search in three frames) and say what the bound costs in trials;
   - a static step or kerb with no sinking floor (A6.20's row: kid 1 frame, squid 0.29 m): no worse;
   - 30, 60 and 120 Hz; kid and squid; online by reading (`lift` is skipped when `netTp` changed).
2. Tests, `tools/botlab/tests/bubble-push.js`, part 'stone': three more fixed trials at 60 and 30 Hz: the standing
   kid on race5 from (-23.615, -2.752) with r 2.1; the walking kid on race5~ at (21.838, 0.149); the pressing kid
   on race1~ from (19.109, 13.664). Each over several bobs of the bubble as the part does now. They must FAIL on
   a24a2d8a's bubbleHold.js (show the run) and pass on yours.
3. Proof, plain node (before = a24a2d8a's file, i.e. head 5883a130; and d878dfe0 for the hash):
   - the reviewer's `my-sink.js` (review-tools/a6-20-review; its n.sh and a.sh to i.sh show how it was run) with
     its six seeds 31337, 27182, 16180, 14142, 555, 556 at 60, 30 and 120 Hz on both trees: every case over 0.1 s
     that is left named one by one with its cause; none may be a body over a sinking stone at a height with no
     floor, other than ruling 47 a's pressing kid up on a static kerb;
   - your own a6-20 pages (park-dg, age-dg, sink2, sink3), the twelve ordered runs: no case that was not among the
     7, and row 7 (park 30 Hz, seed 5077, race1) traced again;
   - `my-fall.js` (the lookout) at 60, 30 and 120 Hz: still 0; A6.15's rise rows still pass;
   - the walls: `my-wall.js` (review-tools/a6-15-review) on caldera and Halyard at 60, 30 and 120 Hz and the steps
     at 60, 30 and 120 Hz: nobody through who was held on a24a2d8a;
   - the whole bubble-push.js on caldera at 60 and 30 Hz and on Halyard: all pass;
   - two seeded Turf Wars without a Bubble Blower on caldera and on Halyard: hash-identical to d878dfe0;
   - the cost lines of item 1.
4. `LEAD-REPORT-A6-20.md` section 3: put right what the review's first minor says (a standing kid WAS left; cause C
   began at 0.05 m). The round's own report: `LEAD-REPORT-A6-22.md` (a NEW file), with ONE complete list "owed to
   the Mac mini" for A6.15, A6.19, A6.20 and A6.22 together (exact command lines).
5. In Electron on this Mac ONE run: `MAP=caldera PAGE=tools/botlab/tests/bubble-push.js PAGE_ARGS='hz=60;n=40'
   WATCHDOG=1800000`. The Mac mini is paused by the user: queue NO job.

If the mend does not come clean within about an hour (somebody through a bubble, a walls row failing, a body in a
solid, a body deeper in a bubble by more than 0.15 m), keep the half that is clean ((a) alone, if (a) alone is
clean) or put `src/game/bubbleHold.js` back to a24a2d8a's, and say exactly what you found: then A6.20 ships as it
is and the rest goes to batch 6 with your evidence (ruling 48).

Then a short read-only review.
