# A6.15 accepted; A6.19: a held body follows its floor down too (the lead, 2026-12-24, 02:30)

Branch `b5-caldera-a6-15`, worktree `/Users/danielosling/Desktop/1/st-b5-caldera-crown`. This file is the binding order
for round A6.19 (a file of its own, so the branches merge without a conflict in LEAD-NOTES.md).

## A6.15 came back: ACCEPTED at d878dfe0 (code cc3a52a9 + the test mend 8ae5cf1b)
Builder's report `LEAD-REPORT-A6-15.md` (two builders); code review `review-tools/a6-15-review/review-a6-15.json`
(its trial pages beside it; logs in
`/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-15-review/runs/`): PASS, no blocker, no
major, three minors. Under `src/` only `src/game/bubbleHold.js` changed (+49 -9).
- The squeeze through the lookout's crown is gone. The reviewer's own 6960 trials (both organs; LOW, rise, HIGH,
  fall; kid and squid; placed and really blown bubbles; 30/60/120 Hz): nobody standing, walking back or walking in
  died or went through or over the crown; the 60 Hz half on eeda2456: 37 deaths, 125 through the crown, 37 in a
  solid. The builders' 5040 trials: 0 through the crown (19 to 71 a run before).
- A bubble is still a wall: 0 through in open floor, walled lanes and real terrain for a kid, a squid, hops, Twinfire
  rolls, the Dash Pellet and the Zipline on caldera and Halyard (the old file let 24 and 28 of 480 through the
  lanes). Ruling 21's fallback was not needed and is not in.
- No bubble, no change (seeded Turf Wars hash-identical). Cost with four bodies held: +0.013 to +0.109 ms at the
  median, under the 0.3 ms limit.
- Tests: the new parts 'crown' and 'walls' 23/23 at 60 and 30 Hz, 2/23 on the old file (the 2 are set-up lines);
  bubble-push whole: caldera 140/140 and Halyard 81/81 in node, 78/78 and 81/81 in Electron; sub-dash 48/48,
  sp-rules 45/45, lava-audit 47 e 2/2, caldera-pocket 8/8, net-blower-team 6/6, net-bubble-size 24/24 plain and
  lagged, net-bubble-roll 7/7 (its 6/7 was the test's fault: the autopilot's own Zooka held the trigger; mended in
  8ae5cf1b and shown on the old tree too).

## Rulings
**Ruling 36 (the north flat).** The lookout's open north flat is an ordinary edge: a bubble may ease a kid out over
it onto Organ B's dry top, as pushOk allows everywhere (a drop of up to 0.5 m onto dry floor), and as before the
round (376 of 2520 standing kids in the builders' trials, 19 of 640 in the reviewer's; every one alive on dry
floor). No code. The 9 deaths in 5040 trials are the trial's own straight walk home into the lake (0 of 5040 with
that walk stopped once the kid is off the top). Point a of A6.15 is met.

**Ruling 37 (the fall: this round).** A body a bubble holds on a floor that SINKS goes down with its floor, as it
goes up with one that rises. (New with A6.15, the reviewer's first minor: in the lava's fall a held kid stood in the
air over the sinking lookout, feet 0.35 m over the deck, then dropped 0.36 m and 0.34 m aside in one frame; 1 of
320 placed trials at 60 Hz and at 30 Hz, 0 of 320 at eeda2456. Nobody died.)

**Ruling 38 (noted, no order).** A kid wedged in a pocket of the crown stands still under the bubble until it
drifts off or pops (ruling 21's "the body stays"): accepted. On Halyard, which answers no pushOk, a bubble still
eases kids off the piers into the sea (46 before, 42 now, all modes together): older than the round; batch 6 (a
general pushOk for a stage's sea). bubble-push.js on caldera no longer fits a 900 s watchdog in Electron: the final
record runs it as two calls (`hz=60` and `hz=30`) with WATCHDOG=1800000 and counts a log without a RESULT line as a
failure.

## The order, A6.19
One builder; small. Under `src/` ONLY `src/game/bubbleHold.js`, tagged `[b5-caldera]`.
1. By ruling 37: where a grounded body is held (`hit === 2`, and wherever else the hold keeps `_p.y`), it follows the
   floor under its mark DOWN as `lift()` follows it up: never more than 0.05 m over its floor while grounded, no
   one-frame drop. Think about, and answer each in the report: the floor under the MARK at its own x, z (not the
   collision's raw spot, which may be off an edge: a held body must not be stepped down off a ledge, that would let
   it through the wall the bubble is); a Pumice stone that sinks under a held kid (it goes down with the stone: the
   stage's game, as without the bubble); a body the bubble holds on a climb or in the air (unchanged); the rise
   (unchanged: feet never under the deck); 30, 60 and 120 Hz; online (the mark's `tp`).
2. Tests, `tools/botlab/tests/bubble-push.js`, part 'crown': rows in the FALL (lava t 66 to 72; both L organs; a
   standing kid and one pressing into the bubble; placed bubbles and one really blown): while grounded the feet are
   at most 0.05 m over the deck, no frame moves the body over the bound, 0 deaths, 0 through the crown. They must
   FAIL on d878dfe0's bubbleHold.js (show the run).
3. Proof, plain node (before = d878dfe0): the reviewer's case `review-tools/a6-15-review/my-crown*.js` run "keep60"
   (the kid at y 4.275 over a deck at 3.923) gone; 640 placed trials in the fall at 60 and 30 Hz: 0 with feet over
   0.05 m above the deck (before: count them); the parts 'crown' and 'walls' at 60 and 30 Hz all pass; the whole
   bubble-push.js on caldera and on Halyard as before (140/140, 81/81 plus your rows); the walled lane: nobody
   through; two seeded Turf Wars without a Bubble Blower on caldera and Halyard hash-identical to d878dfe0; the
   cost with four bodies held still under +0.3 ms.
4. In Electron on this Mac ONE run: `MAP=caldera PAGE=tools/botlab/tests/bubble-push.js PAGE_ARGS='hz=60;n=40'
   WATCHDOG=1800000`. Everything else of an Electron gate goes into the report under "owed to the Mac mini" with the
   exact command lines, together with A6.15's own owed lines (the Mac mini is paused by the user: queue NO job).
Report: `LEAD-REPORT-A6-19.md` (a new file). Then a short read-only review.
