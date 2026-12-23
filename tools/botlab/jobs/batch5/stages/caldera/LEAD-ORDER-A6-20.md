# A6.19 came back; A6.20: a held body beside the shore sinks with its Pumice stone (the lead, 2026-12-24, 04:10)

Branch `b5-caldera-a6-15`, worktree `/Users/danielosling/Desktop/1/st-b5-caldera-crown`. This file is the binding order
for round A6.20 (a file of its own, so the branches merge without a conflict in LEAD-NOTES.md).

## A6.19 came back (code 6377d891, head 65da4611): the lookout is mended, a stone beside the shore is not
Builder's report `LEAD-REPORT-A6-19.md`; code review `review-tools/a6-19-review/review-a6-19.json` (its pages, its
scripts and its prototype patch beside it; logs in
`/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-19-review/runs/`): REDO, no blocker,
ONE major, two minors. Under `src/` only `src/game/bubbleHold.js` changed (+15 -7).
- The lookout (ruling 37's own case): both L organs, the reviewer's 594 trials in the fall (standing, pressing,
  walking; kid and squid; placed and blown; 30/60/120 Hz): 0 with feet over 0.05 m, 0 over the bound, 0 deaths,
  0 through the crown. Before: 48 and 45 of 234 in the air, up to 0.45 m and 3.4 s. Organs A and B: only short
  cases, nearly all one frame at an edge or a collar step.
- Still a wall: nobody through at 60 and 120 Hz on caldera and 30 Hz on Halyard; steps of 0.2 to 1 m, 432 cases a
  rate: 0 through. The new 'crown' rows: 2/10 on the old file, 10/10 at the head. bubble-push whole in node:
  caldera 82/82 at 60 Hz, Halyard 81/81. No bubble, no change (hashes identical to d878dfe0).
- THE MAJOR: on a sinking Pumice stone beside the shore a held kid or squid still stands in the air, up to 0.45 m
  for up to 2.1 s. `lift()` lowers the mark only if the body fits at the mark's own x, z; beside the shore the
  lower body touches the rock by a few cm, `fits()` says no, the mark stays up and the stone goes on down. It needs
  neither pressing nor two bubbles (my-park.js, 60 Hz seed=74: a STANDING kid on race5 at (-23.172, -0.861), one
  bubble of r 2.1: feet at 0.846 over a stone at 0.403, 1.7 s). Over 0.1 s: 26 of 1800 at the head, 30 of 1800 on
  d878dfe0: older than the round, and the round hardly changed it. The builder's own sink.js with seeds 88 (60 Hz)
  and 1234 (30 Hz): 2 of 40 each, 0.44 m, 1.3 to 1.9 s (the report said 0 and one 0.18 s case).

## Rulings
**Ruling 39 (A6.19).** The lookout half of A6.19 is accepted as built (6377d891). It is merged together with
A6.20, or alone if A6.20 does not come clean.

**Ruling 40 (the stone beside the shore: this round).** Where the floor under a held body's mark has sunk and the
body does not fit at the mark's own x, z at the lower height, THE WALL PUTS IT ASIDE AS IT DOES WITHOUT A BUBBLE,
and the mark goes with it: walls come before the bubble. Never by more than SLIDE (0.1 m) in one frame, only onto
a spot where the body fits, and only onto the same floor (not off the stone, not onto a spot the stage's pushOk
refuses where the mark's own was allowed). A body is never carried THROUGH a bubble by it (in at one side and out
at the other).

**Ruling 41 (noted, no order).** (a) Two enemy bubbles from two sides shaking a standing kid to and fro (2 of 80,
the same 2 on d878dfe0): older; batch 6. (b) A kid who hops and lands against a bubble counts as grounded up to
0.09 m early (0.15 m at HIGH) for about a frame: accepted. (c) A hopping kid hanging up to 1 s between a bubble
and the crown at HIGH (bubble-push `hz=30;seed=332`, row 'crown 30 Hz ... hopping, HIGH'; identical on d878dfe0):
older; batch 6 (the airborne `hit === 2` branch). This round only writes the seed beside that row.

## The order, A6.20
One builder; small. Under `src/` ONLY `src/game/bubbleHold.js`, tagged `[b5-caldera]`.
1. By ruling 40, in `lift()`: start from the reviewer's working prototype
   `review-tools/a6-19-review/prototype-fix.patch` (`G.physics.collideBody` on a copy of the mark at the new floor
   height, own contacts object; taken if it moved no more than SLIDE and fits). It cut the parked-bubble stone
   cases from 26 to 2 of 1800 but was NOT run at 120 Hz, on Halyard, for cost or for the hash. Think about, and
   answer each in the report with what you measured:
   - the floor at the ASIDE spot (the prototype keeps the mark's floor height: probe it; the same floor, not the
     lava beside the stone, and pushOk as ruling 40 says);
   - how far into a bubble the aside moves put a body, summed over a whole sinking (the shore pushes it toward the
     bubble a little every frame): the deepest you measure, and that nobody comes out at the far side;
   - a static step or kerb with no sinking floor (the builder's open item 2: 0.15 m kid, 0.29 m squid over the low
     floor while pressed): does the rule mend it, leave it, or make it worse;
   - the lookout and the rise unchanged (A6.19's and A6.15's rows); 30, 60 and 120 Hz; kid and squid; online (the
     mark's `tp`); the cost (collideBody only in the refused case).
2. Tests, `tools/botlab/tests/bubble-push.js`: a STONE part (or rows in 'crown'): a bubble at rest beside a kid
   standing, and one pressing, at the shore side of a sinking stone (the reviewer's spots: race5 at
   (-23.172, -0.861) with r 2.1; a squid on race7; at least three fixed spots, 60 and 30 Hz): while grounded the
   feet are never more than 0.05 m over the floor for longer than 0.1 s; 0 deaths the same trial without the bubble
   does not have; nobody through the bubble. They must FAIL on 65da4611's bubbleHold.js (show the run). Beside the
   row 'crown 30 Hz ... hopping, HIGH' a comment: seed 332 hangs 1 s, older, ruling 41 c.
3. Proof, plain node (before = 65da4611; and d878dfe0 for the hash):
   - the reviewer's `my-park.js` 60 Hz seed=74 and `my-age.js` seed=75 at 60 and 30 Hz, and two more seeds each:
     every case over 0.1 s that is left named one by one with its cause (the prototype left 2: a kid on a static
     coping lip at y 1.4 beside the stone; 0.09 m for 0.17 s);
   - your `a6-19/sink.js` with seeds 88 (60 Hz), 1234 (30 Hz) and three more a rate: 0 over 0.1 s;
   - the reviewer's `my-fall.js` (the lookout) at 60, 30 and 120 Hz: still 0;
   - the walls: the reviewer's `my-wall.js` (review-tools/a6-15-review) on caldera and Halyard at 60, 30 and
     120 Hz: nobody through, apart from the one hopping squid the Halyard lane row counts on every tree
     (depth 0.01 m);
   - the whole bubble-push.js on caldera at 60 and 30 Hz and on Halyard: all pass;
   - two seeded Turf Wars without a Bubble Blower on caldera and on Halyard: hash-identical to d878dfe0;
   - the cost with four bodies held: still under +0.3 ms at the median.
4. Put `LEAD-REPORT-A6-19.md` right where the review's second minor says (section 3's stone row and the Open list:
   the counts over several seeds). The round's own report: `LEAD-REPORT-A6-20.md` (a NEW file), with ONE complete
   list "owed to the Mac mini" for A6.15, A6.19 and A6.20 together (exact command lines).
5. In Electron on this Mac ONE run: `MAP=caldera PAGE=tools/botlab/tests/bubble-push.js PAGE_ARGS='hz=60;n=40'
   WATCHDOG=1800000`. The Mac mini is paused by the user: queue NO job.

If the mend does not come clean within about an hour (somebody through a bubble, a walls row failing, a body in a
solid), put `src/game/bubbleHold.js` back to 6377d891's and say exactly what you found: then A6.19 ships as it is
and the stone goes to batch 6 with your evidence.

Then a short read-only review.
