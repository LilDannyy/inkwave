# A6.18: the boss never bends a roll or a dash off its floor (the lead, 2026-12-23, 23:45)

Branch `b5-caldera-a6-18`, worktree `/Users/danielosling/Desktop/1/st-b5-caldera-roll`, cut from 938f088a (code 34b93868).
This file is the binding order for the round; it is a file of its own so that the branches merge without a conflict in
LEAD-NOTES.md. The lead copies it into LEAD-NOTES at the release merge.

## What the boss half of review 6 found (first reviewer, the push on Highmark; verified)
Files: `out/accept6-boss/review-boss-push.json`, `out/accept6-boss/verify-push.json`; the trial scripts in
`review-tools/accept6-boss/push/` and `verify-push/`; logs in
`/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/accept6-boss-push/` and `accept6-boss-verify-push/`.

The eased push is sound for every body that stands, walks, swims, hops or leaps with the Mitts: 110 seeded matches and
5376 directed bodies, 0 over the bound, 0 into a solid, 0 to and fro, 0 squad lava deaths; the fight is still a fight;
the minute-long stand is gone.

**One major, new in this round's code (c1db6967):** `src/boss/boss.js` `offRoll` (line 44; called at 247 and 297) writes
into `wr.dodgeDir` / `wr._dodgeDir` / `wr.dashDir` themselves, so a Twinfire roll or a Dash Pellet that touches the boss
is bent for the rest of its length, also after it has left the boss. The guard after it ("the velocity it keeps never
leads off its floor", the `_keeps` block at 315 to 324) cuts only `a.vel`, and `weapons.js` (607, 653) writes `a.vel`
anew from the bent line in the next frame (`actor.js` 337, 352). So a kid who rolls or dashes at the boss near a lip
slides along the lip out of the player's control and into the lava with the stick pointing inland.
- Reviewer, `adv3.mjs SEED=7201`, 600 bodies with no brain: 8 lava deaths (3 roll, 5 dash) that the same run without
  the boss's body does not have; 0 at acadd191. The same 8 in Electron.
- Verifier, `own.mjs`, one press within 60 degrees of the boss: starting within 1 m of the lava (seed 5513, 2400
  scenes) 106 deaths, 73 only with the push, 75 only because of the bend; against a WALKING boss 35 of 600 rolls and
  24 of 600 dashes die only with the push (about 6 %). At 144 Hz 65 / 50 of 1200, at 30 Hz 60 / 45. In Electron: roll
  17 deaths of 200, 14 only because of the bend; dash 16, 11.
- The bots' ground-dash deaths of A6.13 (seeds 24, 31, 39) have the same cause. A6.16 (kits/dash.js, a bot's own
  check) does not mend it for a player, nor for a Twinfire roll.
- The reviewer's patch (`review-tools/accept6-boss/push/PROPOSED-roll-edge.patch`: in `_pushOne`'s `if (S)` block, the
  same rule applied to the roll's / dash's own line) takes the push's own deaths to 0 in every set it was run on, in
  plain node at 30, 60 and 144 Hz on Highmark. Giving the line back once the body is clear of the boss
  (`roll-line.patch`) also gives 0 deaths, but boss-push 'ease' then fails 7 of 7 sites on to-and-fro: NOT that way.

Minors of the same review, and what the lead rules on each:
1. boss-push 'ease' drops the lava death of a body that moves itself (`own`), so its roll case cannot fail on the
   fault above: mend the test (item 2 below).
2. A super jump that lands in the boss (0.57 and 0.60 s deep) and a hovering special the boss walks under (2.1 s) stay
   deep, and the trace does not judge airborne bodies: ruling 7 is about bodies on the floor. Batch 6; this round only
   says so in bosslava-trace's line and lists the airborne spells as information.
3. The push-cost line has no room (0.77 ms under a load of 23, 0.49 on the Mac mini, limit 0.5): item 3 below.
4. The boss turned to and fro on the spot for 10.07 s once in 110 matches (seed 90418 SUB=dash, t 42 to 52, at
   (-8.55, 1.2, -28.4); older than A6.13): batch 6, with ruling 26.
5. A held body's take-back (`_pushOne`, the k = 0 branch, `tx = E.x; tz = E.z`) ends on spots pushOk refuses, up to
   8 cm, 58 times in 110 matches; none fell. See ruling 29.

## Rulings
**Ruling 28 (the dash question of ruling 25, answered).** The boss may turn a roll or a dash the way a wall does, but
the turned line is held to the same rule as the velocity (the A6.3 rule): it never leads off its floor. Where the
line as the boss has bent it leads onto a spot the stage refuses, the part of it toward the missing floor is taken
out, and if that is not enough the line is stopped (the kid stops at the lip, as at a wall). This holds for a player
and for a bot, for `dodgeDir`, `_dodgeDir` and `dashDir`. A roll or a dash that touches the boss far from any refused
spot does not change by a bit against 938f088a.

**Ruling 29 (the take-back).** The held branch's take-back puts a body back where it stood by itself one frame
before. That is not a push onto a refused spot, and it stays as it is: no change of behaviour. The comment at that
branch says so, and bosslava-trace's line "the push never moves a body onto a spot refused" is made honest: it counts
EVERY move of the push (not only those over 0.12 m), with the take-back listed apart as information.

**Ruling 30 (the cost line).** The push's cost is judged by a real match: `boss._pushActors` timed in bosslava-trace,
average at most 0.15 ms and p99 at most 0.5 ms a frame. The set-up of review-tools/push-cost.js "8 bodies 1.6 m deep"
stays as information with a ceiling of 0.8 ms.

## The order
One builder. Under `src/` ONLY `src/boss/boss.js` changes (`_pushOne`, and a helper beside `offRoll` if you want one),
each hunk tagged `[b5-caldera]`. Not `bossBrain.js`, not `weapons.js`, not `kits/dash.js` (round A6.16 is in it), not
`actor.js`, not pushOk or `lava.js`. If the mend truly cannot live in boss.js, stop and report.

1. **The mend, by ruling 28.** Start from the reviewer's patch; judge it yourself before you keep it. Think about,
   and answer each in the report: the first speed each line really has (`dashV0`, the roll's
   `rollDist / (0.7 * rollTime)`, the `12` for `wr.dodge`: check them against weapons.js); a roll that runs ALONG a
   lip beside the boss (it must go on along the lip, not stop); a line cut to nothing (what the kid then does for the
   rest of the roll's time, and whether the roll's end-lag leaves it standing in the boss: the push must still ease it
   out, and nobody stays over 0.3 m deep for more than 0.5 s); the line cut in one frame and the boss bending it again
   in the next (no to-and-fro: boss-push 'ease' counts it); 30, 60 and 144 Hz; two bodies at once; a bot's dash that
   A6.13's `airLanding` and A6.16's ground check have passed (their prediction may now be stricter than the flight:
   that is fine, say what you see on seeds 24, 31 and 39); the other three boss stages (no pushOk there: show that the
   new lines are never reached, and that a seeded Boss match's per-frame hash on each is identical to 938f088a's).
2. **Tests** (`tools/botlab/tests/boss-push.js`; they must FAIL at 938f088a: show the run):
   - part 'ease', `one()`: an `own` body ('kid', 'swim', 'hop', 'roll') that ends in the lava is run again with
     `boss._pushActors` a no-op, and the line fails when that control lives (as `runPair` does in 'prop'); add 'dash'
     beside 'roll'; add 'roll' and 'dash' to prop's behaviours.
   - a new part 'rolls': bodies with no brain (`bot = null`), one press of a roll or of a dash within 60 degrees of
     the boss from 0.1 to 3 m outside its outline, starting within 1 m of the lava or on a lip; the boss standing,
     walking at 3.8 m/s, charging and turning; the stick held at the boss, and let go; at 30, 60 and 144 Hz; the
     reviewer's 8 scenes of SEED=7201 by name. It counts lava deaths that the control without the push does not have
     (0), bodies over the bound, into a solid, to and fro (0 each), and the longest spell over 0.3 m deep.
3. **The trace and the cost, by rulings 29 and 30** (`tools/botlab/tests/bosslava-trace.js`, the comment in boss.js,
   `review-tools/push-cost.js`): every move counted, the take-back and the airborne spells apart as information; the
   push timed in the trace with the two limits of ruling 30.
4. **Proof** (plain node unless said; "before" = 938f088a in a copy under your scratch):
   a. `adv3.mjs SEED=7201`: 8 push-only deaths before, 0 after. `own.mjs` seeds 5511, 5512 and 5513 at 60 Hz, and
      5513 at 30 and 144 Hz: "only with the push" 0 and "only because of the bend" 0 after.
   b. `dashp.mjs` SEED=61 and 611, and the rolls of SEED=612, at the three spots (north causeway, south causeway, the
      head by the shore): deaths only because of the boss 0.
   c. The 110 seeded Boss matches of the review (seeds 90101 to 90140 default, 90201 to 90220 Mitts, 90301 to 90320
      Twinfires, 90401 to 90430 Dash Pellet; `full2.mjs`): 0 over the bound, 0 into a solid, 0 to and fro, squad lava
      deaths 0, bots stuck over 5 s 0; spells over 0.5 s no more than before. The fight against 938f088a on seeds
      90101 to 90120: the boss's HP at the end (median), sunk, downs a match, sweep damage, all six moves played.
   d. `dashm.mjs` seeds 24, 31, 39, 119, 2 (Dash squads; blade 4, 21, 42, 41; mitts 115 as A6.13's report names
      them): the squad's ground-dash lava deaths before and after.
   e. boss-push, every part, on Highmark at 60 Hz, 'ease' and 'rolls' at 30 and 144 Hz too; bosslava-trace on 12
      seeds (0 bad moves by the honest count); probe-bosscamp 7/7 on 20 seeds; boss-check caldera 6/6; boss-wedge
      `only=turn`.
   f. The other three boss stages: a seeded Boss match each, per-frame hash identical to 938f088a.
   g. In Electron on this Mac, ONE run each: boss-push 'rolls' and 'ease' at one site, bosslava-trace once. The rest
      of an Electron gate goes into the report under "owed to the Mac mini" with the exact command lines (the Mac
      mini is paused by the user: queue NO job, wait for none).
5. **Report**: `LEAD-REPORT-A6-18.md`, a new file, in COMMON.md's format: what changed with file:line, the counts
   before and after, the answers to the "think about" list, the "owed to the Mac mini" lines, an honest open list.

Then a read-only code review with its own trials (other seeds, other spots, a real stick through PlayerController
where the harness allows it).

## Not this round (batch 6, with ruling 26)
The airborne spells (a super jump landing in the boss, a hovering special the boss walks under); the boss turning to
and fro for up to 10 s on a path whose first waypoint it never starts toward (count the time without 0.3 m made
whatever the turn does, and after about 4 s take the detour heading or a new goal).
