# A6.6 — Highmark Foundry, fix round A6: the Bubble Blower's bubble is a wall to every enemy move, on every stage (Opus, 2026-12-22)

Worktree `/Users/danielosling/Desktop/1/st-b5-caldera-eng3`, branch `b5-caldera-eng3`, from b5-caldera-art 50cc16b3.

## Part 1. The bubble's wall
Two builders. The first (cut off by the crash) left dd67bbb8 and 7ba9bc31 and no report; I read them against the order, ran every
gate, and changed **no game code**: `git diff 7ba9bc31 HEAD -- src` is empty. Mine: more cases in `tests/bubble-push.js`, three faults
in `tests/net-bubble-roll.cjs` (it had never passed), `review-tools/bubble-bots.js`, this report. So every run at 7ba9bc31, 022f4aa8, 9765f040 or 266ffa03 ran the
head's game. All gate runs were on the Mac mini: JOB-60 to JOB-64 (`bluestone/results/` on `botlab-b5-bluestone`).

### What the roll did at 50cc16b3: the review's issue 1 is TRUE (JOB-61, JOB-63: the head's bubble-push.js on a `git archive` of 50cc16b3)
Where the body ends along its way, metres from the bubble's middle (negative: the side it came from; the rim is at -2.24 for a full bubble and
-1.28 for a 0.9 m one). The same within 0.17 m on Halyard and Highmark and at 60 and 30 Hz, except where two numbers stand (Halyard / Highmark).

| at 50cc16b3, 60 Hz | bubble stands | drifts 0.5 m/s | drifts 1.4 m/s | at the head, all 24 cases |
|---|---|---|---|---|
| one roll, full bubble | 1.06 m deep, back out at -2.24 | same | same | 0.00 m deep, ends -2.24 |
| two chained rolls, full bubble | **out of the far side, +5.45** | **+5.76** | **+6.39** | 0.00 m deep, ends -2.24 |
| one roll, 0.9 m bubble | **out of the far side, +5.38** | **+5.85** | **+6.59** | 0.00 m deep, ends -1.28 |
| two chained rolls, 0.9 m bubble | **+7.33 / +5.90** | **+7.80 / +6.45** | **+8.54 / +7.43** | 0.00 m deep, ends -1.28 |

The new file at 50cc16b3 passes 19/37 on Halyard and 33/57 on Highmark, at 60 and at 30 Hz alike; at the head 37/37 and 57/57. Failing
there besides the rolls (any of the six bubble rows): hop, swim jump, Dash Pellet in the air, Mitts leap (full and low charge), Kraken,
Ink Jet, **Zipline (straight through a full bubble)**, both Tidal slams, a falling kid, Cheer Orb, the boss's knock, the Dualies roll; the climb
(2.06 m deep), the dash from inside, the Pour Floor's four "sideways" cases (the body stayed inside, or came out only once the bubble had drifted off it) and both dashes along an edge
(0.084 m past the floor). So the review named one move of a class: sixteen of the 27 movers failed.

### The hold as built (`src/game/bubbleHold.js`)
- **(a) `holdOut`, from outside.** `holdMark` (actor.js:270) notes where the body stands at the start of its frame; after every step the way
  since the mark is walked in pieces of 0.2 m or less and only its own way into a bubble is taken back, never by more than the piece itself.
  It reads positions, not which move wrote them, so a new kit is held without being listed. Three callers: `subs.blockActor`
  (subs.js:1100: every plain step, and every roll, leap and dash substep), the Zipline's own steps (specials.js:1975), and `_finishFrame`
  (actor.js:1314) for a special that moves the body itself.
- The rim is the bubble's sphere widened by the body's radius, met by the body between its waist and its **feet**: a kid coming over the top must
  clear it with their feet. One that comes down on it is held up and slides off, at most 0.1 m a frame.
- **(b) `easeOut`, found inside** (Bubble.update, specials.js:1150; let go over a body, drifted over it, a landing): straight out, else 45° to either side,
  else along either tangent, the first the stage's `pushOk` takes; at most (run + drift) × dt a frame, all bubbles together. All refused: it stays.
- Where the rim's spot is one the stage refuses and the body's own was not, it goes back to where it stood (item 4; the order said "take away the
  inward velocity only": this does that and also leaves the body on its own last spot, so it cannot end past the floor).
- A dash that starts inside a bubble leaves by any side, no farther than itself; from outside it never crosses. dash.js's comment says so.

### The table of movers
Every row ran from outside at a full (2.1 m) and a 0.9 m bubble, standing and drifting at the body at 0.5 and 1.4 m/s, 60 and 30 Hz, Halyard and Highmark.
"Deepest" is the most past the rim in any of them (allowed 0.2 m), read between frames too. Test lines are in `tests/bubble-push.js`.

| move | its velocity / position is written | held at | test line | deepest, 50cc16b3 → head |
|---|---|---|---|---|
| run; squid, dry and in its ink; hop; swim jump | actor.js `_horizontal`, jump :369, `_integrate` :613 | subs.js:1100 | 95-99 | 0.78 (hop) → 0.006 |
| Twinfire, one roll / two chained | weapons.js `dodgeVelocity` :603, actor.js:337-338 | subs.js:1100 in `_fastSteps` :638 | 100, 101 | 1.06 / 1.12 → 0.00 |
| Dualies roll (off the roster) | weapons.js `dodgeVel` :401 | same | 102 | 0.89 → 0.00 |
| Dash Pellet, ground / air | weapons.js `dashVelocity` :648, actor.js:352 | subs.js:1100 in `_dashSteps` :656 | 103, 104 | 0.00 / 0.58 → 0.003 |
| Mitts leap, full / low charge (there is no other Mitts lunge) | kits/mitts.js:390, held each frame :612 | subs.js:1100 in `_fastSteps` | 105, 106 | 0.50 / 0.18 → 0.008 |
| Cutlass lunge | kits/blade.js:127 | subs.js:1100 | 107 | 0.002 → 0.002 |
| Kraken, hops and dives | specials.js:1546-1555 | subs.js:1100 | 108 | 0.79 → 0.004 |
| Crab Rig; Mega Stamp | specials.js `move`; lunge :1773 | subs.js:1100 | 109, 110 | 0.001 → 0.00 |
| Ink Jet | specials.js:1655-1676 (body) | actor.js:1314 | 111 | 0.47 → 0.002 |
| Zipline | specials.js:1970-1973 (body, own substeps) | specials.js:1975 | 112 | 1.12, through → 0.00 |
| Tidal slam, risen beside it / falling on it | actor.js:1228 (body) | actor.js:1314 | 113, 114 | 1.12 / 1.76 → 0.07 |
| a kid falling on it | actor.js:613 | subs.js:1100 | 115 | 1.56 → over the top |
| Cheer Orb, held up | sp-cheer.js:255 (`pos.set`) | subs.js:1100 | 116 | 1.47 → 0.009 |
| a knock (Bubble Guard, Kraken); the boss's knock | specials.js:526; bossHazards.js:173 | subs.js:1100 | 117, 118 | 0.13 / 0.15 → 0.002 |
| a Bazookarp carrier kicked by its shot | actor.js:339-340 | subs.js:1100 | 119 | 0.03 → 0.00 |
| carried by a floor, 2 m/s (the tower's write) | tower.js:610 | rule b, specials.js:1150 | 120 | 0.001 → 0.00 |
| pushed by another body, 5.5 m/s | match.js:320 (after its frame) | rule b, specials.js:1150 | 121 | 0.16 → 0.16 |
| squid climbing its own ink | actor.js:575 | subs.js:1100 | `climb` | 2.06 → stops 0.08 short |
| super jump's landing; respawn | actor.js:1154; `respawn` | rule b; a real respawn falls onto it, rule a | `land` | out in 0.30-0.33 s; 0.5-0.9 s |

**Left alone on purpose:** a super jump in flight (overhead; it lands where its marker says, a landing in a bubble is rule b, tested), a pipe ride (the
stage owns the body, actor.js:269), a teleport (`netTp`: respawn, the lava's rescue), a remote player's body (its own client holds it).
**No body of its own:** Surf N' Turf throws a buoy; its owner walks. There is no rail ride: a railing is walked on. A Tempest's or Vortex's pull and
the Mega Stamp's lunge add to the velocity and go through the plain step.
**Held only by rule (b):** what moves a body outside its own frame (the soft push match.js:320, the tower match's `_carry` tower.js:610, HULLBREAKER's
body boss.js:200, a railcar's shove, a flying Brolly canopy). The bubble eases back at up to 6 m/s plus its drift; a push slower than that stays within
0.16 m (row "pushed by another body"). **Not proven:** the boss's own body pressing somebody into a bubble faster than that; the boss then wins,
which I think is right (the other choice is a body inside the boss). No scene with the real boss was run; its push is being rewritten in the other worktree.

### The list
1. **Major, the roll:** built, right, tested (above).
2. **Every other mover:** built, right, tested (the table). I added the push from outside the body's frame and the real respawn.
3. **Sideways where straight out is refused:** built (45° and both tangents). Highmark's Pour Floor step, a bubble over a body 0.05 and 0.3 m from the edge, standing or
   drifting: out in 0.37-0.43 s along the edge, never below the floor, at most 0.108 m a frame at 60 Hz (0.128 allowed). At 50cc16b3: never out, or only when the bubble drifted off.
4. **The dash's push at an edge:** built. On the Pour Floor's step the middle stays 0.06 m or more inside the floor (0.084 m past it at 50cc16b3). I added the same dash on 11 straight
   stretches of the island's own edge (over the lake where there is no floor, over 0.6 m and 1.4 m drops): never past the floor; fails at 50cc16b3.
5. **A dash from inside:** built, comment corrected. From 0.8 m off the middle at 0, 0.2, 0.5, 1.0 rad and straight away: out in 0.13 s or so, no farther than a free dash (4.46 m at 60 Hz, 4.25 at 30).
   From outside head on, at 0.2 / 0.6 / 0.9 across, along the surface and between two overlapping bubbles: deepest 0.018 m.
6. **The bubble's own team, shots, bombs:** `own` (new): eight moves through one's own full bubble, end and longest frame the same as with no bubble, to the mm. Shots and bombs: the
   diff touches no line of `shotHit`, `rayHit`, `areaHit` or `_bubbleHit`, and the hold moves only actors; sp-rules, bot-specials and net-blower-team (team fire sets one off) pass.
7. **Bots (information):** four Turf Wars on Halyard, 180 s, two Bubble Blowers a team, dash for all, gauge x3 (`review-tools/bubble-bots.js`, JOB-61 and 62): 44 uses, 62-81 s a match with a
   bubble out. 10 rolls, 32 dashes, 12 leaps; 12 dashes came within 3 m of an enemy bubble; **3 dashes ended on a rim, no roll, no leap**. This is not worth bot code on these numbers.

What a player will notice beyond the roll: a Zipline stops at an enemy bubble and goes off there; a body or a Tidal slam that comes down on one is carried off its side (about 0.4 s from the very top) before it lands.

### Gates
| gate | result | where |
|---|---|---|
| bubble-push, Halyard and Highmark, 60 and 30 Hz | **37/37, 37/37, 57/57, 57/57**, twice (once before the respawn line was made stricter) | JOB-62, 61 |
| the same file at 50cc16b3 | 19/37, 19/37, 33/57, 33/57 | JOB-61, rolls in full JOB-63 |
| bubble-push at 60 Hz on 13 other stages (extra) | every mover, own, dash and land line passes on all 13; 37/37 on six; the other seven fail only the climb case's own set-up (it finds no wall it can use: bluestone, craters, crossmarket, treehills; the squid never climbs there even with no bubble: saltpan, terraces, tidewater) | JOB-62 |
| no one-frame move by a bubble over (run + drift) x dt + 0.02 m | holds in every case; eased bodies 0.100 m at 60 Hz (0.12 allowed), 0.200 at 30 (0.22) | JOB-61, 62 |
| caldera-pocket 60 / 30 Hz | **8/8, 8/8** | JOB-61 |
| sub-dash, sp-rules, bot-specials, sub-bobber | **48/48, 45/45, 19/19, 84/84** | JOB-61 |
| the Twinfire's substeps, int3 on testbox | 4/4 at the head, 4/4 at 50cc16b3 | JOB-61 |
| lava-bots `only=specials;sp=blower`, 30 Hz | 6/6, 120 of 120 set off, **0 lava deaths** | JOB-61 |
| lava-bots `only=mitts`, 30 Hz | 9/9 in six runs, **0 lava deaths**; thrown below | JOB-61, 62, 64 |
| Turf War 180 s DIAG=1, Halyard / Highmark | 0 stuck episodes of 2 s or more, console 0, on both | JOB-61 |
| net-blower-team, net-sub-dash | **6/6, 7/7** | JOB-61 |
| net-bubble-roll | **7/7 in four of four**: A's screen 0.00 m past the rim, ends 0.00-0.21 m outside it; B's (150 ms late) at most 0.18 m past, ends 0.00-0.20 m outside | JOB-64 |

**Thrown, mitts runs with every position write over 0.05 m traced (JOB-64, three runs): 1, 0, 1; writes by the bubble's code: 0.** (1) Marlo, (4.09, 2.29, 2.28), 0.37 m: `Physics.collideBody`
(physics.js:257, 0.43 m) and the soft push (match.js:320). (2) Blotch, (21.04, 4.8, 55.6), 0.70 m at 10 m/s: its own step (0.35 m) and `collideBody` (physics.js:254, 0.35 m). The solver's class A6.1 named.
The one of JOB-61 and the three of JOB-62 are not fully named (JOB-61 untraced; JOB-62's lines came back cut, its bubble writes read 0). Note that nothing says a bubble was near a body in these runs, so the 0 is weak proof; bubble-push is the strong one.

**The online test's three faults, all in the test:** it asked for a 14 m lane its stage does not have, so it tested nothing (JOB-60, 0/1); A's own shots shrank B's bubble but not A's copy (below), so the two screens
measured against two sizes (JOB-61, 5/6): the owner's bubble is now kept full for the three gated runs and a fourth, free run prints both sizes; and a long first frame swallowed the timed presses of one run (JOB-62, 6/7
twice: 0 rolls): it now presses until both rolls have started. I also tightened its end check, which let a body 1 m outside the rim pass, to 0.3 m.

### Found, not mine
- **Online, an enemy's shots shrink a bubble on its owner's screen only.** `_bubbleHit` (specials.js:566) sends a ghost's hits to the owner, whose copy shrinks (`w.r`, down to 0.675 m); nothing sends the new size back. After four
  sets of rolls and shots the shooter still sees, and is held by, 2.1 m where the owner sees 0.68-1.98 m (seven free runs, JOB-62 and 64). The code is the same at 50cc16b3. It now matters more, because the shooter's own copy is
  the wall that holds them: shooting a bubble down does not open the way online. The fix is one small record (the size, when it changes); for the lead to order. **Built in A6.8: part 3.**

### Not done, not proven
- The climb case is proven on eight of the fifteen stages (Halyard and Highmark among them; the gate row above names the rest).
- The boss's real body pressing somebody into a bubble (above), and a bubble against the pushes of moving set pieces (railcars, pods): not run; read only.
- `(run + drift) x dt` is asserted against the move's own longest frame plus that bound for the movers, and directly for bodies that stand still (let go over, landings, edges).
- Bots with a bubble in the way: no bot code changed, as ordered.

## Part 2. The Mitts flight check's cost; tests for the lookout claim and the special gate (code 2c66e445; tests to d5a8ad8b)
Runs: JOB-65 (2c66e445 against 1b44a718) and JOB-66 (d5a8ad8b, whose game code differs from 2c66e445 in one comment), Mac mini, 2 sims at a time (the cost runs one at a time).

### 1. The flight check (`src/game/kits/mitts.js`)
- **No hazard floor, no check:** `botFlightOk` answers true at once where no stage module has a `wet` hook (`SM.h.wet`, stageMods.js). Only the lava has one: Bluestone's eras and the pipes have a module without it, Halyard has no module.
- **Once a leap:** `botRelease` asks only in the frame `update()` will use the answer (the charge after this frame has reached what the bot wants, or the crouch timed out).
- **One thing beyond the order:** the brain asked with the charge of the frame before; it now asks with the charge the leap leaves with (4 % of a full charge more at 60 fps).
- **The special gate follows the same line** (`botSpecials.js`): it no longer holds a special on a stage without a `wet` hook. Issue 4's text names this; the order did not. Bluestone and the pipes now behave as Halyard there.
- Human leaps: no line of `jump`, `releaseLeap`, `leapVelocity`, `predictLeap` or `update` changed.

**Cost** (JOB-65, `lava-bots only=mitts;trials=8`, both trees with the same timer round `botFlightOk`):

| stage | tree | asks | crouches | leaps | asks per leap | of them in the crouch, per crouch | ms per ask, median / p95 / max | ms per crouch |
|---|---|---|---|---|---|---|---|---|
| Highmark | before | 560 | 73 | 59 | 9.5 | 6.7 | 1.3 / 3.3 / 6.1 | 11.9 |
| Highmark | after | 127 | 73 | 53 | **2.4** | **0.7** | 1.1 / 3.0 / 4.3 | **2.3** |
| Bluestone | before | 327 | 38 | 32 | 10.2 | 7.6 | 0.4 / 0.8 / 1.9 | 3.6 |
| Bluestone | after | 48 | 28 | 20 | 2.4 | 0.7 | 0 / 0 / 0 | **0** |
| Halyard | before | 179 | 22 | 17 | 10.5 | 7.1 | 0 / 0 / 0.1 | 0 |
| Halyard | after | 57 | 31 | 26 | 2.2 | 0.8 | 0 / 0 / 0 | 0 |

The review's 27 is a full 0.45 s charge; bots mostly charge less, and ask only in frames where their fight code runs. What is left is one ask at the plan and one at the release (0.7: some crouches are called off). The
timer steps in 0.1 ms, so 0 means under 0.05. The leap counts are of random fights and small (Halyard, where the check never ran in either tree, moved 17 → 26): they say nothing about the rate. The seeded leaps do.

**Halyard's sea** (read, not changed): a leap planned into the sea is refused by `landingOk` (it wants solid ground with a nav node within 1.3 m), at the plan and at the release; after the landing the brain's `_edgeGuard` brakes a body
carried toward water. Not guarded: a flight turned by a face on the way, and a run-out over an edge faster than the brake. Nobody was splatted in the 8 trials of either tree on Halyard or Bluestone.

### 2. The tests
**`tests/lookout-claim.js`** (new; Tower Command on Highmark, both teams' lookouts, LOW from the rise warning and HIGH). The claimant is a charger with its own brain; the test holds the tower and deals the role. Scenes: *keep* (tower in
reach: holds claim and top 7 s), *A* (made the rider), *B, C* (tower out of reach, back 3 s after the release), *D* (tower out of reach past the ban).
**`tests/mitts-special.js`** (new). *gate*: 24 leaps with a Howl Box or a Kraken ready and asked for in every frame, just before the brain's last word. *match*: a 180 s Turf War, eight Mitts bots, nothing forced.

My first cuts of both tests had faults; none was in the game. lookout-claim: the team plan made the only bot near the tower the rider in every scene (JOB-65, 0/7), so the test deals the role. mitts-special at 30 Hz: 14 of 24 leaps,
then 1 in 24-40, read as never landed or as "in flight" (JOB-65, 66, 67). The causes were a landing and a special inside one frame, a leap called off at the release, and the actor's landing event, which is not sent under 3 m/s. It now reads the kit's own landing and cling events.

### Gates
| gate | result | where |
|---|---|---|
| mitts-flight, seed 7, 2000 leaps: 1b44a718 / head | 2/2 / 2/2, **781 / 781 taken, 0 / 0 dead** (the same at hz=60) | JOB-65; the head again in JOB-66 |
| seed 11, 4000 leaps: 1b44a718 / head | **1553 / 1553 taken, 0 / 0 dead** | JOB-65 |
| extra: seed 7 in real frames of 1/30 s and 1/48 s | 781 and 779 taken, 0 dead | JOB-66 |
| lava-bots `only=mitts;trials=20`, hz=30 / hz=60 | 9/9 / 9/9, **0 escape deaths, 0 lava deaths**, 140 / 125 leaps; thrown 1 / 2 (information, part 1's class) | JOB-65 |
| lookout-claim, 60 and 30 Hz, 3 seeds, both teams | **7/7, 7/7** (42 scenes each) | JOB-66 |
| mitts-special gate, 60 and 30 Hz, 3 seeds of 40 leaps each | **2/2 in all six: 240 leaps, 0 specials from crouch to touch-down, 240 set off after it, at most 0.03 s later** | JOB-68 |
| mitts-special match, 180 s Turf War | **3, 3, 6 and 3 specials used** by the eight Mitts bots, none in a leap | JOB-65, 66, 67, 68 |
| bot-specials (testbox) | 19/19 | JOB-66 |

**With the rule undone** (a `git archive` of the head with that hunk out, in the same job):

| undone | result |
|---|---|
| the release (role on ride; tower out 2 s) | lookout-claim **2/7**: A, B-C and D fail at LOW and HIGH, "released after null s" (never); *keep* passes |
| the 8 s ban | **5/7**: B-C fails at LOW and HIGH, a new claim 3.1 s after the release |
| "a new claim only with the tower in reach" | **6/7**: D fails, a new claim after 8.27 s with the tower 73 m off |
| the special gate | mitts-special **0/2** at 60 and at 30 Hz: 24 of 24 specials set off in the first frame of the crouch |

**The review's unverified 2 is answered: a bot released at HIGH finds its way down.** It plans a route of 17 nodes to the tower at the middle, or about 66 to a far one, goes Organ L, B, A, floor, and is off L's top 0.65-1.7 s after the release in
every run whose times I read, at LOW and HIGH (the test's limit is 6 s, all 84 scenes inside it). Nobody was splatted. The claim's code needed no fix.

### Found, not mine
- **`hz=30` in mitts-flight, lava-bots and lava-spret is not a 30 fps game.** They call `debug.step(1000 / hz)`, which at 30 runs two whole frames of 1/60 s (main.js:243). What changes is how often the test looks. So their "30 Hz" and "60 Hz" lines are nearly
  one test, my two lava-bots gates included. The game halves any frame over 1/45 s, so the match itself never steps coarser than that; the seeded leaps in real frames (above) are clean. lava-bots in real 30 fps frames: not run.

### Not done, not proven
- The matches never had a special ready during a leap (held 0 s in all four), so they show Mitts bots still use specials, not that the gate reopens. The 240 leaps show that.
- With the gate undone the special goes off in the crouch at once, so its flight half was never seen failing by itself.
- lava-bots and the cost table ran at 2c66e445; the head's `src/` differs from it by one comment. lookout-claim ran at f4988078; it and `src/` are unchanged since.
- The lookout scenes have no enemy near and one kit, the charger.
- **I broke one of the run rules once:** at about 01:20 I started a single Electron run on this Mac with 6514 MB of swap in use, over the 6000 limit; my wrapper printed the number and did not stop. The run finished normally. The wrapper now refuses.

## Part 3 (A6.8). The bubble's size online
Game code ae1314cd (`src/` is unchanged since); gated at d476b911 (JOB-82). `git diff 14a02f14 d476b911 -- src` touches two files: `specials.js` (43 lines) and `netmatch.js` (7).

### 1. What crosses the network today (read before the change, written down after it)
1. Each squidkid has one owner. The owner's client sends a tick 20 times a second; world events ride in it as `['k', nid, 'sp', data]` (`recKit`, netmatch.js:163) and are played on the other screens on the sender's clock, 0.07-0.3 s behind (`_play`, :557).
2. A bubble being blown exists on its owner's screen only. Letting it go sends one record, `[2, 'bu', gid, place, size, direction]`; the others build a "ghost" from it (`_ghostObj`).
3. After that **nothing regular is sent**: each screen drifts its own copy and counts its own 9 s. There was no record to put the size in.
4. The only other bubble record was `[3, gid, 'x']`, blown up. Timing out sent nothing.
5. A shot at a ghost goes straight to the owner's client as `{k:'dh'}`, kind `sp` (enemy) or `spTeam` (own team); the owner's copy decides.
6. Records were played whoever sent them: a third client could blow up somebody's bubble on another screen (seen at 14a02f14, JOB-81 and 82).
7. The relay is a WebSocket and keeps each sender's order; the lag the tests ask for keeps it too.
8. An owner who leaves: in a match the host runs their squidkid as a bot, in Practice it is removed. Either way the ghosts of their bubbles stood on for up to 9 s and no shot could change them.
9. A client that joins a Practice late is told the roster, pods, stage state and ink (session.js:437), **nothing about bubbles already out**.

### 2. What was built (specials.js unless named)
- **The size:** `[3, gid, 'r', size]` from the owner, sent on a change and at most every 0.1 s (line 1165). Chosen because `[3, gid, what]` is the existing record for "something happened to this object", and the Drip Curtain's ink already does the same at the same rate (subs.js:717). No new channel.
- **A bubble can grow only while it is being blown**, before any other screen has it. Let go, it only shrinks, so a ghost takes the smaller of what it has and what it is told (:1183), floor 0.675 m. A late record cannot make it larger.
- **Only the owner's word:** a bubble record counts only if its sender owned that squidkid when it arrived (netmatch.js:330, :589) and the bubble belongs to that squidkid (:309 on).
- **Its end:** the owner also says when the time is up, `[3, gid, 't']` (:1166). The launch record now ends in `1`, "I will say when it ends"; such a ghost waits for that word, 3 s at most. Needed because a client under 24 frames a second runs its clock slow.
- **The owner gone:** in a match the host takes the bubble over (`adoptBubbles`, :373; netmatch.js:954); in Practice it goes with its owner (`dropBubbles`, :378; netmatch.js:869).
- **The look:** a ghost's mesh eases to the told size, nine tenths of the way in about 0.1 s (:1169); the wall is the new size at once. Nothing else about the look changed. docs/NET.md has the records.

### 3. The ends of a bubble
| end | other screens at 14a02f14 | now |
|---|---|---|
| shot down to nothing | **there is no such end:** enemy fire stops at 0.675 m (:589) and the bubble stands until its time; the others showed 2.1 m | 0.675 m on every screen |
| its own team's fire | already right: `explode` sends `'x'`; 0.07-0.09 s apart | the same |
| its 9 s are up | already right with equal clocks (0.07 s apart); with clocks 1.5 and 2 s apart, 1.5 and 2.0 s wrong | 0.08-0.12 s apart in all three cases |
| its owner splatted | not an end: it stands on, and the one being blown is let go, on every screen (already right); its later end was up to 6 s apart when the owner's clock ran ahead | the same; its later end 0.08-0.09 s apart |
| its owner gone, Practice | stood for 8 s more | gone 0.01-0.02 s after the leave notice |
| its owner gone, a match | stood, and no shot changed it | the host's: shots shrink it on both screens; ends 0.00-0.02 s apart |

Times are the four plain runs of JOB-82, and its one run at 14a02f14; the 0.07 s (9 s up, equal clocks, 14a02f14) is JOB-81's, because JOB-82's raw file cuts that run's passing lines off. The test sets the clocks apart by changing the bubble's remaining time on one screen; it does not slow a machine down.

### 4. Old and new clients in one match
There is a protocol number (`PROTO = 1`, transport.js:7; the relay turns another number away). This change leaves it at 1, so it does **not** keep the two apart. Read at new-stages 73e58438:
- **Old screen, new owner:** the old `netEvent` acts on `'x'` only, so `'r'` and `'t'` do nothing; the extra `1` is never read. It shows the full size for its own 9 s, as today.
- **New screen, old owner:** no size and no `1` arrive, so the ghost keeps its launch size and ends on its own clock, as today.
- If an old client becomes host after a new owner leaves, it does not take the bubble over; new clients' ghosts then end up to 3 s after their 9 s.

Run (corrected after the review; this said it never ran): the Mac mini's runner refused JOB-80, which needs a second build served on that machine; the helper session there then ran it by hand, at ae1314cd (same `src/` as d476b911), before this report was written, and I missed its result. One client on new-stages 73e58438, two on this change:
- **Old owner:** 4/4. After the shots the three screens read 2.1, 1.5 (the owner), 2.1 m, as today; its end 0.096 s apart; no console errors.
- **Old host, new owner:** 4/4. The old host reads 2.1 m, the owner and the other new client 1.5 m; its end 0.092 s apart; no console errors.
- Not covered: an old host after a new owner has left. In JOB-82, 14a02f14 was also sent all three record kinds and the new code an old launch record, without errors.

### 5. The tests
`tests/net-bubble-size.cjs` (new): three clients, A and C against B; 20 checks. Limits: plain 0.25 s a step and 0.5 s for the rest; lagged (every client receives 150 ms late plus up to 60) 0.8 s for both, which is 0.1 record spacing + 0.05 tick + 0.21 wire + at most 0.3 playback buffer + two frames.
Changed: `net-bubble-roll.cjs` keeps B's bubble full from before A's first shot (that shot now shrinks it on both screens); `net-turf.cjs` takes `secs=`.

**Not every line fails at 14a02f14, as was ordered: 14 of 20 do.** The six that pass there: the set-up, "no console errors", an older client's record, and the three things that were already right (own team's fire, 9 s with equal clocks, the splat itself).

### 6. Gates (all JOB-82, Mac mini, d476b911; online runs one at a time, pages two at a time)
| gate | result |
|---|---|
| net-bubble-size, plain x4 | **20/20 x4**; a step reached both screens in at most 0.12-0.19 s; settled 0.02-0.10 s after the last change; 7-8 records for 13-14 changes, never closer than 0.10 s |
| net-bubble-size, lagged x2 | **20/20 x2**; a step in at most 0.38 s, settled in 0.32 s, ends at most 0.32 s apart |
| the same file on 14a02f14's `src/` | **6/20** |
| the roll at a bubble shot down to 0.675 m, on A's screen, all six runs | through the old rim (2.48 m from the middle), held at the new one (1.06 m), 0.005 m outside it |
| net-bubble-roll x4 | 7/7 x4; its free fourth run now reads the same size on both screens (1.98, 1.98, 1.98, 1.14 m) |
| net-blower-team; net-sub-dash | 6/6; 7/7 |
| net-lava x3, Highmark | 13/13 x3 |
| bubble-push, Halyard and Highmark, 60 and 30 Hz | 37/37, 37/37, 57/57, 57/57 |
| sp-rules; sub-bobber | 45/45; 84/84 |
| online Turf War on Highmark, 180 s, 2 players + 6 bots | 9/9, console errors and warnings **0** |

The order names JOB-47 as the model for net-lava; on the runner branch JOB-47 is a boss-wedge run. I ran net-lava as caldera's JOB-6 did (two clients), with MAP=caldera.
JOB-81 (87b113bb) was the first look: 19/20 plain and lagged. The failing line was the test's own: it wanted exactly 0.675 where the record's rounding gives 0.68.

### 7. What players will notice
- Online, shooting an enemy bubble visibly shrinks it on your screen, and you can then go where it no longer is. Before, it stayed full size for you.
- It floats, so one shot down to the smallest size usually hangs over a kid's head: you walk under it. The roll test puts it at body height for that reason.
- When a player leaves, their bubbles no longer stand there untouchable: in a match they can still be shot down and set off, in Practice they go.

### 8. Not proven, and left
- An old host after a new owner left (section 4). A real slow machine (the clocks were set apart by hand); an owner at about 12 frames a second would take 18 s over its 9, and the other screens stop waiting after 12, so the bubble would stand some 6 s longer on the owner's screen only.
- The **host** leaving with a bubble out: the same code runs on the new host, but only a guest leaving was run.
- A third client's shots at an adopted bubble were run for shrinking; its own team setting off an adopted bubble was not.
- The mesh's easing was read frame by frame in one local offline page (2.1 to 1.2 m: 1.79, 1.59, 1.46, 1.37, 1.31 ...), not looked at in a picture.
- The 180 s match had random loadouts; I did not count whether a Bubble Blower was used in it.
- **Found, left:** a client that joins a Practice late does not see bubbles already out (at most 9 s). Not ordered; it needs a line in the join message.
- A screen's size is the owner's rounded to 0.01 m, so up to 0.005 m off.

## Part 3, after the review
Code and tests at 92858c46, gated in JOB-86. `git diff a5283231 92858c46 -- src`: `specials.js` (`adoptBubbles`, 7 lines) and `transport.js` (the test-only lag simulator, 4 lines). The line numbers in part 3 are those of d476b911; from `adoptBubbles` on they are now 5 higher.

### 1. The major issue: true, fixed
**A bubble blown up just before its owner left a match hurt twice.** The host makes the leaver's squidkid its own (`a.remote = false`, netmatch.js:940) and then plays the leaver's records it had not played yet. A blast among them was then the host's own blast, so `shouldApplyHit` let it through, although the leaver's screen had already sent the same hits.

- **Shown by a run:** `net-bubble-size` has a new last case, "e". B sets off a bubble 3.7 m from A and C, lets a second one go, has it shrunk, and hangs up in the same instant. The test reads the host's queue at the takeover to be sure the blast is still in it. At a5283231 both A and C took 78 and then 79 damage and were splatted (JOB-83; 78 and 77-78 in JOB-84 and JOB-86).
- **The fix:** specials.js:373. While the queued records are played, the squidkid counts as somebody else's, as on every other screen; then it is the host's again. Both kids now take 78 once and live.
- The same case covers the review's fifth point (nothing tested leaving with records still queued): the second bubble, whose launch and size are still queued, stands on both remaining screens at its owner's size, is the host's, and ends on both.

### 2. Found on the way: the lag simulator could swap two messages
JOB-84 was meant to be the last gate, at 05d208aa. All its plain runs and other tests passed, but **both lagged runs of `net-bubble-size` failed case e, 20/24**: the host had nothing queued at the takeover, as if the leave notice had come before B's last tick.

`?netlag` (transport.js, used by tests only) promises to keep the order, but gave each message its own timer. Timers count whole milliseconds, so two messages due together and less than 1 ms apart could be handed over the wrong way round. It now hands them over first in, first out.
- **Seen directly** (JOB-86, old simulator): on both remaining screens the leave notice came first and B's last tick 0.3-0.4 ms after it; case e failed.
- **How often:** with the old simulator 4 of 11 lagged runs of case e failed (JOB-83 to 86); with the new one 0 of 9 (JOB-85 and 86). It never happened in a plain run.

Without `?netlag` this code is not used, so nothing changes for players. The real relay is a WebSocket, which keeps the order.

### 3. The other points
| point | what I did |
|---|---|
| JOB-80 did run (by hand, by the helper session) | true, I had missed it. Sections 4 and 8 corrected, with its two 4/4 results |
| 0.07 s credited to JOB-82; 0.11-0.19 s | true. Now credited to JOB-81; now 0.12-0.19 s |
| the new host's word can overtake a bubble's own launch on a third screen | true by reading, **left**. The owner must leave within about 0.3 s of letting go and the bubble must be blown up in that same gap; that one screen then shows it for up to 12 s. Remembering ended bubbles by number would fix it, but a new host's numbers can repeat a leaver's, so it could swallow a real bubble. More than a few safe lines |
| six old checks cannot fail on the old code | no change. Of the four new checks, "hurt once" also passes at 14a02f14 (that code dropped the queued blast); the other three fail there |
| an owner at 12 frames a second | added to section 8 |
| late joiner; old client as new host; host leaving; team-mate setting off an adopted bubble | still open, as listed in section 8 |

### 4. Gates (all JOB-86, Mac mini, 92858c46)
| gate | result |
|---|---|
| net-bubble-size, plain x4 | **24/24 x4**; a step reached both screens in at most 0.12-0.16 s; ends at most 0.10 s apart |
| net-bubble-size, lagged x2 | **24/24 x2**; a step in at most 0.39 s, settled in 0.29 s, ends at most 0.30 s apart |
| the same file on 14a02f14's `src/` | **7/24** |
| the same file on a5283231's `src/` (the reviewed code) | **22/24**: "hurt once", and the roll after it, because A was splatted |
| net-bubble-roll x4 | 7/7 x4 |
| net-blower-team; net-sub-dash | 6/6; 7/7 |
| net-lava x3, Highmark | 13/13 x3 |
| bubble-push, Halyard and Highmark, 60 and 30 Hz | 37/37, 37/37, 57/57, 57/57 |
| sp-rules; sub-bobber | 45/45; 84/84 |
| online Turf War on Highmark, 180 s, 2 players + 6 bots | 9/9, console errors and warnings **0** |

### 5. What players will notice
Nothing beyond part 3, except that a player quitting as their bubble blows no longer kills somebody the blast should only have hurt.

### 6. Not proven
- Case e sets the bubble off by calling the hit directly and closes the connection in the same instant; nobody quit by hand at that moment.
- The **host** quitting with a blast still queued runs the same code on the new host, but was not run.
