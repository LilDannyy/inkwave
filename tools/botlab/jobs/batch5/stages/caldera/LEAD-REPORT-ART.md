# A6.13 — Highmark Foundry, the final branch: the boss's turn loop, the air Dash Pellet — builder report (Opus, 2026-12-23)

Worktree `/Users/danielosling/Desktop/1/st-b5-caldera-final`, branch `b5-caldera-final` (pushed to `fork`), started from 512a944f. **Item 1: 70fcd47f. Item 2: 4dfdcfcc. A new section in tests/sub-dash.js: 3479d02f.**
Scratch: `/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-13/`: trees `base` (458cba1b), `mid` (512a944f), `one` (item 1 alone), `new` (both items); `runs/` a file a match, `logs/`, `h/` the scripts. The new ones are in `review-tools/node/` (README).

**Verdict I would give myself:** both items done and proved. **For the lead: "0 squad lava deaths" still does not hold with the Dash Pellet.** The air dash was the rarer fault. What is left, 7 deaths in 180 Boss matches with a full Dash Pellet squad, comes from dashes begun on the ground (section 3).

## 1. The boss's turn loop — DONE (`src/boss/bossBrain.js:132-150`)
- **The mend goes one step further than the patch.** The patch keeps the side; mine keeps the heading it picked and turns exactly onto it. So the turn always ends, after half a turn at most (1.8 s in phase 3, 2.5 s in phase 1), at any frame rate.
- **What clears it:** it holds only from one frame to the next, at the same place. After a move, a roar (phase change) or a frame in which the branch was not entered, the heading is picked anew. A brain rebuilt on a host migration has none.

| proof | 458cba1b | mine |
|---|---|---|
| a. boss-wedge, turn case (`PAGE_ARGS=only=turn`), node, seeds 1 and 2 | FAIL, 4 of 4 poses stand, 238 to 240 swaps in 4 s | PASS: walks off after 1.87, 1.87, 3.75, 3.68 s |
| b. the 40 poses, 12 s each | 40 stand | 1 stands: (-20.63, -22.38), the known one |
| b. every refused pose, 3 phases, 60 and 120 Hz (63,623 each) | 2307 to 2474 loop | 0 loop |
| c. probe-bosscamp, 60 seeds | not run | 7/7 in all 60, worst idle 7 s |
| c. boss-check on caldera, 20 seeds | 6/6 in all; walks 110 m, 16.8 moves, 18 of 20 use both halves, worst idle 7 s | 6/6 in all; 111 m, 16.6 moves, 18 of 20, 7 s |
| d. Electron, once each | not run | turn case 2/2; probe-bosscamp 7/7 (idle 4 s); boss-check 6/6 (idle 3 s) |

- **The second pose's yaw:** 94 of the 180 refused headings (of 2048 tried) loop there at 458cba1b. The case uses 5.7 and 6.0. Its times, 3.7 s of 4, are the tightest; they came out the same on both seeds and in Electron.
- **b, two changes to the investigator's scripts.** Their scene let the match clock run out, so from the 15th pose on the "before" boss stood because the match was over; I hold the clock, and it is still 40 of 40. Their latch.mjs copied the rule; `latch2.mjs` calls the real `_walk`.
- **Other stages:** `roamAfter` is set in caldera's layout.js:632 only, and the branch asks for it first. boss-check on calamari, treehills and kelpline, 5 seeds each, item 1 alone against 512a944f: the whole output is the same, byte for byte, in 15 of 15. (Some of its lines fail there, 'home ground' and 'it roams'; the same before and after.)
- **e. Why the branch is entered more often: partly found**, from the investigator's own logs (60 rounds a tree).
  - Of the 29 spells over 0.5 s with the new boss code, 18 are at the two corner no-go spots (20.5, 25.5) and its twin; with the old code, 2 of 9. The boss is also there about twice as often (46 of 1788 samples against 27 of 1789).
  - It is not bossBrain's change of this round, the sweep's aim: 1 of those 29 spells follows a sweep.
  - So it comes from the new push in boss.js. My guess, not proved: squidkids beside the boss are no longer shoved away, so it goes for them in those corners more often.

## 2. The air Dash Pellet — DONE (`src/game/kits/dash.js:495` and `airLanding`, :497 on)
- After the old check, a dash begun in the air is now flown to the floor in the body's own steps: the dash, then endSpeed with the air's drag, walls and landing rule as in actor.js, all from the same constants. The floor under it after the dash, at the landing and 0.75 m past it is asked what the ground dash's line is asked: is there any, no more than 2 m down, dry 1.5 s after the body is there. 44 lines, a little over your 40.
- **Ground dashes and players:** the line is `return a.grounded || airLanding(...)`, and only `botAct`, which a brain calls, asks `landing()`.
  `dashp.mjs`, a real player with 60 presses: the output with its per-frame hash of all actors is the same before and after (turf seed 1: 18 ground and 38 air dashes; Boss seed 2: 20 and 40).

**The three seeds:**

| seed | what it is |
|---|---|
| 5022 (Mitts) | **this fault.** At 458cba1b the seed plays out otherwise and nobody dies, because A6.12 changed Mitts. It dies at 512a944f as the reviewer saw (0.97, 1.98, 14.67) to (5.70, 15.23); with the mend, no lava death |
| 41 (Cutlass), 115 (Mitts) | **another fault: dashes from the ground.** The boss's push turns the dash along its body (`offRoll`, boss.js): 41 asked for (0.92, 0.39) and went (0.55, 0.83); 115 asked for (-0.21, 0.98) and went (0.75, 0.65). The checked line is not the one it flies |

**The same seeds, 458cba1b against mine, node:**

| matches | ground dashes asked / taken | air asked / taken | lava deaths before | after |
|---|---|---|---|---|
| Boss, default weapons, 120 | 5536 / 3972, then 5616 / 3975 | 574 / 480, then 575 / 478 | 6: 0 air, 4 ground dash (Tako 2, Kelp 24, Fizz 31, Squiddo 119; all brush), 2 P1 with Mitts, no dash's fault (20, 113) | 4: 0 air, 4 ground dash (Kelp 24, Fizz 31, Squiddo 119; Marlo, bow, 39) |
| Boss, Cutlass, 60 | 3496 / 2560, then 3553 / 2594 | 428 / 373, then 425 / 369 | 4: **1 air (Riptide 12)**, 3 ground dash (Moxie 4, Tako 21, Marlo 42) | 3: 0 air, the same 3 ground dashes |
| Turf War, 40 | 898 / 466, then 918 / 461 | 198 / 142, then 209 / 141 | 0 | 0 |

- Bots dash as before: about 84 % of the air dashes asked for are taken, before and after. Refused is asked less taken.
- **In play the fault is rare** (1 air death in 180 Boss matches before, 0 after), so this table alone proves little. The directed run does: 3000 bodies thrown into an air dash that the old check takes, the stick let go (`logs/fly2-caldera.txt`): 18 die. The new check refuses all 18 and none of the 2785 it takes dies. It also refuses 197 that would have lived.
- The landing it reckons is the real one to the millimetre in more than half of the throws. In the directed run 246 of 2895 were off by more than 0.15 m, some by metres. I did not trace those; none of them died after a yes.
- **Electron:** tests/sub-dash.js, all sections, RESULT 48/48 (not 7/7: that must be one section). Its new section `air` (2/2, run alone): refused where the dash flies past a deck's end, taken on a longer deck, and it comes down where the check says. It was added after the 48/48 run, with no change under src/.
- check-maps: caldera 1807 pieces, ok. No console errors in any Electron run.

## 3. Open
1. **Ground dashes still kill bots in the lava**: 7 in 180 Boss matches with a full Dash Pellet squad, before and after. Not mine to touch in this round. Two causes:
   - **the boss's push bends the dash** (seeds 24, 31, 39, 4, 21, 42, and 41, 115): `landing()` does not know the boss's body is in the way;
   - **a ground dash that runs off an edge flies past its line too** (seeds 2 and 119; 5.7 m against 5.25 m looked at). `airLanding` could answer this one: it already follows a body off an edge, it would need the ground start.
2. A Mitts bot on a wall whose dash would go into the wall is sent straight off it instead (`use()`), a way `landing()` was not asked about. Read in the code, not seen in a match.
3. The flight is reckoned with the stick let go. A bot that steers sideways after the dash lands elsewhere; there the brain's own air guard has to answer.
4. Item 1e is a guess in its last step. No run was made for it.
5. The whole boss-wedge test was not run, as ordered; only its turn case.

# A6.12 — Highmark Foundry, the final branch: a brain-driven P1 counts as a bot for the Mitts — builder report (Opus, 2026-12-23)

Worktree `/Users/danielosling/Desktop/1/st-b5-caldera-final`, branch `b5-caldera-final` (pushed to `fork`), started from 04bad593. **Code c002276b (`src/game/kits/mitts.js`, the only file under src/); two page tests b6247d8b.** "Before" is 458cba1b's tree, "after" is c002276b's, both unpacked under
`/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-12/` (`runs/` a file a match, `summary.txt`, `e-*.txt` the Electron runs, `death41.txt`, `death115.txt`, `player-*.txt`).

**Verdict I would give myself:** item 1 done and proved; item 2 found two more such holes, neither could be shown to kill, so neither is mended. **One thing the lead must know: the gate "0 squad lava deaths" can still fail, by a real bot's Dash Pellet beside the boss** (section 4).

## 1. mitts.js — DONE
One helper, `mitts.js:49`: `botDriven(a) = a.isBot || !!(a.bot && !a.bot.human)`. `human` is a flag a test puts on a brain that stands in for a player (bots.js:445; tower-match.cjs HUMAN=); such a body keeps the player's leap. Every `isBot` in the file:

| line now | what it is for | decision |
|---|---|---|
| 44 `rumble` | the pad of the person at the screen | stays `isBot` |
| 595 leap preview | the person at the screen | stays `isBot` |
| 646 let-go backstop on a wall | the body: a brain that did not let go | `botDriven` |
| 673 jump on a wall while firing: a leap off it | the body, unchecked leap | `botDriven` |
| 674 jump on a wall: let go | the body (goes with 673) | `botDriven` |
| 677 fire + jump on the floor: the charge (the fault) | the body, unchecked leap | `botDriven` |
| 1075 crouch speed 0.05 | the body: the plan assumes the spot | `botDriven` |

## 2. The same hole elsewhere — two found, NOT mended (no death shown)
None of them asks `isBot`; they ask `a.bot && !a.isLocal`, which leaves P1 out in the same way.
- **`kits/blade.js:110-111`, the heavy cut's lunge:** a bot does not lunge off a ledge or onto the lava's floor; P1 does. 120 matches with a Cutlass squad at 458cba1b (60 Turf War, 60 Boss): 719 lunges of P1, 0 lava deaths of P1.
- **`specials.js:1949` (the zip) and `:2055` (the let-go), the Zipline:** `_zipDry` and `_letGoOk` are not asked for P1. 60 Turf War matches, everybody with the Zipline: 55 zips of P1, 0 lava deaths.
- For information, no body carried by them: `blade.js:59` (which cut the brain gets), `botsKarp.js:1176` `karpShellIn` (P1 may lunge or land on the Roe Shell).
- No such split in the Dash Pellet, the rolls of the Twinfires and Dualies, the Brolly, Glide, Shaker, the other subs and specials: P1's brain runs the same code there as a bot's.

## 3. Proof
**Plain node, the same seeds before and after.** Lava deaths:

| matches | seeds | before | after |
|---|---|---|---|
| Boss, the squad on Mitts | 1-120 | **12: P1 11 (Mitts, each 0.5 to 0.85 s after a player's leap), Wasabi 1 (Mitts, no leap: section 4)** | **0** |
| Turf War, all on Mitts | 1-40 | **1: P1 (Mitts, a player's leap)** | **0** |
| Boss, default squads | 201-240 | 0 | 0 |

- P1's seeds before: 14, 22, 30, 34, 57, 65, 67, 68, 70, 81, 104; Turf War 36.
- Charges P1 started by fire + jump: 1562 / 753 / 54 before, 0 / 0 / 0 after. In Turf War P1 still leaps by the bots' own code (73 leaps in 40 matches; the seven others 433, about 62 each). In a Boss Battle no Mitts bot leaps at all, before or after, so P1 does not either now.
- **Not the builder's 12 again:** its tree was e7aa2308 without the merge, so the same seeds play out differently here.

**Electron, through run.sh, one at a time, swap 5.5 to 6.1 GB, level 1:**
- mitts-flight (caldera, hz=30) RESULT 2/2: 2000 leaps, 781 taken, 0 died. mitts-special RESULT 2/2. lava-bots only=mitts RESULT 9/9: 20 trials, 132 leaps taken, 0 lava deaths. Console errors: none in these.
- The first try of mitts-special got no slot in 30 minutes; the line above is its second try.

**A real player's leap has not changed by a frame:**
- By the code: match.js:91, 132 and 167 give a brain only to a bot or under `autopilot`, :98 and :138 a PlayerController only without it. A remote human has `isBot` false and no brain (netmatch `_adopt` gives one only when it makes the body a bot).
- `player.mjs`, a real match without autopilot, the game's PlayerController on scripted keys, 60 presses of fire + jump (standing, running, onto walls, off them by leap and by jump): the whole output is byte for byte the same before and after, with a hash of every actor's state in every frame.
  Turf War seed 1: 8134 frames, 56 leaps, 6 clings. Boss seed 2: 8237 frames, 57 leaps, 6 clings.
- `player-page.js` in Electron on both trees, 24 presses: 24 leaps each, the same hash (bd01edda), the same rows.

**Two page tests changed (b6247d8b), because they press a player's fire + jump on a body that has a brain:** `lava-leap.js` A (its control would have failed) and `bazookarp-rules.js` C13 (it would have passed without testing anything). Both now flag the body `human` for the press. lava-leap RESULT 3/3.
bazookarp-rules RESULT 118/119: C13 passes; "L8 S52" fails, and fails with the same figures at 458cba1b.

**check-maps:** caldera 1807 pieces, ok.

## 4. Open
1. **A real bot can still go into the lava on a Dash Pellet dodge beside the boss.** 2 deaths in the 220 seeded Boss matches at 458cba1b: Wasabi (Mitts squad, seed 115, t 165.7, (6.32, 13.9)) and Moxie (Cutlass squad, seed 41, t 12.8, (-6.36, -22.03)). Seed 41 dies the same way at c002276b; seed 115 does not,
   but only because P1 plays differently and the match goes another way. Both are the same picture: the boss is in its barrage 4 m away, the bot dashes, the boss's push moves it in the dash's first frames, and it comes down short or beside, in the lake. *My reading, not proved:* `dash.js` checks the full 4.5 m landing,
   and the push takes part of the dash away. Not mine to touch in this round. At this rate the gate fails about once in 100 matches of these kinds; the 40 default matches showed none.
2. The two holes of section 2 stay open for a test match's P1. The mends are one condition each (`!a.isLocal` to `!a.bot.human` in blade.js, `!a.isLocal` dropped in specials.js); I tried neither in a match.
3. The Turf War proof is thin by itself: 1 death before against 0 after.
4. A brain flagged `human` that still thinks for itself (tower-match HUMAN=ride / escort) keeps the unchecked leap. That is what the flag asks for.

# A6.11 — Highmark Foundry, fix round A6: the lids under the rounded edges, the North Head's outer corner — builder report (Opus, 2026-12-23)

Worktree `/Users/danielosling/Desktop/1/st-b5-caldera-art`, branch `b5-caldera-art` (pushed to `fork`), started from 376aa7a8. **Code head 5eee16bb; one game file changed, `src/fx/floorJoints.js`.** Three columns in the pictures: d1b8feac (before the lids),
2ec21baf (with the chips), mine. All shot by me with the same cameras. Every Electron run went through run.sh, one at a time, swap check before each (`runs.txt`: 3.8 to 4.6 GB, level 1). Scratch:
`/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-11/` (`gates.out`, `cpu.txt`, `uh-final.txt`, `jc-a/b/c.txt` the new test on the three trees, `v.json` 342 cameras, `a-* b-* e-*` the shots, `cards/`).

**Verdict I would give myself:** items 1, 2 and 3 done; every must-pass line passed at 5eee16bb; the committed cards stay. The change is larger than "the lid": see the first point under item 1.

## 1. The lids — MENDED (`a6-11-named.jpg`, `a6-11-lids-near.jpg`, `a6-11-player.jpg`, `a6-11-dusk.jpg`)
- **The new test found more than the lids.** `joints-check.mjs` now holds ruling 15: each block's own triangles from `buildGeometry`, every vertex of every strip part and points 3 cm apart on its triangles, 1 mm allowed. At 2ec21baf it fails with 6283 points in turf.
  At d1b8feac it already fails with 4573: strip ends of A6.9 stood out too, on 70 copings, the caldera wall, the terrace parapets, the Rim Head, the yard and the moorings. Since ruling 15 covers every strip part, I mended those as well.
- **Fix** (`floorJoints.js`): `drawnStone` (:41) knows a block with its rounded edges off; `tuck` (:109) lowers a point until the drawn stone covers it. A strip's top and foot follow the neighbour's rounding (:226), the lid runs down with that rounding and wears the
  neighbour's top (:235), a floor strip goes down with the neighbour's rounded edge at its two ends (:146). Which joints get a strip is unchanged; unbent strips that end under their block's top now have a lid too.
- **The test, turf, worst point per piece ("up" = height over the drawn surface below it):**

| lids on | reviewer | 2ec21baf: up / off the stone | 5eee16bb |
|---|---|---|---|
| cable drums, oil drums (drum-stack) | 0.9 cm | 9.5 mm / 5.2 mm | 0 points |
| organ stumps, stilling drums, cupola stacks | 0.7 cm | 7.5 mm / 4.1 mm | 0 points |
| horn steps | 2.7 cm | 27.5 mm / 15.1 mm | 0 points |
| copings (worst: #96) | largest | 50.5 mm / 21.3 mm | 0 points |
| *other strip parts* (worst: caldera wall #950) | not listed | 79.0 mm / 38.2 mm | 0 points |

  Five modes at 5eee16bb: 0 points in each, PASS. The reviewer's own probe (`poke.mjs`, widened only to sloping lids): 0 over the drawn surface on all bent strips' lids (at 2ec21baf 118 lids with the figures of the review). With unbent strips' lids included it
  marks six lids at the terrace parapets: they lie over the 1.7 cm crack between two parapets, where the surface below is the terrace 0.9 m down. They show as a small stone edge in the joint (`a6-11-other-pieces.jpg`, first pictures).
- **Looked at, both halves unless said:** within 2 m: cable drums, oil drums, organ stumps, stilling drums, horn steps, copings #96, #100, #437, #573, #651 and twins, parapets, caldera wall, race kerbs (`a6-11-lids-near.jpg`, `a6-11-other-pieces.jpg`). No chip. Drums, stumps and
  oil drums are the same as at d1b8feac to the eye (0.0 to 0.1 % of the crop's pixels differ). From a player's eye: `a6-11-player.jpg`.
- **Not to be seen in the game:** the cupola stacks' lids lie under the copper cap (`a6-11-cupola.jpg`), the socket collars' joints behind the Organ's column. There only the test speaks.
- **The A6.10 holes are still closed:** z-0 to z-5 on both halves by day at LOW (`a6-11-northhead.jpg`, with #437 / #1264) and at dusk at LOW (`a6-11-dusk.jpg`). upright-holes: turf 41695 → 41518 rays, boss 44878 → 44746, bazookarp 54264 → 54092, FOOT 0 in all.
- **Small tabs that stay, not strips:** the upright tab at coping #96 and the flat one at the terrace's corner #1130, (14.4, 2.39, 31.3), are the same in all three columns. They are level.js' own squared ends of rounded edges (at #1130 checked by a ray against both meshes); level.js is closed to this round.

## 2. The North Head's outer corner — CLOSED, both halves (`a6-11-corner.jpg`)
- **Cause:** between coping #574's end, coping #567 and the head's narrow floor block #564 a wedge 2 to 6 cm wide and 18 cm long is open; no arris runs along it, so the strip pass cannot find it.
- **Fix** (`floorJoints.js:23` `PLUGS`, `:264`): one small top across it, 1 cm under the head's floor, wearing that floor's stone, its lake end down with the floor's rounded edge. It is written as coordinates (and the twin place) and laid only if all its corners lie in drawn stone.
- Proof: (-22.34, 4.1, 1.38) at fov 45, the standing eye (y 2.7) at fov 70 and one more camera, LOW and HIGH by day, both halves: no lava and no sky in the gap. It passes ruling 15's test.

## 3. The report — DONE
Section A6.10 below is corrected in its two lines (in italics).

## Gates (code 5eee16bb)
- **check-maps** 1807 / caldera.bazookarp 1869 / caldera.boss 1676, ok; block data hash as at d1b8feac in five modes. **stage-audit** 3/3, 3/3, 4/4, 3/3, 1/1, "lightmap applied, not stale" in five modes.
- **probe-props2** totals 0 in five modes. **probe-cover2** 31/31, floorFight 0, wallFight 0. **caldera-art** 12/12 in five modes. Console errors: none.
- **joints-check** PASS in five modes: ruling 15 0 points, 0 outside, 0 within 4 mm of a drawn top. *Allowances I wrote into it:* the groove a strip fills counts as covered where the neighbour's drawn stone begins straight across it; a flap may lie right under a block's foot; a foot
  strip or the plug may span a gap with stone on both sides at most 25 cm apart; the plug may lie 5 cm from a block (foot strips 4, all others 1.2, as before).
- **seams.js** 25/25, gated areas 0, stage 0.017. **slit-cpu** 1.8 m (Halyard 55.6), its rows the same as at 2ec21baf, the 24 listed joints 0. **level-frame** Halyard ee005213, 25f8c43b / 83ed7e83; Bluestone ea361e3d, d85d6e5b / 7abea1cc: as at 394a39f2.
- **From below and from the lake** (`a6-11-below-lake.jpg`): the eight cameras, day and dusk: nothing new hangs.
- **Cards: the committed ones stay.** My render differs by over 20/255 in 0.18 % (day) and 0.38 % (dusk) of the pixels, looked at on a map of them: the lava's cracks and flags. Mine reads 118.3 / 160.1 and 93.7; committed 118.2 / 160.0 and 93.6 (Halyard 118.4 / 174.4, 91.0).

## Not done / uncertain
1. **Triangles:** the strips are still one draw call, now 4984 triangles (2774 before). Frame time not measured. Working them out at load took about 1.3 s in Node on this busy laptop, against 1.2 s at 2ec21baf.
2. The pictures were shot at the commit before 5eee16bb; that last commit only makes the calculation faster. A hash of all strip vertices, attributes and indices is the same in five modes.
3. Full sweeps were not run (not ordered). In bazookarp and boss the strips are proven by the test, not by pictures.
4. The dark notch at the terrace parapet's foot is still there (geometry, batch 6).

## Commits
df0004a7 the test; 789c42f2 the fix; 5eee16bb the same strips, faster. (scratch): this report and `out/fix-a6/a6-11-*.jpg`.

---

# A6.10 — Highmark Foundry, fix round A6: the two upright holes, the colour probe — builder report (Opus, 2026-12-23)

Worktree `/Users/danielosling/Desktop/1/st-b5-caldera-art`, branch `b5-caldera-art` (pushed to `fork`), started from e6e5a223. **Code head 2ec21baf; one game file changed, `src/fx/floorJoints.js`.** BEFORE is d1b8feac's code everywhere
(the recheck's tree `b5-scratch/accept6-looks-recheck2/head`; its `src` differs from mine in that one file). Every Electron run through run.sh, one at a time, swap check before each (`runs.txt`: 5.2 to 6.5 GB, level 1). Scratch:
`/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-10/` (`gates.out`, `cpu1.txt`, `fb-*` before / `fa-*` after, `sw-*` the two day sweeps, `uh-*.txt`, `sc-*.txt`, `cards/`).

**Verdict I would give myself:** items 1, 2 and 3 done and proven on both halves; every must-pass line passed at 2ec21baf; the committed cards stay.

## 1. The North Head's lake wall — CLOSED, both halves (`a6-10-northhead.jpg`)
- **Cause:** coping #1399 stands 31 degrees off #1400, so 5 cm past the arris its face lies deeper than the upright pass looked. Reproduced from all six cameras and their twins.
- **Fix** (`floorJoints.js:131-187`): the strip bends with a neighbour at an angle (up to 10 cm deeper over 5 cm); past the arris it wears the neighbour's own face, so stone, light and white line run on; a lid closes the groove from
  above; a flap a centimetre under the floor closes a 3 cm gap at the strip's foot, where a speck of lava was left. The sheet: 6 cameras x 2 halves, day LOW; three of them also at day HIGH and at dusk LOW. No sky and no lava in the joint in any.
- At dusk from (24.8, 1.8, 3.2) a 1 cm band of the strip is lighter than the stone beside it. It reads as the edge of a stone.

## 2. The foot of the causeway's lake corner — CLOSED, both halves (`a6-10-causeway.jpg`)
- **Cause:** below y 0 nothing stands behind the corner; one looks out between two rounded blocks, the causeway #704 / #1531 and the coping #424 / #1251, about 5 cm apart. Carrying the strip straight down would have left a sliver open.
- **Fix** (`floorJoints.js:183-193`, `FILL.foot`): one strip from the causeway's arris into the coping's end, from y -1.1 to 3 cm over y 0, in line with the Lakefront's wall above it. Seen across the lake, from close by, from the island, day and dusk.

## The same two cases elsewhere (new `review-tools/upright-holes.mjs`)
Every rounded upright arris with a neighbour within 12 cm (962 in turf), looked at from standing eyes 1.5 to 15 m away. It counts rays that run through the inside of a drawn block (ROCK) or under a strip that ends over its block's foot (FOOT).
Turf ROCK 62921 → 41695 rays, FOOT 1120 → 0; boss 65320 → 44878, 1120 → 0; bazookarp 75490 → 54264, 1120 → 0.
- **A strip that ends above its foot:** the causeway's corner only (and its twin).
- **Arrises at an angle: seven more places, all closed, each with its twin** (`a6-10-other-joints.jpg`), rays before → after on one half:

| joint | rays | what showed |
|---|---|---|
| island coping #123 / #100, (15.4, 5.4) | 465 → 0 | lava, a line on the corner from across the lake |
| casting floor coping #437 / #1264, (22.3, 14.5) | 296 → 0 | sky and lava |
| Horn step coping #651 / #1478, (19.7, 8.5) | 432 → 0 | the brown rock behind |
| terrace parapet #825 / #1652, (4.5, 29.2) | 132 → 0 | what stands behind the parapet (the blocks are 1.7 cm apart) |
| cupola stack #776 / #1603, four corners | 6738 → 0 | a dark line |
| organ socket collars #129, #134 / #106, #111 | 1848 → 0 | nothing in the game: the Organ's column stands before it |
| stilling drum #735 / #1562 | 78 → 0 | nothing I could see |

- The same strip also lies in hairlines the probe does not count (under 2.4 cm): organ stumps, oil drums, cable drums, copings #96, #642 and twins, caldera wall #946. I looked at 70 cameras, both halves, and wrote "no line, no z-fight". *Corrected in A6.11: wrong at the cable drums, organ stumps, oil drums, stilling drums, horn steps and copings #96, #100, #437, #642 with their twins: the new lids stood out of the rounded edges there as flat chips 5 to 10 cm long (up to 0.95 cm high on the drums, 0.75 on the stumps, 2.75 on the horn steps, 5 on #96). I had not looked from within 2 m.* (My first version did show light lines there; 230957f3 mended it.)
- **What the 83 ROCK joints left are** (another kind, left alone as ordered): 39 k of the 41.7 k rays are the socket's wall at x ±11.63, a 15 cm gap between two collars whose back is not drawn. In my pictures from three cameras at LOW and HIGH the Organ's column and
  ladder stand in front and no sky shows. The rest are a few rays over block tops, the crate beside the gallery (#153 / #760), and in bazookarp the free-standing Karp posts.

## 3. The probe and the report — DONE
`slit-colour.py`: the half height is now tan(fov / 2) x h / w. "The committed sweeps at your final head" I read as the two day sets shot again at 2ec21baf (509 views each, CONSOLE 0). Views over 250 px, day-low / day-high:

| | before A6.9 (74a7d8c9) | A6.9 (d1b8feac) | A6.10 (2ec21baf) |
|---|---|---|---|
| sky in a floor: views, px in all | 13 / 15, 44246 / 44933 | 0 / 0, 223 / 207 | **0 / 0**, 240 / 205 |
| sky in a wall: views | 7 / 7 | 6 / 6 | 6 / 5 |
| lava glow in a floor: views | 3 / 5 | 4 / 4 | 4 / 5 |

I looked at the lava views marked: the spawn pad's rings, the floor's drain slots, sparks. The sky-in-a-wall views are the same ones as before; I did not look at them again. Section A6.9 below is corrected in its three lines (marked in italics or in the heading).

## Gates (code 2ec21baf)
- **check-maps** 1807 (zones and tower are the same build) / caldera.bazookarp 1869 / caldera.boss 1676, ok; block data hash identical to d1b8feac's in five modes. **stage-audit** 3/3, 3/3, 4/4, 3/3, 1/1, "lightmap applied, not stale" in five modes.
- **probe-props2** totals 0 in five modes. **probe-cover2** 31/31, floorFight 0, wallFight 0. **caldera-art** 12/12 in five modes. Console errors: none.
- **joints-check** PASS in five modes: 0 points outside, 0 within 4 mm of a drawn top. *I widened it for the two foot strips only: they may lie 4 cm from a block (1.2 cm for all others), because they bridge a crack 5 cm wide.*
- **seams.js** 25/25, gated areas 0, stage 0.017. **slit-cpu** 1.8 m (Halyard 55.6), the 24 listed joints 0. **level-frame** Halyard ee005213, 25f8c43b / 83ed7e83; Bluestone ea361e3d, d85d6e5b / 7abea1cc: as at 394a39f2.
- **From below and from the lake** (`a6-10-below-lake.jpg`): the eight cameras, day and dusk: nothing new hangs.
- **The two day sweeps against A6.9's:** I looked at the 15 most changed tiles of each: closed joints, sparks, the lava's phase, clouds.
- **Cards: the committed ones stay.** My render differs by over 20/255 in 0.10 % (day) and 0.48 % (dusk) of the pixels, looked at on a map of them: the lava's cracks, cloud edges, flags, sparks. Mine reads 118.3 / 160.1 and 93.7; committed 118.2 / 160.0 and 93.6.

## Not done / uncertain
1. **Frame time not measured.** The strips are still one draw call, now 2774 triangles (A6.9: 1704). For the Mac mini.
2. The dusk sweeps were not shot again (not ordered); dusk is proven at the named cameras and at 142 views at LOW, of which I looked at those on the sheets.
3. **Found, not mine:** at the foot of the terrace parapet, near (6, 2.4, -28.6) and its twin, a dark notch shows in the floor (*size corrected in A6.11: up to 0.09 m2, its sides 0.3 to 0.5 m, not "about 10 cm wide"; geometry, blocks #330 / #331, batch 6*) beside the wall, before and after alike (seen from (7.46, 3.9, -29.12)). It shows shaded stone, not sky.
4. `a6-10-other-joints.jpg` uses close cameras at 30 to 50 degrees, from my probe, not committed sweep cameras.

## Commits
67b225d5 bent strips and the foot; 230957f3 the neighbour's face; 47aedcf5 the lid; 2ec21baf the flap. (scratch): 2028fc0a the probes, this report and `out/fix-a6/a6-10-*.jpg`.

---

# A6.9 — Highmark Foundry, fix round A6: the sky slits, the gorge's rust, the Casting Floor from above, the cards — builder report (Opus, 2026-12-23)

Worktree `/Users/danielosling/Desktop/1/st-b5-caldera-art`, branch `b5-caldera-art` (pushed to `fork`), started from 74a7d8c9. **Code head d1b8feac; the cards rendered from it
are the asset commit after it.** BEFORE is **74a7d8c9** everywhere below (code 394a39f2, cards 91148fa0): the four full sets of the looks recheck, `b5-scratch/accept6-looks-recheck/head-*` and its extra
cameras `x-h-*`. Every Electron run through run.sh, one at a time, under ruling 12 as changed (log `runs.txt`). Scratch:
`/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-9/` (`gates.out` the final gates, `fa-*` the four sets, `t-*.log`, `ink/`, `cards/`, `sc-*.txt` the colour search).

**Verdict I would give myself:** items 1, 2, 3 and 5 done and proven; item 4 left, with the measure that says why. Every must-pass line ran and passed at d1b8feac.

## 1. The sky slits — CLOSED in the floors; two upright holes were left open, see A6.10 (`a6-9-slits.jpg`, `a6-9-slits-more.jpg`, `a6-9-below-lake.jpg`, `a6-9-lava-search.jpg`)
- **Cause, checked at every slit pixel:** the one the recheck named, for all the listed joints. Both tops are at the same height; the gap always lies inside the block whose edge is rounded, and the neighbour's covered
  side is not drawn. Causeway blocks #704 / #1531 against the island #47 and the Lakefront #1221; yard columns #1032 → #1031 → #1030 (x 10.6, 11.2) and #170 → #172; Rim Head #255 to #259; terrace #303 → #304; the gallery
  stair #1570's top. One second cause the measure did not list: the Rim Ridge's narrow columns (#672 / #674 / #677) stand 1 cm apart, and lava red showed through.
- **How.** New `src/fx/floorJoints.js` `jointFill`, asked for by this stage's data alone (`caldera/lava.js`, `LAVA.look.floorJoints`; `src/fx/lavaFx.js` `_joints`). Along each such stretch it lays the block's own top on across the rounding,
  1 to 1.4 cm under the floor, wearing the level's own material: stone, light **and ink** run on (paint pictures looked at: scratch `paint-b` / `paint-a`). One-sided, no collider, no level block touched, so no re-bake.
  At a rounded corner it goes down with the rounding (its first version showed a square end at the causeway's corner from the lake: d1b8feac).
- **Beyond the order:** the same hole stood upright in the rounded arrises of the lake's copings and kerbs (a sky-blue line in mooring-bollard.0.2, sparks of lava in race-kerb.1.2); the same function closes it (88ba6577).
- **slit-cpu.mjs: 221.8 m → 1.8 m** (gate 55.6, Halyard still 55.6); zones and tower are the same build. The committed copy adds the strips to the level mesh, because the strips are not in it; `BARE=1` measures without
  them and still reads 221.8. With slits that show a lower surface counted too (`DEEP=1`): 515.3 → 36.6 m at 202bc450, the rest being the mounds' own steps. On screen with the dressing (slits.js): 34.2 → 0.2 m.

| joint (slit-cpu.mjs, the recheck's 24 rows) | before, m | after, m |
|---|---|---|
| look +x y3.6 at 10.6 | 15.1 | 0 |
| look -x y3.6 at -10.6 | 15.1 | 0 |
| look +x y3.6 at 11.2 | 14.2 | 0 |
| look -x y3.6 at -11.2 | 14.2 | 0 |
| look +z y1.2 at 22.5 | 9.9 | 0 |
| look -z y1.2 at -22.5 | 9.9 | 0 |
| look +z y1.2 at -11.5 | 9.7 | 0 |
| look -z y1.2 at 11.5 | 9.7 | 0 |
| look +x y3.6 at -37.0 | 7.0 | 0 |
| look -x y3.6 at 37.0 | 7.0 | 0 |
| look +x y4.2 at -36.4 | 6.9 | 0 |
| look -x y4.2 at 36.4 | 6.9 | 0 |
| look +x y3.6 at 6.4 | 6.0 | 0 |
| look -x y3.6 at -6.4 | 6.0 | 0 |
| look +x y4.2 at -36.8 | 5.8 | 0 |
| look -x y4.2 at 36.8 | 5.8 | 0 |
| look +x y4.2 at -37.2 | 5.2 | 0 |
| look -x y4.2 at 37.2 | 5.2 | 0 |
| look +x y3.6 at 6.1 | 4.9 | 0 |
| look -x y3.6 at -6.1 | 4.9 | 0 |
| look +x y2.4 at -14.3 | 4.6 | 0 |
| look -x y2.4 at 14.3 | 4.6 | 0 |
| look +z y4.8 at 55.5 | 4.0 | 0 |
| look -z y4.8 at -55.5 | 4.0 | 0 |

- **Colour search** (new `slit-colour.py`) — *figures corrected in A6.10; the probe took the horizontal field of view for the vertical one*. Day-low / day-high: views with over 250 px of sky inside a floor **13 / 15 → 0 / 0**, sky px in all
  44246 / 44933 → 223 / 207; the most in one view is 74 / 77 px (gallery-side-stair.1.2: the gallery's shaded blue tiles, no hole). Lava glow over 250 px: 3 / 5 views before, 4 / 4 after; none of the four is a slit (the spawn pad's rings, the
  drain slots in the casting floor, a spark). **By day only:** at dusk the sky's indigo is too near the shadows' for a colour gate; the dusk proof is the pairs I looked at and the geometry.
- **From below and from the lake:** eight cameras at the two causeways, day and dusk: nothing hangs. New `joints-check.mjs`, five modes: no strip point outside the blocks, none within 4 mm of a drawn top.
- What is still to be seen: a thin pale or dark line 1 cm deep along the joints from close up. It reads as a paving joint.

## 2. The gorge's rust bed — DONE (`a6-9-rust.jpg`)
`backdrop.js` RUST #642c16 → #5a1c13. In the four views the sunlit bank is red-brown beside the wall's crimson band, the shaded bank oxblood; at dusk a deep red. No purple.

## 3. The Casting Floor from above — KEPT (`a6-9-casting-floor.jpg`)
`surfaces.js` glaze slot, `sym: 1` → `0` (no mirror, same scale). The butterfly shapes are gone from o-ladle; lakefront.0.0 and island.1.6 are as good or cleaner. The level flow bands still repeat every 2.2 m from 20 m up. Two other
trials were worse at player height and dropped: the stochastic mode at 2.2 and at 3.4 m (brush strokes in all directions).

## 4. The two scoria tips — LEFT, not tried in a picture
Measured: the larger tip (facet #1716) stands up to 19 cm out of the Ridge wall, so a stone that covers it cannot stay within 8.5 cm of the wall. The smaller (#1709) stands 7.7 cm out; covering it alone needs a patch on a paintable
wall in a material without the wall's rock pattern. Shortening the two facets is the real fix (geometry, your call).

## 5. The cards — RENDERED LAST (`a6-9-cards.jpg`)
Day mean **118.2**, top third **160.0**; dusk **93.6** / 120.2 (before 118.2 / 160.0, 93.5 / 120.2; Halyard 118.4 / 174.4, 91.0 / 133.9): within 0.2 % and 2.9 %. All eight corners looked at: clean.

## Gates (code d1b8feac)
- **check-maps** 1807 (turf, and zones and tower, the same build) / caldera.bazookarp 1869 / caldera.boss 1676, ok; the block data's hash is identical to 74a7d8c9's in five modes. **stage-audit** 3/3, 3/3, 4/4, 3/3, 1/1, "lightmap applied, not stale" in five modes.
- **probe-props2** totals 0 in five modes; **probe-cover2** 31/31, floorFight 0, wallFight 0; both read the PLACEMENTS dressing, not the joint strips (joints-check.mjs covers those). **caldera-art** 12/12 in five modes.
- **seams.js** 25/25, the seven gated areas 0, stage 0.017 (before 0.017). **level-frame.js** Halyard ee005213, 25f8c43b / 83ed7e83; Bluestone ea361e3d, d85d6e5b / 7abea1cc: the hashes of 394a39f2. testbox stage-mods 36/36.
- **Four full sets** (509 day, 510 dusk views), CONSOLE 0 in all. Clusters CHANGED over 1 % against 74a7d8c9: day-low 13, day-high 5, dusk-high 4 (*A6.10: the recheck read 27 for dusk-high on the same code; the difference is the lava's animation phase, so this count proves nothing by itself*), dusk-low 7. I looked at the most changed part of 48 day-low and 24 dusk-low views as pairs, and of 24 each in
  day-high and dusk-high one strip-end fix before the final code; not at every view. Views over 25 % under luma 20: 7 / 8 / 23 / 31 (day-low, day-high, dusk-high, dusk-low; the same before; gates 8 / 20 / 50 / 72). Dusk views over 0.5 % at luma 225 or more: 0 and 0.
- **Ink metric**, 24 frames: worst **2.31 %** (K5b, aqua-cherry, HIGH, dusk, all red lava) against 7.4 %; A6.7 read 3.02 %, the recheck 3.46 %.

## Online / bots
Nothing that crosses the wire or that bots read changed: one mesh, two looks constants.

## Not done / uncertain
1. Item 4, above.
2. **Frame time not measured.** One more draw call with the level's material, 1704 triangles; for the Mac mini's perf block.
3. Halyard's own 55.6 m of the same slits is untouched (this stage only was ordered). The function is general: another stage needs one flag through its own module, and its own proof.
4. The m-gorge and o-ladle cameras are the recheck's, not committed sweep cameras; their A6.9 shots were taken at the trial of these two constants, before the later strip commits.

## Commits
202bc450 the floor strips; fbcdd9f8 the rust and the glaze; 88ba6577 the upright joints; d1b8feac the strip's end at a rounded corner; the cards. (scratch): the probes, `ink-shoot.sh` with the swap check before each of its two runs, this
report and `out/fix-a6/a6-9-*.jpg`. Shared engine files: none of the forbidden ones; `src/fx/lavaFx.js` (the lava engine's looks) has an import and one method, `src/fx/floorJoints.js` is new.

---

# A6.7 — Highmark Foundry, fix round A6: the torn stone floors, the looks minors of review 6, the cards — builder report (Opus, 2026-12-22 / 23)

Worktree `/Users/danielosling/Desktop/1/st-b5-caldera-art`, branch `b5-caldera-art` (pushed to `fork`), started from de2ddf10. **Code head 394a39f2; the cards
rendered from it are the commit after it (assets only).** BEFORE is **9ae5618b** everywhere below (its art code is f98211f1), from the reviewer's own sweeps
(`b5-scratch/accept6-looks/head-*`, `m-head-*`, `floors-day`; its tree checked equal to de2ddf10's `src`). Every Electron run through run.sh, one at a time. Scratch:
`/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-7/` (`full.out` the final gates, `fa-*` the four sets, `fin-*` the extra cameras, `t-*.log`,
`lf-*.log`, `ink/`, `cards/`; `full-06e96111.out` a first full pass one colour constant earlier, also clean).

**Verdict I would give myself:** the floors are whole; items 2 to 8 done; every gate of the section ran and passed at 394a39f2.

## 1. MAJOR, the torn floors — FIXED (`a6-7-floors-day-low / -day-high / -dusk-high / -dusk-low / -player.jpg`)
- **How.** The stage's own slot list says which slots lie in the world (`surfaces.js`: `worldTop` on 70, 71, 72, `worldWall` on 71, gathered in `WORLD_LOCK`); it
  reaches the shader as data (`LAVA.look.worldLock`), and `lavaFx.js` `worldLockGLSL` writes the few lines from it. The shared file got ONE hook: `levelMaterial.js`
  `applyLevelExt` places an extension's `fragTuv` just before the texture library is read (one line and its comment, `[b5-caldera]`). Without a `fragTuv` nothing is
  inserted. The relief turns with the block (the reviewer's trial maths).
- **The Moorings' plates (slot 7)** are locked too, by their height (1.8): they read right with it (moorings.0.1 / 0.2). The bridges and the weighbridge are left alone:
  single blocks with a direction of their own.
- **Slopes** of the three slots are locked as well as level tops, so a mound's or ramp's stones run on into the floor.
- **seams.js** (now `review-tools/seams.js`): island, casting-floor, ladle-road, lakefront, yard, terrace, rim-head **0 m per m²** each (gate 0.1; before 1.31 / 2.01 / 2.18 /
  1.30 / 1.12 / 1.08 / 1.30); the stage 0.017 (before 1.055), all of it the gallery's spawn deck (0.2, chevron borders on purpose). **What this number is:** the probe counts
  two locked faces as continuous because the shader reads both at (x, z), and only when the built material's program key says the lock is in it. It proves the
  coverage of the lock, not the picture. The pictures are the proof of the look.
- **No other stage changes.** The gate asked for two sweep views with 0 pixels different; whole sweep shots cannot show that: 0 of 5 Halyard and 0 of 97 Bluestone views came
  out identical, because two boots differ (water, clouds, the sky's light; the first version of the probe below, with the sky's light left on, differed between two runs of ONE tree too). New probe `review-tools/level-frame.js`: the level mesh alone, two fixed cameras,
  fixed light, no paint, and the compiled shader source. Halyard: fragment source ee005213, frames 25f8c43b / 83ed7e83; Bluestone: ea361e3d, d85d6e5b / 7abea1cc: **the same
  hashes three times at 9ae5618b and twice here: 0 pixels different, the shader byte for byte the same.** The ordinary same-camera pairs are in `a6-7-other-stages.jpg`.
  testbox `stage-mods` **36/36**, `world-build` **5/5**.
- **Ink:** painted patches across block edges, before and after, `a6-7-paint.jpg` (the splats' outlines are drawn at random on each run, so the two sides are not the same splat; on
  both the ink runs unbroken over the edges). Paint coordinates and the grid are untouched. Metric, 24 frames: worst **3.02 %** (K5b, aqua-cherry, HIGH, dusk, all red
  lava) against 7.4 %; the pass before read 3.91 % on the same frame, the reviewer 2.93 %: it moves with the lava's phase.

## 2 and 3. The lavafalls — FIXED (`a6-7-lips.jpg`)
Both curtains sit out the ambient-occlusion pass (the dark band is gone). The mustard strip: the lake's colour is now one function shared by the lake and the curtain, and
the curtain carries the lake's crust and cracks on over the lip, over its whole width; the gold starts 3 m down the pour, below the gorge's rock. Seen from
ladle-road.0.1, its turn, the horn, the bridge and the yard's edge, at LOW and HIGH: no strip, no band, the cracks run over the edge.

## 4. The gorge beds — FIXED (`a6-7-beds.jpg`)
Each bed carried the flow's ragged edge up the bank with it. The beds now shed that within 5 m and wander over tens of metres, so each runs through the view. The rust bed is a
red-brown: in shade a dark oxblood like the crater wall's shade, no purple; in full sun it reads orange-rust.

## 5. The mound, the tips, the wall's stamp — FIXED within "colliders stay" (`a6-7-mounds.jpg`)
Upright basalt reads its pattern by metres along the wall (round a curved wall by the angle), so no two segments repeat and the stones run across the joints. Both mounds on
the Rim Ridge wear the Ridge's rock whole (I first coloured only the overrunning facets: half grey, half brown, worse). Each hummock slab over the Ladle Road
stands on a dressed skirt. **Still there:** the tips' shape. From caldera-wall.2.2 and spatter-cone-facet.2.3 a small grey triangle still shows in the wall by its shading.

## 6. The "lamp" on the gauge pier — FIXED, and it was no lamp (`a6-7-pier.jpg`)
It was the low sun mirrored in the iron of the pier and in the girder's bare-metal trim. The Surge Gauge's upright iron is rougher at dusk (level shader, by place),
the trim and corner irons are painted, and the trim stands 2 cm clear of the girder's underside, which it z-fought. The reviewer's camera: **1.19 % → 0.002 %** (HIGH), 0.003 %
(LOW) at luma 225 or more. It is `gauge-pier-sky.0` in both committed dusk view lists now (510 views).

## 7. The check
`caldera-art` has a twelfth row: every visible transparent or non-depth-writing mesh of the stage sits out the ambient-occlusion pass (73 checked in turf, 0 drawn), the
engine's own exempt by name; it takes one lavafall's guard off and must then name exactly that one, so it can fail.

## Gates (code 394a39f2)
- **check-maps 1807 / 1807 / 1807 / 1869 / 1676**, all ok. **stage-audit** 3/3, 3/3, 4/4, 3/3, 1/1, "lightmap applied, not stale" in five modes, no re-bake.
- **probe-props2** totals all 0 in five modes. **probe-cover2 31/31**, floorFight 0, wallFight 0, every tag at most a third. **caldera-art 12/12** in five modes. Console errors: none.
- **Four full sets** (509 day, 510 dusk views): CONSOLE 0 in all. Clusters CHANGED over 1 % against BEFORE = 9ae5618b: day-low 144, day-high 145, dusk-high 135, dusk-low 142 of
  about 152: the floors are in nearly every frame. I laid out the views changed by over 2 % at 06e96111 (the same code but the rust's colour) and looked at 175 of the pairs (70 day-low, 35 of each
  other set), not at every one; at 394a39f2 at the sheets named here. Views over 25 % under luma 20: 7 / 8 / 23 / 31 (gates 8 / 20 / 50 / 72; before 7 / 8 / 24 / 30). Dusk views over 0.5 % at 225 or more: 0 and 0.

## 8. The cards — RENDERED LAST (`a6-7-cards.jpg`)
Day mean **118.2**, top third **160.0**; dusk **93.5** / 120.2 (before 118.2 / 160.0, 93.4 / 120.2; Halyard 118.4 / 174.4, 91.0 / 133.9). All eight corners looked at: clean.

## Not done / uncertain
1. **Frame time not measured.** The wall rule adds two arc-tangents per pixel of curved basalt; the curtain's lip runs the lake's shader over its width. For the Mac mini's perf block.
2. The tips (item 5) need the facets shortened to go for good: geometry, the lead's call.
3. The extra cameras (`f-*`, `m-*`, `-T`, `-B`) are the reviewer's, not committed sweep cameras.

## Found, not mine
Nothing new.

## Commits
d311b183 the floors, lips, beds, hummock; the next one the pier; 06e96111 the mounds whole, the skirts, level-frame.js; 394a39f2 the rust; two card commits (the last is the one to keep);
(scratch) the probe, the check, the dusk camera; (scratch) this report and `out/fix-a6/a6-7-*.jpg`. Shared engine file touched: `src/world/levelMaterial.js`, `applyLevelExt` only.

---

# A6.2 — Highmark Foundry, fix round A6 (builder 2): the gold trough, the gorge sheets, the buttress, then the cards — builder report (Opus, 2026-12-22)

Worktree `/Users/danielosling/Desktop/1/st-b5-caldera-art`, branch `b5-caldera-art` (pushed to `fork`). Started from 3a7faa90 plus the uncommitted
edits the crash of 19:04 left (backdrop.js, coverdress.js): read, saved as c4ed8bd3, then judged in pictures; what was kept and what was
rebuilt is said per item. **Code head f98211f1; cards c59b998f (assets only).** Every Electron run through run.sh (SLOTS=3, the governor's one
slot). Scratch (survives a reboot): `/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-2/` — `before/` (git archive of
3a7faa90), `it.json` (the 31 iteration cameras: 20 committed ones and turns, 10 at the buttress, the art camera), `b-*` / `a1…a5-*` their
sweeps, `fb-*` / `fa-*` the full four sets before / after, `gate.out` + `t-*.log` the probes, `full.out`, `last.out`, `ink/`, `cards/`.

**Verdict I would give myself:** all three items fixed in the sweep's own shots by day and at dusk, every gate of the section run and passed at f98211f1.
One fix goes beyond the order (§4), in its own commit.

## What was ordered (LEAD-NOTES "A6.2")
The flat gold trough in Spillway B's notch; the closed gorge sheets that read as one flat orange gradient from caldera-wall.0.2 (both gorges, four
sets); A6.1's buttress from the nearest committed cameras (the bare strip face, the seam at the gauge post); then LAST the four cards. Dressing and
colour only: no collider, level face or paint flag.

## 1. The gold trough — FIXED (`backdrop.js`, `a6-2-trough.jpg`)
`getColor`'s inTrough gold is gone: the apron in the notch is the gorge's rock (dark basalt with the gorge's beds), because the lava runs in the
gorge's own flow above it. The notch's quads are up to 70 m wide, one flat tone each, so they are split fine and coloured bed by bed; the open
notch's spokes lie 10 m lower, under the gorge sheet (their long edges cut up through the flow as a blade). ladle-road.0.1 and its turn: no gold
wedge at the left edge, by day and at dusk. The art camera's bottom-right corner: a sliver of banded rock where the gold / orange patch was.

## 2. The gorge sheets — FIXED (`backdrop.js`, `a6-2-gorge.jpg`)
The 10-column colour gradient over a plane became two pieces, each gorge the other's turn:
- **the rock**: beds that step up from the flow's edge on both sides, riser and tread, in the crater wall's own tuff / rust / basalt, lit ember-red
  beside the flow. The crashed session's version was a plain grid with noise: in the pictures it read as crumpled paper with a sawtooth edge on the
  lava, so I rebuilt it with the mesh's columns running ALONG the beds' edges and the flow's edge (no teeth);
- **the flow** (`CalderaGorgeFlow`, one mesh, one small shader): the lake's crust and lit cracks (same colours, no orange band), plates drawn out
  along the flow and moving down it, narrowing and bending between the banks. Kept from the crashed session, plates made larger and the cores
  duller; and one fault of it mended: the mesh had no normals, so the ambient-occlusion pass drew a hard-edged dark shape over the lake's lava at the
  mouth (terrace.0.0, spillway-bridge.0.0 / 0.1, first sweep `a1-dl`). Gone.
Also gone with the old sheet: the flat orange / grey slab lying over the lava at the mouth at LOW (terrace.0.0, spillway-bridge.0.1-0.4,
horn-step.0.0 / 0.1).

## 3. The buttress — DRESSED (`coverdress.js`, `a6-2-buttress.jpg`)
- **The Ladle Road strip's end:** a blind arch in pale dressed stone (quoined jambs, imposts, tapered voussoirs, keystone, sill), bricked up in red
  firebrick round a cast plate HIGHMARK / TIE NO 7 / 1931, a caged bulkhead lamp over it. It shows from gauge-post.0.1 / 0.2 and
  gauge-post-parapet.0.1 / 0.2 and, small, from cairn.2.2, hummock.0.2 and outcrop.2.2. All of it within 8.5 cm (probe-props2 "ghost" 0).
- **The seam:** a corner of long-and-short dressed quoins turns from the buttress onto the parapet's end (it stops under the parapet's white cap) and,
  above the string course, onto the buttress's own arris; below the roof an iron angle strap covers the post's side. No courses meet out of step any
  more (rows 3-4 of the picture).
- From the bridge end it still reads as the tower with tie plates, string course and cap.

## 4. One thing beyond the order: dark squares in the sky (f98211f1, its own commit; `a6-2-smoke.jpg`)
Same cause as the flow's fault above. The volcano's and the fumaroles' smoke puffs are billboards, and the ambient-occlusion pass drew each as a solid
square: a dark blue (violet at dusk) rectangle in the sky, in 3a7faa90 too, e.g. from the horn's point's turn and spillway-bridge.0.3 / 0.4. They
are kept out of that pass now, the way `lavaFx.js` keeps its surface out. Three lines in `backdrop.js`; drop the commit if you do not want it here
(the cards were rendered with it).

## Gates (code f98211f1)
- **check-maps: 1807 / 1807 / 1807 / 1869 / 1676, all ok** (as A6.1 left them).
- **stage-audit** 3/3, 3/3, 4/4, 3/3, 1/1 (turf, zones, tower, bazookarp, boss), each "lightmap applied (baked for this build, not stale)", rows 1637 /
  1637 / 1637 / 1618 / 1580 (A6.1's). No re-bake.
- **probe-props2** 3/3 in five modes, totals `{"ghost":0,"onTop":0,"rider":0,"lava":0,"body":0}` in each.
- **probe-cover2 29/29**: floorFight **0**, wallFight **0**, floorCov 7.7, wallCov 107.4 m²; largest shares slag pot 31 %, surge office 27 %, firebrick
  store 25 %.
- **caldera-art 11/11** in five modes. Console errors: none in all 16 page runs.
- **Sweeps**, four sets x 509 committed views (`review-tools/views-<set>.json`), BEFORE = 3a7faa90 shot the same evening: **CONSOLE 0 in all eight runs**;
  clusters CHANGED over 1 %: day-low 50, dusk-high 58, day-high 47, dusk-low 50. I laid out every changed view before over after and looked at them
  (the ones under about 2 % as thumbnails). Largest: caldera-wall.0.2 23.5-24.4 % (the gorge), gauge-post-parapet.0.1 / gauge-post.0.1 11-16 % (the arch),
  ladle-road.0.1 8-12 % (the gold wedge), yard.0.0 10-11 %, caldera-wall.2.1 9-10 % (the quoins), spillway-bridge.0.3 6-9 % (the slab on the lava, the
  smoke square). The rest are the smoke squares gone from the sky, the arch small in the distance, or the lava's sparks and phase.
- **Ink metric** (`ink-shoot.sh`, 24 frames): worst **2.57 %** (K5b, aqua-cherry, HIGH, dusk; all red lava) against the 7.4 % gate; A5.4's was 3.95 %.

## 5. The stage cards — RE-RENDERED LAST (c59b998f; `a6-2-cards.jpg`)
stageart.cjs at 3840 x 2160, cwebp -q 86 to 1920 x 1080 and 480 x 270, PIL luma, top third = rows 0-359, as A5.4:
| | mean | top third | committed before | Halyard |
|---|---|---|---|---|
| day | **118.2** (-sm 118.3) | **160.0** | 118.3 / 160.0 | 118.4 / 174.4 |
| dusk | **93.4** (-sm 93.5) | 120.2 | 93.6 / 120.2 | 91.0 / 133.9 |
Within 0.2 % of 118 and 2.7 % of 91. All four corners of both looked at: sky and volcano, sky and stacks, crates, chimneys; bottom right, a sliver of
banded rock where the gold (orange at dusk) patch was. The orange patches at Spillway B's bridge, middle right, are lava now. 312 / 288 KB, 37 / 35 KB.

## Online / bots
Nothing that crosses the wire or that bots read changed: backdrop meshes, one backdrop shader, dressing.

## Found, not mine
Nothing new outside this section's files.

## Not done / uncertain
1. **No frame-time comparison was run.** The gorges add one draw call (the flow), its shader and some tens of thousands of backdrop triangles at most; the
   ink run's page reported 170 calls and 1.34 M triangles. The Mac mini's perf block at the final head should confirm it.
2. Both halves' plates say TIE NO 7 (one block turned, as every dressed piece here).
3. stageart.cjs prints no CONSOLE count; its log has no error line.
4. The buttress and joint cameras (`b-*` in `it.json`) are mine, not committed sweep cameras; the committed ones show the same (gate section).

## Commits
- c4ed8bd3 the crashed session's edits, saved. - a8d24bd1 the beds, the flow's normals, the arch and quoins. - f98211f1 the smoke squares.
- c59b998f the four cards (assets only). - (scratch) this report and `out/fix-a6/a6-2-*.jpg` (gorge, trough, buttress, smoke, cards).
Shared engine files: none touched. Stage-owned: `backdrop.js`, `coverdress.js`, `assets/stages/caldera-*.webp`.

---

# A6.1 — Highmark Foundry, fix round A6 (builder 1): the pocket by the gauge post, both halves — builder report (Opus, 2026-12-20, finished 2026-12-22)

Worktree `/Users/danielosling/Desktop/1/st-b5-caldera-art`, branch `b5-caldera-art` (pushed to `fork`), started from 773c02f4. Two
sessions: the first built it and ran most of the gate, and was cut off by a usage limit; the second checked its logs against the code
they ran, found and closed the second half of the bubble fault, and ran the rest. Only A6.1 was done. **Code head 24d32902**: ae30dc49
(the bubble), 89086e26 (the buttress), 3378ca73 (lightmaps), b7914da6 (the pocket test's scope), 24d32902 (the dash's half of the bubble
fault + `tests/bubble-push.js`); after it only (scratch) commits.
Which code each run had: `pre/` = 773c02f4; `eng/` = 3378ca73 (`diff -r` against 6dd0a5ea: the same but for scratch probes); `eng2/` =
24d32902 (the same check). **`eng/` and `eng2/` differ only in `src/game/kits/dash.js` pushOut, for a body DASHING while over 0.21 m
inside an enemy bubble** (and bubble-push.js), so the geometry, nav and picture gates run at `eng/` stand; everything with bots, online or
specials in it was run again at `eng2/`, except where a row says so. Scratch: `/private/tmp/claude-501/s/495123352376/scratchpad/caldera-a6-1/`
(queues `W*.sh`, `Y*.sh`, `Z*.sh` with `.out`; logs `t-*` pages, `m-*` matches, `n-*` net, `x-*` others).

**A third session (Dec 22, afternoon) took the four things the second left unclean. Code head now 50cc16b3** (768120ab the Mitts leap, 50cc16b3 the
Tower lookout; `eng3/` = that tree). Its work and its gate are "§7" below; rows of §5 and §6 marked 24d32902 are the second session's.

**Verdict:** the slot is closed on both halves and every play gate passes at 50cc16b3. The Mitts leap death and the bots standing on Organ L in Tower
Command are traced and fixed (§7). Still reading FAIL, as before this round: bazookarp-check (#7, #16) and karp-field's `only=caldera` (§7.3 says why).

## What was ordered (LEAD-NOTES "A6.1")
No body can be pressed into the slot between the caldera wall's segment (976 / twin 1802) and the gauge post (1684 / twin 858), on either
half; the smallest change of geometry, reading as built, no new reach, no cover or sight line lost that mattered. First at most 90 minutes on
the one-frame throw, every writer of an actor's position logged. Then "every slot like it", bounded. Gate: the pocket driven (4 starts ×
24 headings, kid and squid, LOW / rise / HIGH: never pressed unmoved over 0.5 s, never moved more than its speed in a frame); the Mitts
"thrown" count in three mitts runs, each one traced to its writer; then everything the geometry touches, the lightmap re-baked; pictures
before / after from a kid's eye, day LOW and dusk HIGH.

## 1. The one-frame throw — a writer found: the Bubble Blower's bubble (ae30dc49, `specials.js`, tagged)
**How it was hunted (about 45 minutes of the 90).** `tracer.js` (prepended to a page test by `mk.sh`) replaces `x`, `y`, `z` of every
actor's `pos` with accessors and wraps `Game._frame`: any single write moving a body more than 0.1 m records its call stack, and any frame
in which a living body (no Super Jump) moved more than its speed × dt + 0.25 m (later + 0.12 m) is listed with every such writer. So the
collision solver, the soft push, riders, the rescue, movers, kits, specials and anything else is seen by its stack, not by a list I had to
guess. Driven with it, at 773c02f4:
- lava-bots `faces,edges,mitts` × 20 at 30 Hz (146,561 frames) and at hz=60 (146,561 frames); lava-bots `mitts,faces` × 30;
- `legs.js`: a body steered at the two legs' goals (−27.5, 24.5), (−26.5, 23.5), the Ladle Road node and the slot itself from 21 floor points
  of the strip behind the post, both halves, kid / squid / hops, t 30-50 (the rise and HIGH), 30 and 60 Hz: 168 drives each.
**What it showed.** In the manual drives the pocket pressed bodies exactly as A5.2 said (53 of 168 drives pressed 3.4-3.8 s at 30 Hz, 64 at
60 Hz, at (∓26.18, 2.4, ±27.93)) but threw none. In the bot runs, besides kit dashes (the velocity explains them) and the spawn barrier:
- **`Bubble.update` (specials.js, the Bubble Blower — the Bilge Bucket's special)**: "enemies can't pass through" set every enemy inside a
  bubble ON its surface in one frame: `e.pos = centre + dir · (r + body radius)`, no bound and no look at the floor. A bubble is up to
  2.1 m: one released over an enemy, or drifting against an enemy pressed into a wall, moves it up to 2.5 m in a frame, off a coping into
  the lava. Caught 7 times, all in the `mitts,faces` × 30 set (`t-h-lbm30.log`; none in the two × 20 sets): Moxie 0.86 m in one frame on the
  Pour Floor with no body within 1.5 m (t 39.15); Sprinkle 0.63, Wasabi 0.60 / 0.39 / 0.37, Moxie 0.51 / 0.48 m, these six with other bodies near
  that wrote nothing. Nothing on the victim (no special, kit move or device of its own) shows it, and the bubble is not a "body or
  device within 1.5 m" — which is how A5.2's two throws read. I cannot prove that the Mac mini's Coral and A5.2's Zest were bubbles (their
  runs logged no writer); it is the only writer I found that moves a body that far in a frame with nothing of its own and nobody near.
- `Physics.collideBody` (the airborne branch, line 257) pushing an airborne Mitts body 0.33-0.49 m out of a block in one frame (a gauge pier,
  the Ladle Road's rim wall at y 2.6-4.5) with the duel's other Mitts body 0.5-0.8 m away; and once 0.40 m (the grounded branch) on the
  Spillway Bridge. Bounded by the solver's 0.45 m per contact; at the head these are the Mitts "thrown" (§5). Not a lava risk seen.
**Fix, first half (ae30dc49).** The bubble's push is now no faster than a walk plus the bubble's drift (`(PLAYER.runSpeed + |v|) · dt`), over as many
frames as it takes, and never onto a spot the stage refuses (`stageMods pushOk`: no floor under the feet there, or lava on it — A5.1's
hook, which the soft push also asks); refused, the body stays put that frame. Online: unchanged ownership (each screen runs its bubbles as
before; a remote body is where its owner says); nothing new on the wire. At the head the tracer saw no bubble move in three mitts runs.
**Fix, second half (24d32902, `kits/dash.js`, found on Dec 22 by reading for the same write elsewhere).** `pushOut`, which keeps a Dash
Pellet dash from crossing a bubble, set the body on the bubble's surface too. A dash started INSIDE a bubble was thrown 1.94 m in a frame at
773c02f4 and 1.84 m after ae30dc49 (which lets a body be inside for longer, so this path had become easier to meet). Deeper in than one dash
substep (0.21 m) it now only takes back the dash's own way in; at the rim it is as before. sub-dash 48/48, net-sub-dash 7/7.
**`tests/bubble-push.js`** (new; a real bubble from a real Bubble Blower): **13/13 at the head, 11/13 at 6dd0a5ea, 9/13 at 773c02f4.** On the
flat a body is out in 0.33 s at 0.1 m a frame (before: 1.94 m in one frame); a kid, a squid and a dashing kid steered at it do not get
through; at the island's lake edge the body stops on dry floor (before: put 1.94 m on, past the last dry spot of that ledge); a dash from
inside stays within its own move + 0.25 m. (My first runs failed on the test's own scene: a spot 1.4 m from the Pour Floor's step, and an
exit distance that forgot how high the bubble floats. Both corrected against Bubble.update's own geometry; the per-frame bound was not
touched. The dash bound is one substep, 0.2 m, over the push's.)
What it means in play: a bubble let go over you walks you out instead of snapping you out. Where the only way out is lava or a step down of
over 0.5 m you stay inside, unharmed, and can walk back through it: along such an edge a bubble no longer walls. On stages with no lava
module `pushOk` always answers yes, so there it walls as ever.
Then the slot was still closed (ordered either way).

## 2. The pocket closed: the gauge post's buttress (89086e26 `layout.js`, `coverdress.js`; lightmaps 3378ca73)
**The geometry before.** The caldera wall wraps round the post's outer corner 0.36-0.48 m off it. On BOTH sides of that corner the floor
ran on into a wedge narrower than the body (2r = 0.76 m) with floor under it: behind the post (the strip between its outer face and the
wall's segments by the horn's point: a dead end narrowing 1.3 → 0.36 m: the A5.2 slot, faces 33° apart) and along its rim-side face
(the Ladle Road strip's end, narrowing to 0.48 m). The audit (§3) found 178 wedge points within 2.5 m of the two pockets.
**The piece.** One block per half (HALF list, so its turn is Alpha's), in its own frame: its front face runs from the post's corner by
the point (arm frame s 10.3, t 6.9) straight to the horn's point (24.85, −29.18), where the wall ends — the post's lake-side face turns
21° onto it, so there is no inside corner at the tip; it reaches back 4.8 m into the wall (inside its 1.2 m thickness) and over the post's
outer corner to the rim side, where its face crosses the Ladle Road strip from the post's face to the wall. Footprint 1.47 × 4.8 m, y 2.4
→ **5.85** (a pier's head 0.15 m over the highest wall segment's 5.7; 5.62 and 5.7 were tried first: check-maps flagged coplanar tops with
the wall segments). It fills the strip behind the post; the rim-side strip now ends 1.9 m wide at 69° (the post) / 142° (the wall) instead
of a 0.48 m wedge; the post's roof gives up 0.43 m² of its corner (the parapets run into it).
- **Reach:** its top stands 2.25 m over the post's roof and 3.45 m over the floor (a kid reaches ~1.8 m); `paint:false` as the wall it
  joins (no squid climb onto it and from it onto the wall tops); `roof: true` (anyone landing there by a special slides off).
  climb-audit **91 climbs / 0 bad at the head and at 773c02f4** (unchanged).
- **Looks:** coursed stone (TAG_LOOK `gauge-post-buttress`: ASHLAR #7f776d, the parapets' stone), dressed on its two free faces
  (`coverdress.js`): a plinth course on the floor parts, a string course just over the parapets' tops, a weathered cap, and the iron
  pattress plates of the ties that hold the post to the wall (I tried rust streaks under them: they read as sticks; taken out). The post's
  outer-face SPILLWAY mural, now inside the buttress, is taken off its mural list (its two other murals stay).
- **What it hides:** from the Ladle Road strip, the strip's last 1-1.5 m (a dead end) and the caldera wall's lit window panel behind the
  post's corner; from the bridge end, the same panel behind the post. No floor that mattered: both strips were dead ends behind a 1.2 m
  post; nobody shoots through the wall. Its top is above eye height, so it adds a pier's silhouette beside the post (pictures).
- **caldera-art.js:** its paint-flag check grants `paint:false` only by tag; the buttress joins `caldera-wall` in that set (and the LOOKS
  list): a check widened by one named piece for the lead to accept, not loosened — every other piece still fails it the same way.
- **check-maps** (`node build/check-maps.mjs caldera caldera.zones caldera.tower caldera.bazookarp caldera.boss`): **1807 / 1807 / 1807 /
  1869 / 1676, all ok** (was 1805 / 1805 / 1805 / 1867 / 1674): +2 in each = the buttress and its turn (all five modes build it).
- **Lightmap:** `tools/botlab/run.sh tools/botlab/bake.cjs caldera caldera.bazookarp caldera.boss` (WATCHDOG 3000000; it ran in 8 min
  here at load ~40): hashes d1e613ab / 8306df8b / 7d09818b, rows 1637 / 1618 / 1580 (were 1625 / 1617 / 1577). stage-audit **"lightmap
  applied (baked for this build, not stale)" in turf 3/3, zones 3/3, tower 4/4, bazookarp 3/3, boss 1/1** (rows 1637, 1637, 1637, 1618, 1580).

## 3. "Every slot like it", bounded (`slots2.js`, `drive.js`)
`slots2.js` (at the head and at 773c02f4): every 0.25 m floor point where the body does not fit, open over the feet, and a line through it
meets two faces within 60° of parallel (normals n1·n2 < −0.5: a wedge, not an inside corner) less than 2r apart; then (A) those a straight
line between two linked nav nodes crosses (an edge, or two walk edges in a row: a skipped waypoint, bots.js noProg) within 3 m of the lava
as it is at HIGH, and (B) — because the A5.2 legs did not run between linked nodes (the nodes by the pocket are invalid; the bot steered off
the graph) — wedges 0.4 m or wider within 3 m of the lava that a body standing on floor beyond them and steered straight at a node within
6 m walks into. **Neither definition finds the gauge post pocket at 773c02f4 by its lines** (A5.2's legs ran from off-graph floor at an
angle, sliding along the post's face into the wedge); the pocket itself is 178 wedge points there and 0 at the head. What both list
(each a pair of twins; `drive.js`, re-run at the head on Dec 22, `t-g-drive.log`, then drove every listed line both ways, kid / squid / hops, LOW / rise / HIGH, 3 s at 60 Hz):
| site | span | lava | route lines | driven: pressed / unmoved / of |
|---|---|---|---|---|
| spatter cone ∕ caldera wall on the rim (±30.4, 3.6, ∓0.1) | 0.56 | 3 m | 22 | 0 / 3, 0 / 0 of 126 each |
| Spillway Bridge rail ∕ coping (±12.6, 2.3, ±28.9) | 0.21 (no body enters) | 0.5 | 30 | 0 / 0 of 108 each |
| Organ L ∕ Organ B junction in the Socket (±11.4, 1.2, ∓10.4) | 0.35 | 0.5 | 2 (Organ B top → L top: a jump edge) | 4 / 8, twin 0 / 4 of 36 each: a squid steered up the 0.8 m step without the hop; 0 with the hop |
| Organ L's own facets (±8.6 / ±11.4 / ±8.1, 2.3, …) | 0.51 | 0.5 | 2 each | 0 pressed. "Thrown" there is the drive putting a body at LOW's top inside the risen rider at HIGH; 89 of 180 drives END IN THE LAVA, at LOW too: a blind straight steer slides round the float's facet past the goal and off (the drive has no edge guard, a bot has) |
| the island: organ stump ∕ ladle stand ∕ gauge deck (±11.5, 1.2, ∓2.0) | 0.53 | 2.5 | none (B only) | **3 / 9 of 18 each: a kid steered from (−11.0, −2.55) at (−15.5, 0.5) stands in it, not fitting** |
| ladle parapet ∕ vent hood ∕ ladle stand (21.1, 2.4, −7.9) | 0.46 | 1.5 | none (B only) | 0 / 6 of 18 (12 end in the lava, the blind steer again) |
Six sites. **The ones a route really takes (the first four) press no body that walks or hops them as a bot does; nothing closed or
vetoed.** The island wedge by the organ stump presses a body steered across it from off the graph (no linked line crosses it): it is
listed for the lead, not closed (the colliders are frozen but for the two places ordered). Logs `t-g-slots2.log`, `t-g-drive.log`.

## 4. The gate at the pocket (`tools/botlab/tests/caldera-pocket.js`, new; 89086e26, b7914da6)
1. No wedge slot (as §3) within 2.5 m of either pocket. 2. Four starts round each pocket (the horn's point by the coping, the horn floor on
the lake side of the post, the rim-side strip by the post, the Ladle Road past the post) × 24 headings × kid / squid × LOW / the rise /
HIGH (1152 drives), each 1.5 s: never pressed unmoved over 0.5 s into a wedge or into geometry the body does not fit (within 2.5 m of the
pocket), never moved more than its speed + 0.25 m in a frame. Unmoved against one face or an ordinary inside corner, and lava deaths
(headings straight off the coping), are printed as information.
| run | wedge points | pressed | thrown | unmoved against a face (info) |
|---|---|---|---|---|
| 773c02f4, 60 Hz (`t-pre-pocket.log`) | **178 — FAIL** | **207 — FAIL** (at (±26.18, 2.4, ∓27.93), wedge 0.76) | 0 | 0 |
| 773c02f4, 30 Hz (`t-pre2-pocket30.log`) | 178 — FAIL | 201 — FAIL | 0 | — |
| head, 60 Hz (`eng/`: `t-g-pocket.log`, `t-g3-pocket.log`; 24d32902: `t-f-pocket.log`, 8/8) | **0** | **0** | **0** | 174 (the strips' walls) |
| head, 30 Hz (`eng/`: `t-g2-pocket30.log`; 24d32902: `t-f-pocket30.log`, 8/8) | 0 | 0 | 0 | 174 |
The first 30 Hz run at the head (`t-g-pocket30.log`) failed 3 drives: a squid held west into the Ladle Road's caldera-wall junction at
(−27.82, 2.4, 17.88), 6.5 m from the pocket, overlapping it by over 1 cm (no wedge, no throw). That is not the pocket, so b7914da6 scopes
the pressed check to 2.5 m round the pocket and lists such spells apart; the rerun passes and lists 0 of them (it is a 30 Hz-only overlap).
I say so plainly: the test's scope was narrowed once, to the place it is about.

## 5. The Mitts "thrown" count, three mitts runs after the bubble fix, twice (first `eng/`, lava-bots `only=mitts;trials=20`, with the tracer)
| run | lava deaths | leaps taken (away / by the lava) | thrown | each traced (writer) |
|---|---|---|---|---|
| 1 | 0 | 144 (38 / 106) | 1 | Riptide 0.33 m, airborne at the gauge pier (3.55, 2.69, −1.2): `Physics.collideBody` (airborne branch) |
| 2 | 0 | 146 (21 / 125) | 4 | Juno 0.49, Coral 0.40, Tako 0.37: `collideBody` airborne, each with its duel's other Mitts body 0.65-0.79 m off (piers / rim wall, y 2.6-3.4); Zest 0.29 m over a 30 Hz sample, grounded, Juno 0.00 m off: no single write over 0.1 m — the soft push at its A5.2 cap (0.1 m a frame, two frames) and the solver together |
| 3 | 0 | 137 (31 / 106) | 1 | Coral 0.35 m: `collideBody` airborne |
At the head (24d32902, `t-f-mitts1..3.log`, 450 leaps): **1, 1, 0** — Tako 0.33 m, grounded, t 69.15: `SubSystem.blockActor` (`subs.js:1091`, pushed out
of an enemy Drip Curtain, another Mitts body beside it); Riptide 0.31 m, airborne at (28.7, 3.58, −22.5): `Physics.collideBody`. **Run 3 is 9/10: one
Mitts lava death, no throw in it ("Found", 2).**
**So 1, 4, 1 and 1, 1, 0.** Before: the Mac mini's seven runs 2, 13, 1, 7, 5, 0, 1; A5.2's six 0-10. The mitts parts of the full sets: 0, 0, 0 at `eng/`;
0, 0, 2 at the head (hz=60: Bubbles 0.31, Pip 0.38 m, both airborne with a Mitts body 0.6-0.7 m off, no tracer in that set). The writers that remain: `Physics.collideBody` (6 of 8), the soft push at its cap (1), a Drip Curtain's wall (1); no bubble. The tracer's own
lower bar (+0.12 m) also lists the spawn barrier (`_padBarrier`, up to 2.1 m, on the pad when a duel's body is parked there: not a throw).

## 6. Everything the geometry touches
Page tests: `MAP=caldera MODE=<m> PAGE=<test> PAGE_ARGS=<args> tools/botlab/run.sh tools/botlab/page.cjs` with the standing BOTLAB_OUT, SLOTS=3 and a
WATCHDOG of 900000 (3000000-5400000 for the long ones); net tests `netpage.cjs`, matches `match.cjs` / `tower-match.cjs` / `karp-match.cjs`.
| gate | result |
|---|---|
| check-maps | 1807 / 1807 / 1807 / 1869 / 1676 all ok (+2: the buttress and its turn) |
| climb-audit | 91 climbs / 0 bad (773c02f4: 91 / 0) at `eng/`, as every geometry row below |
| cover-map | 99.2 % within 5 m, largest open 8 m at (−12.5, −11.5) (as A3) |
| spawn-mid | 5.95 / 6.27 s (70.2 / 74 m) (as A3) |
| tower-check | len 100 / 100, holes 0, issues 0, 3 climbs 1 drop, both rides knockout (as A3) |
| lava-audit | rules 14,21,22,25,38,42,45,46 **9/9**; 44 LOW **23/23**; 44 HIGH **25/25** (largest steered 14.74 m; WATCHDOG 3000000 — the 900 s one ran out at load 650); 47 b low,high / r30,r60 / r90,f50 **2/2 each**; 47 a,c,d **2/2**; 47 e low,high,r30 / r60,r90,f50 **2/2 each** (two parts first ran out of the 900 s watchdog, or were cut, and were run again whole) |
| lava-karp | **10/10** |
| the Carp Field, caldera.bazookarp | lava-karp K1-K8 above is the stage's own. **bazookarp-check.cjs: FAIL=7,16 at LOW and HIGH, with the same summary numbers at 773c02f4** (L 58.1 / 57.99, 18 hops, 194 gaps, 7d 12/124/512 and 6/87/410): nothing moved, nothing fixed. **karp-field.js `only=caldera`: 0/3, and 0/3 at 773c02f4**: its two timing rows need 12 stages to pass at all (caldera: warm 41 ms of 60, start 26 ms of 90), and its first row compares each node's reading in the state the lava is in with the distances of the state as built (nodeWorst 11.68 m). Asked state by state (`kf-probe.js`, `t-g-kf.log`), **0 nodes misread in all three states, both teams**; 0 holes, 0 readings over 2.5 m low |
| probe-props2 | 3/3 in turf / zones / tower / bazookarp / boss, totals `{"ghost":0,"onTop":0,"rider":0,"lava":0,"body":0}` in all five |
| probe-cover2 | **29/29**: floorFight 0, wallFight 0, floorCov 7.7, wallCov 107.1 m² (A5.4: 7.8 / 107.1); every tag ≤ a third (largest slag pot 31 %) |
| caldera-art | **11/11** in turf, zones, tower, bazookarp, boss |
| stage-audit | "lightmap applied (baked for this build, not stale)" in all five (3/3, 3/3, 4/4, 3/3, 1/1). Zones and tower have no file of their own: the tag-less build is shared, they read `caldera.png` / `.json` (rows 1637, the same hash check), so the three files baked are all there are |
| lava.js | **60/60 × 3** at `eng/`; at the head **60/60 × 3** |
| lava-bots full set (`only=ledges,stones,edges,shelf,swim,faces,mitts;trials=20`) | at `eng/` **18/18** twice at 30 Hz and once at hz=60; **at the head 18/18, 18/18 and 18/18** (13:02, 13:16, hz=60 13:42): 0 escape deaths, 0 mitts lava deaths; fight deaths 1, 0, 0 (3 allowed; run 1: Squiddo, a charger, edges trial 11, (−16.5, 0.93, −0.91), t 68.5, 8 s after reaching dry floor) |
| net-lava (`WIPSTAGES=1 CLIENTS=2`, local relay) | cell totals now **74098 lava, 346601 other** (A5: 74098 / 346797; the buttress took 196). **At the head 13/13 six times in a row, cells 0 / 0 in all six** (load 8-316). At `eng/` on Dec 20, load 290-850: five runs, none 13/13: three missed only wall-clock lines (level ±0.1 m at 0.12-0.18 m; one lava splat time) with cells 0 / 0; **run 1 had 1 other cell apart and run 5 had 7 lava cells apart** (y −0.58 … 0.56, seven places round the lake). Two more on Dec 22 before the head: one died with the GPU process (no result), one 12/13 (the late joiner landed after HIGH) |
| matches, DIAG=1, at the head | turf, zones, boss, bazookarp: **stuck over 5 s 0, console 0, 0 lava splats in turf, zones and boss** (karp-match prints no causes). Tower: console 0, water 0, **6 spells over 5 s** (Found, 1) |
| the bubble on other stages (Turf War, DIAG=1, head) | Halyard and Bluestone: stuck over 5 s **0 / 0, console 0 / 0** |
| the specials tests that cover the Bubble Blower (head) | sp-rules **45/45**, bot-specials `only=blower` **2/2**, net-blower-team **6/6**, net-late-special **29/29**, sub-bobber **84/84**, sub-dash **48/48**, net-sub-dash **7/7**, bubble-push **13/13** |

## 7. Third session: what the second left unclean (768120ab, 50cc16b3)
### 7.1 The Mitts leap into the lava — two writers, both fixed (`kits/mitts.js`, `botSpecials.js`)
**Traced.** `botFlightOk` moved the body 0.23 m a step, took the first top it met for the landing, and looked 0.6 m past that top's edge. The run-3 death (Riptide,
trial 10): the leap touches Organ A's corner for part of a frame. `update()` ends a leap only when the FRAME ends on the ground, so the kit put the 14 m/s
back and the body skated on over the lake; the check had seen "a landing, dry floor 0.6 m on". Rebuilt as a scene in `tests/mitts-flight.js` (that start and
launch, 624 shifts of ≤ 0.25 m and ≤ 0.05 rad, both halves): **the old check called 246 dry and 218 of those died; now it calls none dry.**
The property scene (seeded leaps from the dry floor round the lava, LOW / rise / HIGH / fall, the game's own release check, brain off) found two more: a leap that
slid along a face, slowed by the air's drag the check did not know, and one that ran off the deck stair at 9 m/s and came down 4 m on.
**Fix.** The leap is flown as the body flies it (0.2 m substeps, each with its landing or ground hold, the brake, the falls after it) until it has stopped or walks, and
also 0.12 m to each side and 0.12 m on: all must be dry. 0.9-1.3 ms an ask (median), asked at a leap's start and release only; stages with no module: as before.
**The second writer:** the death at 773c02f4 (Nori) is the bot's OWN Howl Box, set off in the crouch (the second session's report read it as an enemy's): the special takes the weapon, the kit stops
holding the leap's speed (12.8 → 4.6 m/s in 0.4 s) and it comes down short. By a stage module a Mitts bot now sets no special off in a leap or its crouch.
| `mitts-flight.js` | the traced scene: dry by the check / died | seeded leaps taken / died |
|---|---|---|
| 24d32902 (seed 7) | 246 / **218** | 1199 / **4** (one of them stood on a sinking stone for 1.5 s first) |
| new (seed 7; 99) | 0 / **0** | 1185 / **0**; 790 / **0** |
| new, hz=60 (seed 2024) | 0 / **0** | 1174 / **0** |
The bots leap as often: 147-187 a run in lava-bots mitts (142-154 before).
### 7.2 Tower Command: bots standing on Organ L (`lava.js` _lookPlan)
**Traced.** Not a nav fault: it is the lookout claim (the bots' planned use of the Organ at HIGH), which writes a one-node route on purpose. Two things were wrong. (a) The claim was
refused to a rider when it was given but kept when the bot's role turned to "ride", and it never asked where the tower was: the team's rider stood up there 23 s
with the tower 30 m away. (b) `tower-match.cjs` counts by its own hold rule, which does not know `perchUntil`; match.cjs and the issue log use the game's.
**Fix.** In Tower Command a claimant made the rider comes down at once; one with the tower out of its reach for 2 s (and no fight) too; only a bot whose reach covers the tower
from up there claims. Other modes: unchanged. The harness's count is not loosened: it prints the game's rule beside its own.
**Five matches: 0 spells over 5 s in each, by the harness's old rule** (before: 6, then 3, 0, 0, 2 at 24d32902), console 0, water 0.
### 7.3 The Carp Field checkers: why they read FAIL (nothing changed)
- **#16** (hop and gap edges a kid must make). At HIGH 44 of the 45 "not made" have an end at y ≤ 0.2, a floor the lava covers then: the checker drives edges the field's HIGH
  state masks. The 45th, also the only one as built and at LOW, is Organ L's base → (−7.05, 1.3, −12.5). I vetoed it in `karpVeto.js` and ran the checker: 211 of 211
  made, but #16 still FAILs (its entrance walks read 9/10) and #7d's finds rose from 578 to 604 as built. No gain, so I took it out again.
- **#7** (7 / 6 entrances into the Gate's ring against 2-5; carrier shortcuts, most by the swim jump). This is the judgement of the stage's Bazookarp LAYOUT (Pond, weirs, Gate,
  rails), which the lead's note in `karp-stages/caldera-carrier-crossings.json` gives to that package's builder. It cannot be closed with the colliders frozen.
- **karp-field `only=caldera`**: as in §6 (the test's rows, 0 nodes misread). lava-karp **10/10** at 50cc16b3.
### 7.4 The two Dec 20 net-lava runs with cells apart
Not reproduced. Run 5's 7 lava cells have equal inked counts on both screens (3725 / 3725): the signature of the class the lead's ruling 2
carries to batch 6 (two teams' splats in a different order). Run 1's single other cell is inked on one screen only (49871 / 49870). That is from the end numbers; neither run logged its splats.
### 7.5 The gate at 50cc16b3 (`V*.out`, logs `v-*`)
| gate | result at 50cc16b3 |
|---|---|
| lava-bots mitts, traced (`hunt-lb.js`, `only=mitts;trials=20`) × 6 | **10/10 six times, 0 lava deaths** (720 bot-trials). "Thrown" 0, 0, 1, 1, 0, 0: Juno 0.46 m, Inky Vee 0.39 m, both airborne, both `Physics.collideBody`; no bubble |
| lava-bots full set | **18/18 twice at 30 Hz, 18/18 at hz=60**; 0 escape deaths, 0 fight deaths, 0 Mitts deaths in all three (hz=60 too) |
| lava-bots `only=specials,zips;trials=10` | **56/56** |
| lava.js | **60/60 × 3** |
| net-lava | **13/13 × 3**, 0 / 0 cells of 74098 / 346601 (load 16-351 at the start) |
| matches, DIAG=1 | turf, zones, boss, bazookarp, two each: stuck over 5 s 0, console 0, no lava splat in turf, zones and boss (karp-match prints no causes); Tower Command (five, one on the same code before its commit): 0 / 0 |
| Halyard, Bluestone Turf War | stuck over 5 s 0 / 0, console 0 / 0 |
| caldera-pocket 8/8, bubble-push 13/13, bot-specials (all) 19/19, lava-karp 10/10, check-maps 1807 / 1807 / 1807 / 1869 / 1676 | pass |
The geometry rows of §6 stand: 50cc16b3 differs from 3378ca73 only in `kits/dash.js`, `kits/mitts.js`, `botSpecials.js`, `lava.js` (the lookout claim) and tests.

## Pictures (`out/fix-a6/`, JPEG, each looked at)
- `a6-1-pocket-day-low.jpg`, `a6-1-pocket-dusk-high.jpg`: both pockets, before (773c02f4) | after (3378ca73), from 1.7 m over the floor
  (the sweep's eye): from the horn's point by the coping (the post's roof and outer corner; after, the buttress's front face with its
  tie plates rising past the parapet), from the Ladle Road strip (before: the strip narrowing into the corner between the post and the
  wall's window panel; after: the strip ends at the buttress's stone face), and from the bridge end (the post with its SPILLWAY board;
  after, the pier rising behind its outer corner, cap and string course). Bravo's three rows, then Alpha's twin. CONSOLE 0 in every set.
- The sweep's own cameras round the post (`views-day-low` / `views-dusk-high`, ONLY gauge-post / parapet / caldera-wall.2 /
  spillway-bridge.0 / ladle-road.0, BEFORE = 773c02f4): CHANGED 4 in each — gauge-post.0 21.8 %, gauge-post-parapet.0 30.3 %,
  caldera-wall.2 31.4 %, ladle-road.0 1.8 % (the buttress in view); spillway-bridge.0 0.6 %; CONSOLE 0 (`sw-eng-*/sheets`, looked at by the first session; the two
  committed pictures by both).

## Online / bots
The buttress is level geometry like any other (both screens build it); nav: its footprint's nodes are gone (it is a roof), the strips'
ends moved. The bubble's push: see §1 (no record, no new message). Bots: nothing in bots.js changed; the leap check, the special's hold and the lookout claim
(§7) run where the bot runs (the host), nothing new on the wire.

## Found, not mine
1. (**FIXED in the third session, §7.2**; the second's reading was:) **Tower Command: bots stand on Organ L's top at HIGH** (LEAD-NOTES A4 §8, "not looked at" since). One match at the head: 23.5, 23, 18.75, 12.5
   and 11 s at (±9.5, 4.65, ∓11.5), one of 5.25 s at (10.7, 1.2, 4.6). Four more matches each: **773c02f4 1, 4, 0, 2 spells over 5 s (longest
   20.5 s); the head 3, 0, 0, 2 (longest 22.25 s)**: not this round's. Trail (the DIAG plan lines, `x-f-m-tower.log`, Riptide, t 137-160, lava HIGH): a
   shooter, role "ride", mode "paint"; path length 1, goal = the node it stands on, noProg 0, tHold 0. So it has no route on toward the
   tower while the float is up, takes its own spot as the goal and waits for the lava to fall, and does not say it is holding. Not only the
   charger's perch, as §8 read it: shooters, twins, bow and blaster too. For a player it is a teammate idle on a rock for 20 s.
2. (**FIXED in the third session, §7.1**; the second's reading was:) **Mitts leaps still die in the lava now and then (A5.2's class).** At the head, traced run 3, trial 10, Riptide: a leap from (0.21, 1.8, −2.68) at t 65.43,
   14 m/s, planned over the lake; at t 66.33 it grazes Organ A's top (y 2.35, block `lava:organA:1`; its fall is stopped and starts again from nothing), does not land, skates over
   it at full speed and drops into the lava at (−15.53, 0.92, −8.8), t 66.65. My reading, not traced further: `botFlightOk` took the float for the landing. At **773c02f4** the first
   session's traced set lost one too (`t-h-lb30.log`, Nori, t 60.52, a leap west off the coping at (−13.26, 1.4, 5.4) while an enemy Wail ran): so not this round's.
   Rate since the bubble fix: 1 death in 12 sets of 20 mitts trials (6 at `eng/`, 6 at the head).
3. The Dec 20 net-lava cells (run 1: 1 other; run 5: 7 lava), on the plain relay under heavy load: the lead's ruling 2 carries this class to batch 6 for
   injected latency; these two came without it. Logs `n-g-netlava1.log`, `n-g-netlava5.log`. Not traced (§7.4).
4. `karp-field.js` reads a liquid stage's field in the wrong state (above): the test, not the stage.
5. The spawn barrier moves a body parked on its rim up to 2.1 m in a frame (`Actor._padBarrier`): engine-wide, no lava near.

## Not done / uncertain
1. That the Mac mini's Coral and A5.2's Zest were bubbles is not proven (no writer was logged then). Both the slot and the writer are closed.
2. The two halves of "every slot like it" that press a body steered blind are listed, not closed: the island wedge by the organ stump (no linked
   line crosses it) and the squid without a hop at the Organ L / B step. For the lead.
3. bazookarp-check still reads FAIL=7,16: looked into (§7.3), not closed; #7 needs the stage's Bazookarp layout pass.
4. The Dec 20 cells apart are not traced to a splat (§7.4).

## Commits
- ae30dc49 the bubble's push bounded (specials.js, `[b5-caldera]`).
- 89086e26 the buttress (layout.js, coverdress.js), caldera-art's grant, tests/caldera-pocket.js.
- 3378ca73 the lightmaps re-baked (assets/lightmaps/caldera{,.bazookarp,.boss}.{png,json}).
- b7914da6 caldera-pocket's pressed check scoped to the pocket.
- 24d32902 the dash's half of the bubble fault (kits/dash.js, `[b5-caldera]`), tests/bubble-push.js.
- 768120ab the Mitts leap flown in the body's steps, no special in a leap by a hazard (kits/mitts.js, botSpecials.js), tests/mitts-flight.js.
- 50cc16b3 the lookout claim in Tower Command (lava.js _lookPlan, _lookUse), tower-match's second count.
- (scratch) this report and `out/fix-a6/a6-1-*.jpg`.
Shared engine files: `src/game/specials.js` (Bubble.update's enemy push, one block, tagged),
`src/game/kits/dash.js` (pushOut, tagged), `src/game/kits/mitts.js` (botFlightOk, flyLeap), `src/game/botSpecials.js` (bodySpecialOk), `src/game/lava.js`
(the lookout claim; not pushOk). Stage-owned: `layout.js`, `coverdress.js`,
`assets/lightmaps/caldera*`. Tests: `caldera-art.js` (one tag added to a grant set and a list), `caldera-pocket.js`, `bubble-push.js` (new).

# Highmark Foundry, fix round A5.4 (builder 4): the looks — the four small things, then the stage cards — builder report (Opus, 2026-12-20)

Worktree `/Users/danielosling/Desktop/1/st-b5-caldera-art`, branch `b5-caldera-art` (pushed to `fork`). Started from 1ae0276b (builder 3's
last commit), worktree clean. Only section A5.4 was done. **Code head 5c0d0cd1; cards 388f161d (assets only).** Every Electron run on this
machine under the SLOTS=3 lock, at the committed head unless said (load 3-37, mostly 4-8). Scratch:
`/private/tmp/claude-501/s/495123352376/scratchpad/caldera-a5-4/` (`qA.sh`/`qA.out` the gate at 806dbaaa, `qB.sh`/`qB.out` the gate at
5c0d0cd1 + the cards; sweeps `fsweep-<set>/` (and `sweep-<set>/` at 806dbaaa), the bridge cameras `fgorge-<time>-<level>/`, probes `t-f-*.log`,
the ink metric `fink/`, the cards `cards/` (PNG) and `cardsw/` (webp), rays `t-ray*.log`). BEFORE in every sweep = review 5's own sweeps at
ecd19468 (`caldera-accept5-looks/sweep-<set>`; the art did not change between ecd19468 and 1ae0276b: only `karpVeto.js` under src/world).

**Verdict I would give myself:** every item built and every gate run and passed at the head; the hornito still has the cube's outline (the
lead's ruling: said so, carried to batch 6, not a gate). The gorge item turned out not to be what review 5 said it was (below): there was no
sky-coloured plane — the light blue was the sky dome through a void — and the cause was a sign slip that had Spillway A's gorge sheet running
inward under the arena; fixed at its cause.

## What was ordered (LEAD-NOTES "A5.4")
The gorge apron plane and sawtooth (caldera-wall.0.2, ladle-road.0.1; LOW and HIGH, day and dusk, and the twin gorge); decal 05's own plate on
the ferry castings, at least twice the plinth plate, within 8.5 cm; the capstan's fluted drum stepped in from the lid's edge, proud of the top
within 8.5 cm; the hornito's courses stepped in at the corners (colliders frozen); then LAST the four cards re-rendered the way 61684f98 did,
measured and looked at, a before / after crop in `out/fix-a5/`. No collider, level face or paint flag change.

## 1. The Spillway A gorge: the "sky-blue apron plane" — a void; and the sawtooth — FIXED (806dbaaa, `backdrop.js`)
**Trail (before).** Review 5's ray from caldera-wall.0.2 (`ray-cw.js`) met StageBackdropPlain at (4.62, 0.08, −37.8), but it built its camera
with a 70° VERTICAL field of view; the sweep's 70° is horizontal (`cameraRig.js`: settings.fov is the horizontal fov at 16:9), so its pixels
pointed elsewhere. With the right camera (`ray-tri.js`, vfov 42.86, `t-ray2.log`) the light-blue pixels (800, 560) and (1100, 640) meet no mesh
at all. Shot from the same camera with StageBackdropPlain hidden, and with it drawn all red (`dbg-pre.js`, `out/fix-a5/a5-4-void-trail.jpg`):
the blue stays (and grows when the plain is hidden) — it is the sky dome below the horizon, seen through a void between the gorge sheet's edge
and the rim's foot. Cause: §2's gorge sheet used `nx = (dz / len)·−s, nz = (−dx / len)·−s`, which is the same vector (−0.447, 0.894) for both
gorges: outward for Spillway B's (s = −1) but INWARD for A's, so A's sheet ran from the gorge's mouth down under the arena (to y −52 under the
north half), lay over the lava at A's mouth at LOW (spillway-bridge.0.0 / 0.1, terrace.0.0, cairn.2.2: dark sheet where B's twin shows lava),
and left A's gorge open to the sky.
**Fix.** `nx = dz / len, nz = −dx / len`: each sheet runs outward; A's is now the exact point mirror of B's (the stage's mirror).
**The sawtooth.** The same ray met the notch-edge sector's slivers with vertex normals (0.19, 0.98, −0.01) beside (−0.22, −0.97, 0) on one
face (and the gorge sheet (0.14, −0.98, 0.15) beside (−0.12, 0.97, −0.22)): the gorge sheet and the outer apron were indexed with both windings
over shared vertices, so `computeVertexNormals` summed every face with its reverse and left near-zero remainders pointing anywhere — the dark
smear and the fine teeth along the slivers' top. `twoSided()`: one winding with smooth normals plus a reversed copy with them negated. The
ridge itself (the notch-edge sector's broad peaks, 70 m down the gorge) stays: it now reads as a smooth dark rock ridge, no teeth
(`a5-4-sawtooth.jpg`, caldera-wall.0.2 day-low crop, review 5 over after).
**After (5c0d0cd1, committed cameras):** `a5-4-gorge-void.jpg` — caldera-wall.0.2 and ladle-road.0.1 in all four sets: no light blue / violet
in any of the 8; where it was, A's lava sheet runs out through the gorge as B's does. `a5-4-gorge-mouth.jpg` — yard.0.0 (the same void),
terrace.0.0, spillway-bridge.0.0 / 0.1: the lava at A's mouth now shows as at B's. `a5-4-gorge-bridge.jpg` — review 4's bridge / gorge
cameras (g3-arm-down, g3-bravo-arm, g2-gorgeA, g2-gorgeB; all eight cameras shot at LOW / HIGH, day / dusk in `fgorge-*`): unchanged, no spike,
the twin B unchanged. The orange there is the sheet's own colours (gold core, orange crust, basalt sides), not a new material: B has shown it
all along.

## 2. Decal 05 on the castings — DONE (806dbaaa, 5c0d0cd1, `arch.js`)
No mural slot is free (ids 4…11 all used), so the castings' HIGH MARK is its own enamel plate over the mural's place on the east line's +x face
(the mural: u 0.05–0.85, v 0.72–0.94): **1.5 × 0.46 m** (the plinth plate 0.72 × 0.22: 2.1 × each side), its foot 0.7 m up, 1.5–3.5 cm off the
face (outside probe-cover2's 8 mm coplanar band), HIGH MARK in charcoal letters 16 cm tall (the plinth's 9 cm) between two yellow warning
triangles, DO NOT STAND BELOW THIS LINE under it, a pressed iron rim on top, four screws, and its edges turned back to 9 mm off the face —
5c0d0cd1: at 806dbaaa the mural under it still showed as a white sliver past the plate's near-end edge from ferry-castings.1.2 (looked at in a
zoom of the sweep's own shot; gone at 5c0d0cd1). `a5-4-objects.jpg` row 3 (day-low, dusk-high). ferry-castings: 10 % covered (probe-cover2).

## 3. The capstan's drum — DONE (806dbaaa, `props.js`)
The A3 dome and the two bars laid across it gave way to the drum: a cast barrel r 0.40 m (0.24 m in from the lid's near edge), 6.2 cm tall,
fluted by 18 lighter whelps, a pawl rim at its foot, a drumhead r 0.46 with a rolled edge and four dark bar holes; the top at 8.2 cm over the
box's top (≤ 8.5). From capstan.0.0 and 0.2 the drum stands up from the lid as a fluted ring in all four sets (`a5-4-objects.jpg` rows 1-2).
The stowed bars on the back face stay. probe-props2 0 everywhere (the top is a roof); capstan 14 % covered.

## 4. The hornito — DONE AS ORDERED; STILL A CUBE'S OUTLINE (806dbaaa, `coverdress.js`)
Each of the three spatter courses stands its full depth (7.5 / 5.5 / 3.5 cm) only along the face's middle, steps in to 55 % within 0.36 m of an
arris and to 25 % within 0.16 m, and stops 6 cm short of it; the clots that sat centred on the four arrises (squaring them off) are now a slim
bead set 2.5 cm in on the diagonal, flattened along it, and the crown's corner clots the same. slump-hornito.0.0 / 1.1 (`a5-4-objects.jpg`
rows 4-5): the corners read a little softer and the courses no longer knob the arris, but **the outline is still the 1.4 m cube's** — within
8.5 cm of a 1.4 m box it cannot be otherwise. Per the lead's ruling: said so; carried to batch 6, not a gate. Its cover share fell 20 % → 15 %.

## 5. The stage cards — RE-RENDERED LAST, at 5c0d0cd1 (388f161d)
`STAGES=caldera OUT=$SP/cards tools/botlab/run.sh tools/botlab/stageart.cjs` (3840 × 2160, CONSOLE 0), then as `new-stages/BRIEF.md` says:
`cwebp -q 86 -resize 1920 1080` → `assets/stages/caldera-{day,dusk}.webp`, `-resize 480 270` → `-sm.webp`. Measured (PIL luma 'L' mean, top
third = rows 0-359; same method for every number here):
| | mean | top third | | Halyard (same method) |
|---|---|---|---|---|
| day, committed (61684f98) | 117.7 | 160.0 | | 118.4 / 174.4 |
| **day, new** | **118.3** | **160.0** | (-sm 118.5 / 160.1) | within 0.1 % / 8 % |
| dusk, committed | 93.2 | 120.1 | | 91.0 / 133.9 |
| **dusk, new** | **93.6** | 120.2 | (-sm 93.7) | within 3 % |
(review 5 measured the committed day card 116.9 / 159.1, dusk 88.5, with its own method; the differences are the method's.) Looked at
(`a5-4-cards.jpg`: both cards committed | new, and the right third 1280-1920 × 300-660 of each): **no wedge** in either card — the rim wall
shows its strata and bollard stones there; the HIGHMARK FOUNDRY roundel shows on the Casting Hall at the right third's left edge. One new
thing at the very bottom-right corner of the day card (about 20 × 80 px; orange at dusk): a ray from the art camera (`t-ray3.log`) meets the
outer apron's gold lava trough in Spillway B's notch at (−28.7, −16.4, 33.9), lit now that its normals are real (it was dark navy with the
cancelled normals). It is the trough's own colour (`getColor` inTrough: K.gold). Webp sizes 310 / 288 KB and 37 / 35 KB (61684f98: 259 / 241
and 29 / 27 KB: the wall's strata where the flat wedge was cost bytes).

## Gates (at 5c0d0cd1 unless said; `qB.out`)
- **check-maps** (`node build/check-maps.mjs caldera caldera.zones caldera.tower caldera.bazookarp caldera.boss`): **1805 / 1805 / 1805 / 1867 /
  1674, all ok** (at 806dbaaa and 5c0d0cd1). No collider, level face or paint flag changed (backdrop.js, arch.js / props.js / coverdress.js
  dressing only).
- **stage-audit** in five modes: 3/3, 3/3, 4/4, 3/3, 1/1, each **"lightmap applied (baked for this build, not stale)"** (rows 1625 turf, 1625
  zones, 1625 tower, 1617 bazookarp, 1577 boss). No re-bake.
- **probe-props2** 3/3 in turf / zones / tower / bazookarp / boss, totals `{"ghost":0,"onTop":0,"rider":0,"lava":0,"body":0}` in all five.
- **probe-cover2 29/29**: floorFight **0.0**, wallFight **0.0**, floorCov 7.8, wallCov 107.1 m² (review 5: 107.8); every tag at most a third
  covered (largest slag pot 31 %, surge office 27 %, firebrick store 25 %, gallery lamp 19 %, hornito 15 %, capstan 14 %, ferry castings 10 %).
- **caldera-art 11/11** in turf, zones, tower, bazookarp, boss.
- **Sweeps**, all four sets × 509 views from the committed `review-tools/views-<set>.json`, BEFORE = review 5's sweeps: **CONSOLE 0 in each**;
  CHANGED (clusters over 1 %) day-low 52, day-high 50, dusk-low 49, dusk-high 47. The changed views looked at: the largest real changes are
  caldera-wall.0 19.6 %, spillway-bridge.0 19.1 %, terrace.0 13.9 %, ladle-road.0 13.2 %, yard.0 9.9 % (all the A gorge / mouth: §1), and
  ferry-castings.1 2.8 %, capstan.0 1.0-2.8 %, slump-hornito 1.3-1.6 % at LOW. The rest (north-head.1 20 %, casting-floor.0 20 %, slump-shelf.0
  18 %, race-kerb, island, coping, horn-step, lava:organL, mould-stack, tide-board, cairn.2, spatter-cone-facet.2, the bollards …) I opened
  sheet by sheet: lava-phase (the cell pattern moved) or the capstan / castings / gorge mouth in their background; review 5 counted 86 / 91 /
  65 / 72 the same way. The hornito's 29 % at HIGH is the lava pattern under it.
- **Ink metric** (`review-tools/ink-shoot.sh` + `inkmetric.py`, 24 frames): worst **3.95 %** (K5b, aqua-cherry, HIGH, dusk; all of it red
  lava, `of_which_redlava` 0.0395) against the 7.4 % gate; 2.1 % at 806dbaaa, review 5's 3.0 % (the same frame: lava phase).
- No audio files. Pictures: `out/fix-a5/a5-4-*.jpg`, seven JPEGs, each under 300 KB, each looked at before writing this.

## Online / bots
Nothing that crosses the wire or that bots read changed: backdrop meshes and dressing only (no nav, no collider, no lava, no paint grid).

## Found, not mine
- Review 5's ray (`caldera-accept5-looks/ray-cw.js`) builds `PerspectiveCamera(70, …)` — a vertical 70° — while the sweep's 70° is
  horizontal; its pixel → world attributions in that file are off (it named the gorge sheet for what was a void). `review-tools/` copies
  of reviewer rays, if any are reused, need the vertical fov `2·atan(tan(35°) / (16/9)) = 42.86°`.

## Not done / uncertain
1. **The hornito keeps the cube's outline** (above): carried to batch 6 by the lead's ruling.
2. The stale decal cameras d04, d05, d06, d10, d11 (optional): not re-aimed (no camera file for them is in `review-tools/`; they are named only in the review JSONs).
3. The gold trough now lit in the day card's bottom-right corner (above) is new to the card; I left it (it is the trough's design colour and the
   whole apron is now shaded as built). If the lead wants it dark again, it is `getColor`'s inTrough colour in `backdrop.js`.
4. Timed tests: none in this section (the sweeps and shots are screenshots; the probes are stepped).

## Commits
- 806dbaaa the gorge (A's sheet outward; `twoSided` normals), decal 05's plate, the capstan's drum, the hornito's courses.
- 5c0d0cd1 the plate's edges turned back to the face.
- 388f161d the four cards (assets only).
- (scratch) this report and `out/fix-a5/a5-4-*.jpg`.
Shared engine files: none touched. Stage-owned: `backdrop.js`, `arch.js`, `props.js`, `coverdress.js`, `assets/stages/caldera-*.webp`.

---

# Highmark Foundry, fix round A5.3 (builder 3): Specials by the lava, the second half — builder report (Opus, 2026-12-20; three sessions)

Worktree `/Users/danielosling/Desktop/1/st-b5-caldera-art`, branch `b5-caldera-art` (pushed to `fork`). Started from 24611eb1 (code
c318c607), worktree clean. **Code head: 12e85dbb (the second session, below); b2d2df33 after the first. Test head: 6ae04a5c (the third session: `net-lava.cjs` only).** Only section A5.3 was done (A5.4 is the next builder's). Every run on this machine
under the SLOTS=3 lock, from copies: `pre/` = 24611eb1 with only the new tests dropped in (the "before"), `eng5/` = 596c9d3d,
`eng6/` = 6e6a6e1a and then b2d2df33 (see "Which head each gate ran at"), `cur*/` working-tree snapshots while iterating. Scratch:
`/private/tmp/claude-501/s/495123352376/scratchpad/caldera-a5-3/` (queue `jobs.txt`/`worker.sh`, `hgate-w*.out`; logs `t-*.log`
page tests, `n-*.log` net tests, `m-*.log` matches). Load 4-680 (the user's programs); lava-bots, lava.js, lava-audit are stepped.

**Verdict I would give myself:** the section is built and its own gates pass at the head: the return marker moves to where the
return will land on every screen (owner and other screen within 0.0 m in four 2-client runs), the kid lands dry in every case, the
23-special repro is 0 lava deaths in 2760 bot-trials with every Ink Jet / Zipline landing dry and ≤ 1.65 m from the launch, the
`zips` part is 0 lava deaths in 3 × 20 at 30 Hz and 1 × 20 at hz=60 (before: 3 and 4), no bot sets off a body special from a floor
the rise covers. **The round's engine gate is NOT met:** lava-bots `only=ledges,stones,edges,shelf,swim,faces,mitts` was 18/18 in
only 2 of 5 runs at 30 Hz: three runs each had ONE escape death, all three the same wedge — a roller hopping 0.67-0.88 m for 8-15 s
against the 1.2 m face at (±25.42, 0.2, ±2.17) — which is not of this section's class (it is the lava escape's steering, A4 §1 /
faces); trail below under "found, not mine". Everything else in the gate passes.

**Second session (below; it supersedes the first's open item): the wedge traced and fixed in 12e85dbb.** The roller took the
race-kerb's 1.3 m face beside its step for the step and hopped across it from enemy ink; and rollers in general backed off a step
facing away from it, so the strip they hopped from stayed enemy ink (the `faces` scenario only had enemy ink in its trial 0: fixed
too). At 12e85dbb: lava-bots `only=ledges,stones,edges,shelf,swim,faces,mitts` **18/18 five times in a row at 30 Hz and twice at
hz=60, 0 lava deaths of any kind in 5880 bot-trials**; every other gate of the section and of the round passes at that head, but
**net-lava's first ten were not clean: the cell check held 0/0 in eight, failed in one (2 lava cells, 8 other cells) and one run
broke on a harness error before the check** (three at once, load 556-997). Written up below for the lead, as A4 §5 orders. A
second ten one at a time at load 5-26: 13/13 ×10, every cell check 0/0, every wall-clock line passed.

**Third session (below; it supersedes the second's open item): net-lava's run 8 traced — a harness race, not the lava.** The test
read the two grids 1.5 s into the results screen, but ink keeps landing after time-up (on a loaded host through judge and the
results screen) and the guest plays each splat record its playback delay later: run 8 read the host 2 + 2 cells ahead. The read now
waits until nothing is in flight (and holds the host's 12 s return to the lobby while it reads); the check itself is unchanged
(0 and 0). At the head 6ae04a5c: **net-lava 13/13 ten times in a row, every cell check 0/0** (and ten more at 7b26ed4c). With
injected latency (netlag=150, jitter 50) at load 750-960 the grids still ended apart in 4 of 14 runs, once in 7 lava cells: written
up for the lead below ("found, not mine" / "not done").

## Third session (builder 3 continued again, 2026-12-20 midday): net-lava's run 8 traced, the read fixed, the ten again
Started from ca25106a (code 12e85dbb), worktree clean. The second session left one item: net-lava's first ten at 12e85dbb were not
clean (run 8: 2 lava + 8 other cells differed; run 9: a harness error before the check), written up for the lead under A4 §5. I traced
run 8 instead of leaving it as a reading. The engine code is unchanged since 12e85dbb (`git diff --stat 12e85dbb HEAD`: only
`tools/botlab/tests/net-lava.cjs` and this report), so every other gate of the second session holds at this head as it stood there.
Scratch: `/private/tmp/claude-501/s/495123352376/scratchpad/caldera-a5-3c/` (`e0/` = `git archive ca25106a` with scratch copies
of net-lava that print more, `eh/` = 7b26ed4c, `eh2/` = 6ae04a5c; logs `n-*.log`). Load 3-960 (the user's programs and mine).

### The trail (before: what the read at "results + 1.5 s" was reading)
The test compared the two screens' grids 1.5 s after both showed the results screen, on the lead's premise "at the results screen,
nothing in flight". A scratch copy (`e0/tools/botlab/tests/net-lava-info.cjs`) logged, at the read, every splat record still unsent
or queued on each screen; every splat recorded once play had ended, with its state and caller; every round fired after play; then
read both grids again 5 s later.
- **Ink keeps landing after time-up.** In every run splats were recorded in `finish` (5 to 119 a run): rounds in the air, a Shaker's
  drops (`kits/shaker.js drip`), a bot spinner's stored volley still streaming (`WeaponRunner._spinner` → `fireStream`, Fizz,
  `n-fps2`). On a loaded machine the host painted on through `judge` and the results screen: `n-lag2` (netlag=150, jitter 50, load
  17-700) recorded **119 splats in finish, 87 in judge and 69 at the results screen**, all `Projectiles._impact`.
- **The guest plays each record its playback delay later.** At the read in `n-lag2` the guest still had a splat record queued; the
  grids differed by **8 other cells** (inked 68173 / 68171: the host ahead), and 5 s later still by 6 (the host still painting).
  In `n-info0` (no lag, load 3) the guest had one splat queued at the read and both grids changed by 41 cells in the next 5 s.
- **Run 8 at 12e85dbb is this class:** the host had 2 more inked lava cells and 2 more inked other cells than the guest (inked 4548 /
  4546 and 53292 / 53290), the two lava cells side by side at (−11.25, −0.46, 3.59 / 3.84), not at a waterline — the rim of one
  splat the guest had not played yet. Not the lava's: the lava cells and the other cells moved together.
- **Run 9** broke because the guest lost the room under load ("Lost connection to the room" at 210 s) and the host went back to its
  lobby; the test's own place-finder then read `__G.local.pos` (null). And a later run (`n-lagJ2-2`, load 874) showed the read can
  come after the host's 12 s wall-clock return to the lobby, painting still going 8 s into the results screen.

### What was done (test only; tagged `[b5-caldera]`)
- **7b26ed4c** `net-lava.cjs`: the read waits until nothing is in flight — no splat record unsent or queued on either screen, and
  neither grid changed over 1 s (polled every 0.5 s; then read as it stands, so a screen that never settles still fails). The cell
  check is unchanged: 0 lava cells and 0 other cells differing. The differing cells' places are found without `__G.local`, and a
  failure there prints instead of throwing (run 9).
- **6ae04a5c** `net-lava.cjs`: the test holds the host's 12 s return to the lobby while it reads (`clearTimeout(__G.game._netEndT)`)
  and sends the room back itself after the reads, as that timer does (`netm.sendEnd(); game.netMatchEnd()`); the settle may wait
  up to 15 s. The line prints `settle: { waited, queued }`.
- Nothing in the engine; `paint.js`, `netmatch.js`, `main.js` untouched.

### The gates (net-lava, `WIPSTAGES=1 CLIENTS=2`, local relay)
| run | result |
|---|---|
| ten in a row at 7b26ed4c (`n-nl-1..10`, two at a time, load 26-115) | **13/13 ×10, 0 of 74098 lava cells and 0 of 346797 other cells differ in every run, every wall-clock line passed, console none on all three clients.** Runs 2, 4, 10 had splat records queued after the old read moment (settle waited 3.5 / 1 / 4.5 s) |
| **ten in a row at 6ae04a5c, the head** (`n-nl2-1..10`, two at a time, load 41-427) | **13/13 ×10, 0 of 74098 lava cells and 0 of 346797 other cells differ in every run, every wall-clock line passed, no harness error, console none on all three clients**; settle 1 s and nothing queued in every run |
| the read under stress, the new read (`n-lagS1`, `n-v2lag1`, `n-nS1`, `n-v2plain`, `n-fpsH1`) | cells 0/0 in all five; settle nothing queued |

### Found, not mine (this session)
- **Ink lands after time-up**, through `finish` always, and on a loaded host through `judge` and the results screen (above: rounds in
  flight, a spinner's stored volley, a Shaker's drops). The turf count is taken at `judge`, so turf can change after it on the host's
  screen and later on the guest's. Weapons / match rules: not this section's.
- **Under artificial latency the two grids can end apart with nothing in flight** (netlag=150, jitter 50, at load 750-960): of 14
  such runs read the new way (a fifteenth, `n-lagJ2-2`, was read from a screen already in its lobby: that is what 6ae04a5c fixes), 4 failed the cell check with every screen settled — `n-lagH2` 4 other cells, `n-lagI3` 2 other cells
  at (2.88 / 2.63, 1.2, −15.11) host team 1 / guest team 2, `n-v2lag2` 1 other cell, and **`n-lagI1` 7 lava cells** at (−8.73,
  −0.48, −7.53), (−17.61, −0.48, −20.75), (14.03, −0.02, −0.4), (8.94, 0.31, −6.33 / −8.34 / −8.6), (8.37, 0.56, 10.44), none at a
  waterline. In each the inked counts were equal on both screens (e.g. 3087 / 3087), so the cells carry different teams, not ink
  on one screen and none on the other. For the other cells that is two painters' splats applied in a different order on the two
  screens (each screen applies its own at once and the other's a playback delay later; the last applied wins: paint and netcode,
  not this section's, and not the lava's). For the seven lava cells I could not establish whether it is the same order race or a
  splat the lava clipped on one screen only: a scratch copy that logs every splat with its clip on both screens
  (`eh/tools/botlab/tests/net-lava-info3.cjs`) ran six more lagged runs and none had differing lava cells. Plain localhost runs (the
  gate's conditions): 0/0 in all 20 gate runs above and in all 9 scratch runs of this session (6 plain, 3 at FPS=12).

### Commits (this session)
7b26ed4c and 6ae04a5c (`tools/botlab/tests/net-lava.cjs`, tagged), this report's commit.

### Not done / uncertain (this session)
- The seven lava cells of `n-lagI1` (netlag=150 + load 960) are not traced to their cause (above). Under the gate's own conditions the
  check holds; with injected latency the cells ended apart in 4 of 14 runs (lava cells in 1 of them). Whether the absolute bound
  should hold under injected latency is the lead's call (A4 §5).
- The wall-clock lines (the level sample, the late joiner at HIGH, the guest's lava splat time) still fail under load; the Mac mini
  repeats them for the lead.

## Second session (builder 3 continued, 2026-12-20 morning): the roller wedge, then the round's engine gate at 12e85dbb
Started from 9200e02c (code b2d2df33), worktree clean. The first session's one open item was the engine gate's five-in-a-row, broken
three times by one roller wedge it had logged as "found, not mine". It is the gate this section owns as the last engine builder, so I
traced it. Scratch: `/private/tmp/claude-501/s/495123352376/scratchpad/caldera-a5-3b/` (`w0/` = 9200e02c with probe options in a
scratch copy of lava-bots.js, `w1/`, `w2/` the fixes one by one, `eng/` = `git archive 12e85dbb` for every gate; queue `jobs.txt`,
`worker.sh`, `gate-w*.out`; logs `t-*.log`, `n-*.log`, `m-*.log`). Load 7-997 (the user's programs and the net tests).

### The trail (before)
- **The place.** `geo-pocket.js` (scratch): the pocket at (±25.42, 0.2, ±2.17) is a 0.5 × 0.75 m floor at 0.2 m, open to the north
  (the shelf), walled on three sides: the coping 1399 to the south and east (top 1.4: the 1.2 m step the escape route climbs, node
  (±25.5, 1.4, ±1.5)) and the race-kerb 1694 to the west (top 1.5: a 1.3 m face).
- **The three deaths' trails** (`caldera-a5-3/t-h-lb30-1, -3, -5.log`, at 6e6a6e1a): the stage's move every frame of the last 1.6 s
  was (−0.95, −0.33) (twin: mirrored) — not toward the node (south, (0.05, −1.0)) but straight into the kerb: `_stepUp`'s hop spot
  (`b._escHop`, the "pushed straight into the face" rule of fix round 4) takes the face the body touches, and the old test
  (`n · line < −0.2`, i.e. any face up to 78° off the route's line, with a top within 0.45 m of the step's) let the kerb through at
  74-78°. So the bot hopped across the kerb, 0.68-0.7 m from enemy ink (peak y 0.88-0.9), every 0.6 s for 8-15 s, never at its step.
- **Why it was in enemy ink at the face.** Before the hops, each had run the ink-the-feet phase (Nori 25.77-27.27: rolled back to
  z 2.93-3.05 and returned): the A4 rule rolls a roller 0.6 s straight back from the step FACING AWAY from it, and the drum paints
  0.13-1.37 m ahead of the body, so the take-off strip at the face's foot stayed enemy ink. And the budget was spent: the A4 per-step
  count never came back (the next hops had no ink phase at all).
- **Why the first session could not reproduce it at the spot.** The `faces` scenario lays its enemy ink BEFORE `runTrial` sets the
  clock; the clock's jump back from the last trial's HIGH burned it off every floor under HIGH, so only trial 0 stood its bots in
  enemy ink. Measured: the roller's floor team at its first grounded frame, 20 trials: `[2, 0, 0, …, 0]` with the old order,
  `[0, 2, 2, 2, 2, 2, 0, 0, 2, 2, 2, 2, 0, 0, 2, 2, 2, 2, 2, 0]` with the ink laid after the clock (`t-s-old-p`, `t-u-old-1`). Two of
  the three deaths were faces trial 0 (whose roller seat is the pocket: deterministic); the third (Coral, ledges) had enemy ink from play.
- **Repro of the wedge itself** (old code, roller pinned at (25.42, 0.22, 2.17), its jump held 1.2 s, the budget stale:
  `t-pinstale2-a.log`): Pip escaped onto the kerb, walked back down into the pocket in fight mode in the warning, then hopped kerb-ward
  (move (−0.92, −0.39)) from enemy ink, peak 0.89 m, every 0.6 s from 29.3 to 39.9, and died at (25.33, 0.2, 2.45) — the full-run trail.
- **The class beyond the pocket** (old code, `faces` with the ink laid in every trial: `t-u-old-1/2`): a second roller escape death at
  (12.5, 0, −8.5) (Loop, t 38.8): the same roll-back-facing-away, run in, 0.7 m hop from enemy ink loop. Rollers' hops from enemy ink
  before getting up: 24 in 29 escapes.

### What was done (12e85dbb, `lava.js` `_stepUp` and `tools/botlab/tests/lava-bots.js`; tagged `[b5-caldera]`)
- **The hop spot is the step the route climbs**: a touched face only counts as the step when the route's line meets it within 60°
  (`n · line < −0.5`, was −0.2). The fix round 4 case it was written for (the island's face at ~40°, lava-bots edges) is inside
  that; edges had 0 lava deaths in all seven gate runs below.
- **A roller / brush backs off its step facing it** (yaw toward the step, the move away from it, 0.6 s, as before): the drum paints the
  strip it backs over, so the floor it hops from is its own ink.
- **The ink budget is per visit**: reset when more than 3 s passed without a frame at a step, or the clock went back (a budget spent at
  this step in an earlier rise or trial left none). The A4 per-step rule inside one visit is unchanged (no endless re-inking).
- **The test** (`lava-bots.js`): `runTrial(…, pre)` runs `pre` once the clock is set; `faces` lays its enemy ink there, so every trial
  has it (stricter than before, not looser: the scenario now does what its header always said).
- After (scratch copies, the strict `faces` 20 trials × 6 kits): at 12e85dbb's lava.js 0 lava deaths in 2 × 20 trials (`t-v-new-1/2`;
  a third run's log was cut by its own 1 MB trace and is not counted), rollers' hops from enemy ink 11 in 32 escapes (before 24 in 29),
  kerb-ward hops in the pocket 1 (before 6); the old code in the same strict scenario 1 death in 2 × 20 (`t-u-old-1/2`).

### The gates at 12e85dbb (all from `eng/` = `git archive 12e85dbb`)
| gate | result |
|---|---|
| lava-bots `only=ledges,stones,edges,shelf,swim,faces,mitts`, 20 trials, 30 Hz ×5 in a row (`t-lb30-1..5`) | **18/18 ×5**: every scenario 0 lava deaths, 0 escape, 0 fight deaths (840 bot-trials a run, 4200 in all); faces now with enemy ink in every trial; swim 7.00 m/s; mitts leaps taken 135 / 120 / 169 / 142 / 136; console none |
| … hz=60 ×2 (`t-lb60-1/2`) | **18/18 ×2**, 0 lava deaths of any kind (1680 bot-trials); swim 7.00; mitts leaps 158 / 140 |
| `specials` (the 23-special repro), 4 groups × 20 trials at 30 Hz (`t-sp-*`) | **0 lava deaths in 2760 bot-trials**, every special set off 120 of 120; Ink Jet / Zipline 120 + 120 returns all on dry floor, max 1.62 / 1.65 m from the launch, 80 + 80 markers moved, none off its landing |
| `zips` 3 × 20 at 30 Hz, 1 × 20 at hz=60 (`t-zips1/2/3/60`) | **0 lava deaths ×4**; zips taken 63 / 53 / 36 / 65, refused at the tether 19 / 25 / 25 / 28, let-gos held 3 / 3 / 2 / 8 |
| `spown` (`t-spown`) | **0 set off from floor the rise covers**, 70 on dry floor, 19 in the air, 37 refusal frames, 0 lava deaths |
| the kid (`lava-spret.js`) ×2 at 30 Hz, ×1 at hz=60 (`t-kid1/2/60`) | **10/10 ×3** (shelf at the warning: the marker moved at the set-off, landed there dry; island at LOW: the marker stayed) |
| 2-client (`net-spret.cjs`, local relay, `n-spret1`, load 716) | **6/6**: both markers moved at 26.65 on both screens to (∓24.5, 1.5, ∓2.5); both kids landed there dry, the other screen agreeing |
| lava.js ×3 (`t-lava1..3`) | **60/60 ×3** |
| lava-audit (`t-la-*`) | rules 14-46 **9/9**; 44 LOW **23/23**; 44 HIGH **25/25**; 47 a,c,d,e **2/2**; 47 b at LOW+HIGH, r30+r60, f50, r90 **2/2 each** |
| lava-karp / lava-match turf / zones | **10/10 / 7/7 / 7/7** |
| stage-mods / world-build | **36/36 / 5/5** |
| Turf War Halyard / Bluestone (`match.cjs DIAG=1`) | **0 stuck episodes over 5 s, console 0** in both; stuck 0 % / 0 %; turf 43.5 / 36.8 and 42.6 / 21.0; splats 43 / 46 |
| net-lava ×10 (`n-netlava1..10`, three at once, load 556-997) | **NOT clean — for the lead** (next paragraph) |
| net-lava ×10 again, one at a time (`n-nl2-1..10`, load 5-26) | **13/13 ×10**, cells 0/0 every run, every wall-clock line passed |

### net-lava (A4 §5: "if it fails once in the ten, stop and write up the cells' positions: the lead decides the bound")
- Cell check: **0 of 74098 lava cells and 0 of 346797 other cells differ in runs 1-7 and 10. Run 8: 2 lava cells and 8 other cells
  differ** (inked 4548 / 4546 lava and 53292 / 53290 other: the host has two more of each). The two lava cells: **(−11.25, −0.46, 3.59)
  and (−11.25, −0.46, 3.84)**, side by side, on floor 0.14 m over LOW (a floor the rise covers), not at a waterline (`atWaterlines` 0).
  The test does not print where the other 8 are (that run is gone). **Run 9 broke before the check**: a HARNESS ERROR at the
  results-screen step, the host's console "Uncaught TypeError: Cannot read properties of null (reading 'pos')" — the test's own
  `diffWhere` script reads `__G.local.pos` on the host, which was null there (its netlog shows the guest leaving at 226 s, the run far
  over time under load 843); the lines before it passed. Run 10 was 13/13.
- I did not loosen or touch the check. My change cannot paint (it steers a bot escaping on its owner's screen; the netcode and the
  paint records are unchanged), and the first session's ten at b2d2df33 (load 176-868) and the Mac mini's twelve were all 0/0, so I
  read run 8 as a rare race of the netcode under extreme load (a splat landing on a floor as the rise passes it, the burn and the
  record's stage time), but that is a reading, not a proof. Four more runs one at a time once the load fell (4-30), from a scratch copy that also prints
  where differing OTHER cells are (`engn/`, `n-info1..4`): **14/14 ×4, 0/0 cells every time, and every wall-clock line passed**.
  **A second ten in a row, one at a time from `eng/` (the head's own test, 10:59-11:51, load 5-26): 13/13 ×10, 0 of 74098 lava
  cells and 0 of 346797 other cells differ in every run, every wall-clock line passed, console none on all three clients**
  (`n-nl2-1..10`). I did not replace the first ten with it: run 8 stands for the lead to rule on.
- Wall-clock lines (the lead repeats them on the Mac mini): the late joiner at HIGH failed in 7 of the 9 runs that reached it
  (its join landed after the stage's HIGH under load), the ±0.1 m level sample in 6 of 9 (worst 0.27 m), run 3 the guest's lava splat 0.86 s late (34.66 against
  33.8 ± 0.6).

### Found, not mine (this session)
- **Bots walk back down onto floor the rise covers in the warning** (fight or paint mode): Pip in the repro escaped onto the kerb at
  26.6 and walked back down to the shelf at 27.6, in the warning; a roller in `t-v-new-2` trial 7 did the same at (5.84, 0.73, −13.87)
  at 29.0. The escape picks them up again at once (the warning starts an escape on such floor whatever the brain mode) and none died in
  the gate runs, but it costs them seconds by the lava. The walking guards read the lava 0.5 s ahead; the routes give that floor only a
  soft cost in the rise window (A3). Not chased.
- net-lava's harness reads `__G.local.pos` at the results screen without a guard (run 9 above).

### Not done / uncertain (this session)
- **net-lava: the first ten at 12e85dbb were not all 0/0** (run 8: 2 + 8 cells; run 9: no check, a harness error), the second ten were
  (13/13 ×10). Per A4 §5 a failure in the ten is the lead's call; the positions are above. Everything else in A5.3's gate list ran at
  12e85dbb and passed.
- The wall-clock lines of net-lava failed under the load of the first ten and all passed in the second (load 5-26); the Mac mini repeats them.
- The strict `faces` changes what the scenario measures (enemy ink in every trial instead of trial 0 only): earlier rounds' `faces`
  numbers were taken with the weaker version.

### Commits (this session)
12e85dbb (code: `src/game/lava.js` `_stepUp`, three tagged edits; `tools/botlab/tests/lava-bots.js` `runTrial`'s `pre`, `faces`),
this report's commit.

## What was ordered (LEAD-NOTES "A5.3", A4 §3)
- The return marker of a Jetpack or Zipcaster moves to where the return will land, from the warning on, for a floor this rise
  covers, on the player's own screen and on every other screen (a stage hook through stageMods, default "where it was set off";
  a small tagged addition to the special's record in `netmatch.js` only if the place must travel; NET.md).
- Bots: no Jetpack, Zipcaster or Surf (or any other special whose bot code moves or parks the body) set off from a floor the
  coming rise covers once the warning is on; a bot's zip (and a Surf's slide) whose line ends in or crosses lava as it will be is
  refused; a player's own zip untouched. Review 5 play, issue 3 (Sprinkle zipped off the dry Moorings into the lava at hz=60).
- Gates: a `specials` scenario (the shelf, each special of `SPECIAL_ORDER` set off at the warning, 20 trials each at 30 Hz, 0 lava
  deaths, every Jetpack / Zipcaster landing listed: dry, ≤ 12 m); "standing" = grounded on its own feet; a `zips` part (3 × 20 at
  30 Hz, 1 × 20 at hz=60, 0 lava deaths, zips taken / refused printed); the kid's page check (Slump shelf at the warning, island at
  LOW: lands dry, the marker moved — where, where to, when); a 2-client run (markers and landing agree within 0.3 m); the Mac
  mini's 26 death places re-run.
- Then the round's engine gate at the head (the last bullet of A5.3).

## The trail (before)
- **The marker.** At 24611eb1 the landing was already redirected (fe6b4418, A4), but only at the jump's launch: the beacon stayed on
  the take-off spot until then. net-spret at the old head (`n-shots-before.log`): B's Ink Jet set off on Alpha's Slump shelf at
  25.6 in the rise warning; its beacon stood on the shelf (B's screen) and A's ghost beacon at (12.41, 4.16, 53.97) — where A's
  copy of B stood when the start record arrived, the test having just moved B; nothing ever corrected it. Picture:
  `out/fix-a5/a5-3-return-marker.jpg` (left).
- **Zips.** The new `zips` part at 24611eb1 (`t-pre-zips20.log`, `t-pre-zips20h60.log`): 3 lava deaths in 120 bot-trials at 30 Hz
  and 4 at hz=60, every one a Zipline: (1) paint-mode bots (Squiddo, Tako, Bubbles) zipping at 32 m/s off dry floor into the lava
  — review 5's Sprinkle class. Traced: in paint mode the brain's sub throw (`_paintSub` → `it.sub`, and `_bombAim` → `it.sub` in
  `_tail`) presses the sub button, and with the Zipline running the sub button IS the tether (`IMPL.zipcaster.weapon`): a zip fired
  with no `_zipDry` at all (`_zipDry` was only asked by the Zipline's own fight rule). (2) Fight-mode zips `_zipDry` passed: it
  walked the AIM's line (from the head) and the floor under it, but the body flies feet → the zip's end, which for a wall is 1.0 m
  under the hit — Marlo zipped along the dry north head at 1.2 m and its body came down to 0.8 m beside the coping into the lava at
  HIGH; Squiddo's ended on a Pumice stone's lip; Pip's hang on a bollard's face timed out and dropped straight into the lava.
- **Body specials.** `spown` at 24611eb1 (`t-pre-spown.log`, 14 trials): 1 bot (Wasabi, Cheer Orb) set off a body special from
  the drowning shelf at 31.72 in the warning.
- **The 23-special repro** at 24611eb1 (`t-pre-sp4.log`, 4 trials, jetpack / zipcaster / surf): already 0 deaths and every landing
  dry (A4's fe6b4418) — the Mac mini's 26 deaths (ce090442) were before it. The marker never moved (`moved: 0`).

## What was done (code)
- **596c9d3d** (A4 §3 / A5.3):
  - `stageMods.js`: two hooks, `returnSpot(a, at, origin, left)` (a Vector3 or nothing; default: where it was set off) and
    `botSpecial(b, id)` (false = not now). `docs/STAGE-MODS.md` rows.
  - `lava.js`: superJumpLanding's two rules made methods (`_landLost`, `_landNode`, unchanged behaviour); `returnSpot`: from a
    move's warning on (never at a calm LOW / HIGH), when the take-off spot will be under the lava (or on a sunk stone) at touchdown
    + 1.5 s, the node superJumpLanding would pick (the nearest dry at touchdown and 8 s on, ≤ 12 m; none: the pad); kept while it
    stays dry (no flicker); back to the take-off spot if that turns dry again. `botSpecial`: no from a rise's warning to its end
    on a floor the rise covers (foot kind 1), from a fall's warning to its end on a sinking stone (kind 2).
  - `specials.js`: `_homeWatch` (the owner, 4 times a second, any special with `jumpBack`) asks `returnSpot` with the time left +
    the flight home; a move → `_homeSet` (s.home; `ReturnMarker.moveTo`: the beacon, and through its `pos` the minimap, the TAB
    map and the jump tags, jumpMarks.js) and the special's own record `[4, 'rh', x, y, z]` (ghosts: `_homeSet` too). `end` jumps to
    `s.home || s.origin`, and a moved return is flown to unless the kid stands on it (grounded within 0.6 m). The tether: a BOT's
    press (whatever pressed it) fires only if `_zipDry` passes; players untouched. `actor.js jumpAnchor`: `s.home || s.origin`.
  - `bots.js`: the last word on `it.special` asks `botSpecials.js bodySpecialOk` (Ink Jet, Zipline, Surf N' Turf, Kraken, Mega
    Stamp, Crab Rig, Cheer Orb → `stageMods.botSpecial`). `_zipDry` also walks the BODY's own line every 0.5 m as fire() makes it
    (feet → the hit pushed out a body's radius, a wall's 1.0 m lower), judged as a body at that height (`wet`, 4 s ahead), and the
    floor under its end.
  - Online: no `netmatch.js` change — the place travels in the specials' existing record ('sp' kind record `[4, …]`); old clients
    ignore an unknown moment. `docs/NET.md` paragraph.
- **6e6a6e1a**: a landing (super jump or return) judged by the floor under it whatever the spot's height (the specials gate at
  596c9d3d: Riptide's Ink Jet set off 0.23 m up mid-hop over Alpha's shelf; the spot read dry, the shelf under it not; no move; the
  return came down on the shelf 0.6 s before it turned deadly — alive, but the landing check failed; the old rule judged the floor
  only from 0.3 m up).
- **b2d2df33**: a bot lets go of its Zipline hang only where the let-go's flight lands dry (`bots.js _letGoOk`: the throw — 4 m/s
  along the wall's normal, 8 up — followed under gravity to where it comes down, that floor and a 1.5 m ring round it judged; a body
  under the lava on the way). Trail (`t-h-zips1.log` at 6e6a6e1a, trial 1): Juno, a charger, Zipline running, on the Socket Collar
  at HIGH (t 55.4), went up from 1.4 to 2.74 m at 3.6 m/s horizontal (the let-go's 4 / 8, not a hop's 8.4) and came down 1.6 m out
  in the lava at (-12.88, 0.92, -12.76). Held, the hang runs out and drops straight down onto the floor `_zipDry` judged.
- Tests: `tools/botlab/tests/lava-bots.js` `specials`, `zips`, `spown` (and the "a bot lifted by a special before its first
  grounded frame still started on the floor it was put on" rule in the shared tracker); `lava-spret.js` (the kid);
  `net-spret.cjs` (2 clients; NET_ARGS `shots=<dir>` for pictures).

## Gates (at the head unless said; "Which head each gate ran at" below)
| gate | result |
|---|---|
| `specials` (the 23-special repro), 4 groups × 20 trials at 30 Hz | **0 lava deaths in 2760 bot-trials**, every special set off 120 of 120 (`t-h-sp-*.log`, 6e6a6e1a; the Ink Jet / Zipline / Surf / Kraken / Slam / Tempest group again at b2d2df33, `t-f-sp-jetpack.log`: 0 deaths, 120 + 120 landings dry, max 2.23 / 1.64 m) |
| … Ink Jet / Zipline landings | **120 + 120, all on dry floor (foot kind 0), max 1.65 / 1.6 m from the launch**; 80 + 80 returns moved at the set-off (the warning was on and the shelf was under the lava at touchdown) to the coping (±20.5, 1.2, ±20.5); the 40 + 40 not moved were set off on the Horn Step (2.3 m, dry) and landed where they took off; the marker where it landed every time |
| `zips` 3 × 20 at 30 Hz, 1 × 20 at hz=60 (b2d2df33, `t-c7-zips*.log`) | **0, 0, 0 and 0 lava deaths**; zips taken 65 / 27 / 78 / 54, refused at the tether 29 / 10 / 18 / 21, `_zipDry` said no 660 / 620 / 580 / 581 of ~1700 asks, hangs held from a let-go 5 / 5 / 8 / 4. Before (24611eb1): 3 and 4 deaths, 79 / 97 zips taken |
| `spown` (the bots' own body specials, full gauges, on the shelf in the warning), 20 trials | **0 set off from the floor the rise covers**, 72 set off on dry floor, 15 in the air, 4 refusal frames, 0 lava deaths (`t-h-spown.log`); before: 1 |
| the kid (`lava-spret.js`) ×2 at 30 Hz, ×1 at hz=60 (b2d2df33) | **10/10 ×3.** Shelf at the warning (Ink Jet hovering; Zipline, the kid moved 1 s in to the Horn Step): set off 29.93 / 31.63, the marker moved at once from (-19.5, 0.1, 21.4) to (-20.5, 1.2, 20.5), landed there at 38.2 / 39.9 (Ink Jet) and 39.7 / 41.37 (Zipline), dry, alive. Island top at LOW (22.1): the marker stayed, landed where set off. The Casting Floor beside the island at LOW (22.1, the kid moved onto the island): the marker stayed (the floor is not under the lava at touchdown 30.4 / 31.9), landed where set off, not covered then nor 1.5 s on, alive |
| 2-client run (`net-spret.cjs`, local relay) | **6/6 ×2 at the head** (`n-h-spret1`, `n-h-spret2`), 6/6 and 7/7 at 596c9d3d (`n-spret1`, `n-spret-shots`). B's Ink Jet (guest) and A's Zipline (host) set off on the two shelves at ~25.6: each marker moved to (∓24.5, 1.5, ∓2.5) on the owner's screen and on the other within 0.1 s (26.64-26.90), the two screens' markers 0.0 m apart; each kid landed there, the other screen showing it at the same spot (0.0 m) |
| the Mac mini's 26 death places | the `specials` scenario IS its repro (the shelf spots, 29.8 / 31.5, set off 0.1 s in, 20 trials per special): 0 deaths, above |
| lava-bots full set ×5 at 30 Hz | **18/18, 18/18 and 16/18, 16/18, 16/18** (`t-h-lb30-1..5`): **0 fight deaths in all five; 1 escape death in three of them, the same wedge each time** (found, not mine). Swim 7.00 m/s, mitts 0 lava deaths in all |
| … ×2 at hz=60 | **18/18, 18/18**, 0 escape, 0 fight deaths |
| lava.js ×3 | **60/60 ×3** |
| net-lava ×10 (WIPSTAGES=1 CLIENTS=2) | **the cell check: 0 of 74098 lava cells and 0 of 346797 other cells differ in all ten runs.** The wall-clock lines did not hold under this load: runs 7 and 9 13/13; 1-6, 8 and 10 failed the late joiner at HIGH (its join landed after the stage's HIGH, its level and stones then agreed), and runs 2, 3, 5, 8 the ±0.1 m level sample (worst 0.123 m, a 0.6 s clock skew), run 5 the host-leave timing. Load at their starts 176-868 (1-6 ran three at once, 7-10 one at a time) |
| lava-audit | rules 14-46 (14, 21, 22, 25, 38, 42, 45, 46) **9/9**; 44 LOW **23/23** (at 6e6a6e1a and again at the head); 44 HIGH **25/25**; 47 a, c, d, e **2/2**; 47 b at LOW + HIGH, r30 + r60, f50, r90 **2/2 each** |
| lava-karp | **10/10** |
| lava-match turf (180 s) / zones (300 s) | **7/7 / 7/7**: 0 lava splats, 0 warned drownings, 0 sea falls, stuck 0.05 % / 0.27 %, no episode ≥ 10 s, Organ lookout used at HIGH by a long kit |
| stage-mods / world-build | **36/36 / 5/5** |
| Turf War Halyard / Bluestone (match.cjs DIAG=1) | stuck 0.1 % / 0 %, **0 episodes over 5 s, console 0** in both; turf 29.9 / 32.5 and 20.8 / 40.2 %, splats 37 / 36 |
| lava-bots full set ×1 more at the head (b2d2df33, `t-f-lb30-1`) | **18/18**, 0 escape, 0 fight deaths, swim 7.00, mitts 0 |

## Which head each gate ran at
- 596c9d3d: the first two net-spret runs.
- 6e6a6e1a: lava-bots full ×5 (30 Hz) and ×2 (hz=60), the `specials` groups, `zips` ×4 at that head (one death: Juno, fixed by
  b2d2df33), lava-audit 44 HIGH, 47 a c d e, 47 b low/high.
- b2d2df33 (6e6a6e1a + the let-go rule; the queue's copy was updated in place at 05:45): `zips` ×4 (`t-c7-*`), the kid ×3,
  `spown`, lava-audit 47 b r30/r60, f50, r90, rules 14-46, 44 LOW again, lava.js ×3, lava-karp, lava-match ×2, stage-mods,
  world-build, the two Turf Wars, net-lava ×10, net-spret ×2, the specials' first group again, one more full lava-bots set (18/18).
- The b2d2df33 change acts only on a bot hanging on a Zipline's wall; the full lava-bots set has Zipline bots only where a crew bot's
  own loadout carries it.

## Online
The owner decides the return spot (`_homeWatch`), sends `[4, 'rh', x, y, z]` on the specials' existing 'sp' record; every other
screen moves that ghost's marker and its `jumpAnchor`; the jump home is the owner's (its flight record's `to` is the same spot).
No `netmatch.js` edit. A late joiner who arrives mid-special sees the beacon where the start record put it until the next move (the
owner sends a move only when the spot changes). NET.md updated.

## Bots
No body special set off from a floor the rise covers (rise window) or a sinking stone (fall window); the bot escapes on foot and
sets it off once it stands where it may. A bot's zip: refused when the aim's line, the body's own line, its end, the floor under
the end or the let-go's landing lies in the lava as it will be within 4 s, whatever pressed the button; a let-go only where it
lands dry. A bot in a special is steered by the same lava look-ahead as on foot (the stage's botAct runs for it: `escapes` count in
the specials lines: cumulative escape plans 530 by the end of the Ink Jet's 20 trials, 1767 after the Zipline's, 3087 after the Surf's). Effect on zipping by the lava: 27-78 zips a 20-trial run at the head
against 79 / 97 before (the scenario is all by-the-lava places; refused zips are the point).

## Found, not mine
**A roller wedged at the foot of the 1.2 m face at (±25.42, 0.2, ±2.17)** (the lava escape's steering, A4 §1 / faces class). **Traced
and fixed in the second session (12e85dbb, above).**
Three escape deaths, each in a different scenario of a full lava-bots run at 6e6a6e1a: `t-h-lb30-1` faces trial 0 (Nori, roller,
t 40.22), `t-h-lb30-3` faces trial 0 (Suki, roller, t 40.2, its special the Deep Sonar: no body special was refused), `t-h-lb30-5`
ledges trial 2 (Coral, roller, t 39.95, at the twin (-25.42, 0.2, -2.17)). The trail is the same in all three: escape on ('E'),
foot kind 1, next node (±25.5, 1.4, ±1.5) on the face's top, the stage's move (±0.95, ±0.33) — into the face — speed 0, hopping
0.6-0.88 m every 0.6 s for 8-15 s until the rise had it (Coral: dry at (-24.61, 1.18, -3.37) at 30.77, walked down into the pocket
in fight mode at 31.27 in the warning, wedged from 33.3). Not reproduced in isolation: 6 short sets (`rf5-*` at 596c9d3d, `rf6-*` at
6e6a6e1a, 3 trials each scenario) and 24 trials started at the spot itself (`at1`, `at2`, roller, in enemy ink) were all clean;
the full sets at 596c9d3d (×3 at 30 Hz, ×1 at hz=60) were clean. Not chased further (the lead's rule for another section's class).

## Not done / uncertain
- (First session) the engine gate's five-in-a-row at 30 Hz was not met (3 of 5 runs had the wedge above): met at 12e85dbb in the
  second session (above); net-lava's ten are what is open now (above).
- The let-go rule (b2d2df33) came after the full lava-bots runs; they ran at 6e6a6e1a.
- Juno's let-go is read from the trail (height and speed match the let-go's throw); the trail does not record the hang itself.
- The Surf: no Surf death in any run (the Mac mini's one at 31.82 was a body sliding at its first recorded frame, before the
  special; the test now resets the weapon runner between trials, A4). The "Surf's slide" has nothing to refuse: Surf N' Turf
  holds the body to a walk; its bot is refused the set-off on doomed floor like the others.
- net-lava's wall-clock lines failed in 8 of 10 runs at load 176-868 (the cell check held in all ten); the net tests want the Mac mini.

## Commits
596c9d3d (code), 41f06d78 and 47d0d614 (net-spret pictures), 6e6a6e1a (code), 571c22b5 (scratch: the picture), b2d2df33 (code),
this report's commit. Shared files touched, all tagged `[b5-caldera]`: `src/game/specials.js` (`_homeWatch` / `_homeSet`, `end`,
netGhost case 4 'rh', the tether's bot check, the hang's let-go, `ReturnMarker.moveTo`, `lgHeld`), `src/game/bots.js` (the
`it.special` line, `_zipDry`'s body line, `_letGoOk`), `src/game/botSpecials.js` (`BODY_SPECIALS`, `bodySpecialOk`),
`src/game/actor.js` (`jumpAnchor`), `src/game/stageMods.js` (two hooks), `src/game/lava.js`, `docs/NET.md`, `docs/STAGE-MODS.md`.

# Highmark Foundry, fix round A5.2 (builder 2): Mitts leaps and lunges into the lava — builder report (Opus, 2026-12-20)

Worktree `/Users/danielosling/Desktop/1/st-b5-caldera-art`, branch `b5-caldera-art` (pushed to `fork`). Started from 08a24002 (code
acde1b0c), worktree clean. **Code head: c318c607.** Only section A5.2 was done (A5.3, A5.4 are the next builders'). Every run on this
machine under the SLOTS=3 lock, from `git archive` copies: `pre/` = 08a24002 with only the new lava-bots.js dropped in (the "before"),
`eng4/` = c318c607 (every gate). Scratch: `/private/tmp/claude-501/s/495123352376/scratchpad/caldera-a5-2/` (queues `q*.sh`, `g*.sh`,
logs `t-*.log` page tests, `m-*.log` matches, probes in `probes/`). Load 4-85 (the user's programs); lava-bots is stepped.

**Verdict I would give myself:** the leap deaths are traced and gone. Every Mitts lava death the new `mitts` scenario found at the old
head (8 in 3 runs) was one class: a leap whose line met a face, after which the bot's stick was held along the slide and the kit's air
speed drove it at 13-14 m/s in a new direction into the lava. At c318c607: **0 lava deaths in 5 × 20 mitts trials at 30 Hz and
2 × 20 at hz=60**; the full set `only=ledges,stones,edges,shelf,swim,faces,mitts` **18/18 twice at 30 Hz and once at hz=60**, 0 escape
deaths; Mitts bots still leap as often as before (away from the lava 2.20 a fight-minute against 2.35 before). Turf War on Halyard and
Bluestone clean. **Open:** the Ladle Road's 2 m shift is not reproduced and its cause not established (a second one of its kind, at
the twin of the same pocket, is under "found, not mine / open"); the pocket's stuck is a wedge, not a node.

## What was ordered (LEAD-NOTES "A5.2", A4 §2 word for word)
A bot's kit leap, and any kit move that throws the body (the lunge, the glove smash's step, a dash), refused when its landing, or any
point of its flight below the lava's level at that moment, is in the lava as it WILL be at landing time. A leap's straight line is not
its flight: follow the slide along a face or refuse; a landing at speed on a coping it cannot stop on is a landing in what lies beyond.
Paint-mode leaps count. The Ladle Road shift: find it (a kit move, a shove, or the solver throwing out a stuck body), establish how two
living actors came to overlap (test placement, respawn, Super Jump landing, or play); if play, bound the resolving of an overlap (several
frames, no faster than a walk, never over an edge into a stage hazard), a small tagged edit, Turf War on Halyard and Bluestone; the
1.8 s stuck at that node is a nav fault: find it and every node like it. Gate: a `mitts` scenario (only on request), Mitts bots on both
teams in fight mode, enemies in reach across and beside the lava, the rise and the fall in each trial, the four places + the Ladle Road
+ A4's two hz=60 starts + race7 → gauge house; 0 lava deaths in 3 × 20 at 30 Hz and 1 × 20 at hz=60; leaps taken and refused printed;
the share of leaps still taken away from the lava against Halyard. Then the full set twice at 30 Hz, once at hz=60, 0 escape deaths;
Turf War on Halyard and Bluestone: no bot stuck over 5 s, console 0.

## The scenario (tools/botlab/tests/lava-bots.js `mitts`, c318c607)
Three pairs a trial, each one Mitts bot of each team: one on an anchor, its enemy 5-11 m off on dry floor in sight, across the lava on
odd trials and beside it on even ones; t 24 → 82 (the rise warning, the rise, HIGH, the fall warning, the fall). Brains on, crew
invulnerable to weapons (a leap's landing invulnerability resets that, so some are splatted and respawn: play). Anchors (snapped to dry
nav nodes, printed by the page): the island's coping (7.5, 1.2, 7.5), the Spillway Bridge (-16.5, 2.3, 27.5), the causeway (4.5, 1.2,
17.5), the Socket Collar (12.5, 1.4, 11.5), the Ladle Road node (-27.5, 2.4, 25.5), A4's hz=60 starts (13.5, 2.3, -26.5) and (-13.5,
1.2, -5.5), the dry floor by race7 (-15.5, 1.4, 1.5) (race7 itself is sunk at 24: a first version put the bot on it and it fell in at
once; fixed before any counted run). **An engagement every 5 s:** invulnerable bots close to punching range and stay there, and a Mitts
bot pounces from 5.5-12.5 m, so each pair's second bot is set down again 6-11 m from the first (in sight, dry, across / beside in
turn) when both stand and neither is mid-leap. Without it a 20-trial run had 33 leaps; with it 150-170. Printed: lava deaths (each with
its trail, the Mitts kit state in the trail: CH charging, LEAP, LEAPs = slid), leaps taken (by mode, kind, take-off by the lava or AWAY:
no floor the lava reaches at HIGH within 6 m), fight-minutes away / by the lava, the kit's decision counters (`MITTS.botStats`),
bodies overlapping ≥ 0.5 s, and bodies moved further in a frame than their speed carries them + 0.25 m ("thrown"). `only=mitts` on a
stage with no lava (Halyard) runs the same fight as the yardstick.

## The trail (before: `pre/`, 08a24002)
| run | lava deaths | leaps taken (away / by lava) | fight-min (away / by lava) | thrown |
|---|---|---|---|---|
| mitts 30 Hz #1 (t-pre-mitts2) | 2 | 166 (30 / 136) | 12.2 / 77.5 | - |
| mitts 30 Hz #2 (t-pre-mitts3) | 2 | 151 (37 / 114) | 16.2 / 74.5 | 93 |
| mitts hz=60 (t-pre-mitts60) | 4 | 136 (17 / 119) | 12.4 / 79.3 | 181 |

All 8 deaths are fight deaths (0 escape) and **all 8 are slid leaps** (`deaths.py`): the leap's first frames hit a face (a low wall,
a parapet, the post), `kit.slid` set, the horizontal velocity cut to the face's tangent (e.g. Pip, trial 15: (-9.58, 10.31) →
(-9.58, 0)); then `bots.js` held the stick along the velocity (`kLeap`, fix round 7: "the air guard never steers a kit leap") and the
actor's air control, whose target while leaping is the kit's `moveSpeed` = the launch speed, drove it back up to 13-14 m/s along the
slide: 13 m west off the causeway (Pip, 36.18), south off the terrace (Juno, 29.52, from (0.57, 2.4, -30.87)), east off the causeway
(Kelp 60.18, Pip 50.27, Suki 45.2, Nori 39.3), off the Spillway Bridge's side (Fizz 65.17), off the south causeway (Coral 55.85).
The planned landing passed `landingOk` every time: the plan reads the chest's straight line, and the flight after a slide is another
flight. Review 5's race7 → gauge house death is the same thing (4.5 → 13.2 m/s along the west face). Picture:
**`out/fix-a5/a5-2-leap-deaths.jpg`** (top-down, x right, z up: grey dry nav, orange floor the lava takes, brown stones; green the
take-off, blue the frame the face took the leap, red the flight after it, X the death; looked at).

What the lava read: `landingOk` already read the landing 2 s ahead (`wet(…, 2)`) and the slide-on 0.8-2.4 m along the line; what it
did not read is the flight as flown. A landing that was fine was never the problem in these 8.

## What was done (c318c607)
- **`bots.js` (kLeap)**: the stick is held along a kit leap only while the leap flies as planned (`!kit.slid`); after a face takes it
  the air guard flies it (its `_arcWet` / `_flightWet` with `_landAhead`).
- **`kits/mitts.js` `botFlightOk`** (asked by `botGo` at every plan: the pounce, the escape leap, the travel leap, the wall leap, the
  leap off a wall, the let-go's leap; and at the release, from the bot's own update, `botRelease`, where the stage reads with that bot's
  eyes): the leap flown as the body flies it — gravity with the fall / apex factors, the launch's horizontal speed held until a face
  takes it, `collideBody` every 1/60 s, a clingable face on a wall leap = the cling (as `update()`), any other face: the velocity into
  it taken off and the slide kept. Refused (counted) when **any point of the flight is under the lava as it will be then**
  (`stage.wet(x, z, y, t)`), **it comes down where the lava takes the floor by the landing + 1.5 s** (as `_landAhead`), or on nothing
  in 3 s, or **the run-out** — the landing speed shed at the ground's brake (`runDecel`, as `actor._horizontal`) down to the landing
  walk, + 0.6 m — **crosses such a floor, or leaves the top it landed on for one** (the coping at speed: what lies beyond it, + 0.5 s).
  No stage module: returns at once (every other stage as before). Paint-mode leaps go through the same `botGo`.
- **The other body-throwing kit moves**: Mitts `botLetGo` (the hop off a wall), the dash's landing (`kits/dash.js landing`, every
  0.5 m) and the blade lunge (`lungeSafe`) read the floor at the move's end + 1.5 s (`_landAhead(0.25)`; they read 0.5 s / 1 s). The
  glove smash does not move the body (the landing's damage ring); the Tidal Slam is vertical: nothing to change.
- **`match.js` soft push** (the Ladle Road throw-out, see below): no faster than a walk (`PLAYER.runSpeed × dt`, all of a body's pairs
  together), and never onto a spot `stage.pushOk` refuses (A5.1's hook: no floor under the feet there, or lava on it); a refused share
  is not moved. Online: each owner still moves only its own actors (unchanged); no record. `docs/STAGE-MODS.md` notes the new asker.
- **`bots.js` displacement watchdog**: a duel whose footwork has pressed the body into a face for 1.2 s of the 1.5 s window without
  moving 0.15 m is no footwork; the watchdog wiggles it as any other stuck bot (the Ladle Road pocket, below).
- **`lava-bots.js`**: the `mitts` scenario and the Halyard yardstick (above); the trail column for the Mitts kit state.

## Gates at c318c607 (`eng4/`)
| gate | result |
|---|---|
| mitts 3 × 20 at 30 Hz | **9/9, 9/9, 9/9: 0 lava deaths** (t-g-mitts1..3) |
| mitts 1 × 20 at hz=60 | **9/9: 0 lava deaths** (t-g-mitts60) |
| full set `only=ledges,stones,edges,shelf,swim,faces,mitts` ×2 at 30 Hz | **18/18, 18/18**: 0 escape deaths; fight deaths 0 and 1 (≤ 3 each); mitts 0 lava deaths in both; swim 7.00 m/s (t-g-all1, t-g-all2; WATCHDOG 3000000: 24 min each under load 25-85, the 900 s watchdog killed the first try of each) |
| full set ×1 at hz=60 | **18/18**: 0 escape, 0 fight deaths, mitts 0, swim 7.00 (t-g-all60) |
| Turf War Halyard (bots.js, match.js shared) | stuck 0.1 %, over 5 s 0, console 0, turf 33.7 / 36.5 %, splats 42 (before, `pre/`: stuck 0 %, 26.7 / 45.8 %, 43) |
| Turf War Bluestone ×2 | stuck 0 % / 0 %, over 5 s 0, console 0, turf 28.3 / 32.7 and 22.2 / 39.0 %, splats 42 / 45 (before: 0 %, 19.4 / 36.0 %, 42) |
| extra: Boss Battle, Turf War on Highmark (match.cjs DIAG=1) | boss: splats {"boss":7}, 0 lava, 0 stuck over 5 s, console 0; turf: 29.7 / 39.5 %, 0 lava, 0 stuck, console 0 |

The one fight death in t-g-all2 (faces, a shooter) is not a kit move: under "found, not mine / open".

### Leaps taken and refused
| | runs | leaps taken | away / fight-min away | by the lava / fight-min there | plans checked / refused by the new rule | releases refused |
|---|---|---|---|---|---|---|
| before, 30 Hz | 2 | 317 | 67 / 28.5 = **2.35 a minute** | 250 / 152.0 = 1.65 | (not counted) | |
| after, 30 Hz | 5 (mitts ×3, the two full sets) | 791 | 179 / 81.3 = **2.20 a minute** | 612 / 366.0 = 1.67 | 1006 / 12 (1.2 %: under the lava 7, run-out 3, slide 2) | 37 |
| before, hz=60 | 1 | 136 | 17 / 12.4 = 1.37 | 119 / 79.3 = 1.50 | | |
| after, hz=60 | 2 | 318 | 73 / 35.8 = 2.04 | 245 / 143.4 = 1.71 | 419 / 2 | 22 |
| Halyard, before (`pre/`) | 10 + 20 trials | 40 | 40 / 168.1 = **0.24 a minute** | - | - | |
| Halyard, after | 20 + 20 trials | 41 | 41 / 208.7 = **0.20 a minute** | - | (no stage module: not asked) | |

So: away from the lava a Mitts bot here takes **94 % of the leaps it took before the rule** (2.20 against 2.35 a fight-minute at 30 Hz;
2.04 against 1.37 at hz=60), and by the lava 101 %. Set against Halyard the rate is **9 times Halyard's** (2.20 against 0.24-0.20): the
same fight on Halyard's random dock pairs leaps far less (its pounce needs |dy| < 2.5, a clear chest line and a nav node at the landing,
which Halyard's boats and stacked docks rarely give); that ratio says the rule did not stop the leaping, not that the two stages are
alike. Halyard itself did not change (0.24 → 0.20, 40 → 41 leaps; the code there returns before any new check).

## The Ladle Road (A4 §2's 2 m shift), what is established and what is not
- **Overlaps happen in play, not only by the test's placement.** In every mitts run two crew bodies stood within 0.2 m of each other
  for ≥ 0.5 s, mid-trial (not at the start): 46 such spells in a before run, 44 in an after run, by the lava, where `lava.noPush` turns the
  match's soft push off (fix round 2: within ~1.25 m of open lava). Melee bots (Mitts) walk into each other there. (The edges
  scenario's two half-trials re-place everyone with the ≥ 1.1 m rule since round A4: not the source.)
- **The soft push then threw bodies**: once either leaves the no-push band the pair is parted in one frame by up to 0.646 − d, half each
  (0.31 m in a frame = 18.6 m/s at 60 Hz). Counted as "thrown" (a frame's move > speed/HZ + 0.25 m): **93 (30 Hz) and 181 (hz=60) in a
  run before; 0-10 after** (0, 1, 1, 5, 4, 10 in the six mitts runs at c318c607). I did not trace each of those: most have no other body
  within 0.65 m (so not the soft push), a few moved 0.7-0.87 m in a frame — the unexplained kind of item 1 under "found, not mine / open".
  The soft push's part is fixed as ordered (match.js, above).
- **The Mac mini's 1.08 m + 0.92 m in two frames is NOT explained by the soft push** (its bound before was 0.31 m a frame per body) and I
  did not reproduce it: my `ladle.js` (two bodies 0.03 m apart at (-26.16, 2.42, 27.95), one pushing (-0.85, -0.53), the lava at 30 and
  37) stays put for 2.5 s with `noPush` on; `zest2.js` (a body walked into the pocket from 4 starts × 24 headings at LOW and HIGH) never
  moved more than its speed; `hunt.js` (lava-bots faces + edges, 20 trials, with `collideBody` and every actor update wrapped to log any
  one-frame move > speed + 0.4 m) caught only Super Jumps home. **But the same kind of move happened once in my gate runs, at the twin
  of the same pocket** (under "found, not mine / open"): both are a body pressed into the pocket between the caldera wall's segment
  (976 / its twin 1802) and the gauge post (1684 / 858), both in the rise. So the cause is open; the soft push's part is bounded.
- **The 1.8 s stuck is a wedge, not a node.** The nodes there ((-25.5, 2.4, 28.25), (-24.5, 2.6, 28.5)) are already invalid; the bot
  walks off-nav into the slot between the caldera wall 976's south face (normal (0.53, -0.85)) and the gauge post 1684's north face
  (normal (-0.21, 0.98)), where the floor reads 2.40 but the body does not fit (`physics.bodyFits` false at (-26.18, 2.4, 27.93) and
  (-26.16, 27.95); `ladle4.js`), on its straight leg to (-27.5, 2.4, 24.5) or (-26.5, 23.5) (`ladle3.js`: move (-0.36, -0.93) held at
  5 m/s, position unchanged for 1.4 s). In paint mode the watchdog already wiggles it out after 1.5 s; in a duel (the Mac mini's: fight,
  enemy visible) it was exempt, hence the watchdog change above. `ladle2.js` (a Mitts bot put there, 3 starts × 8 enemy places × 3
  times): stuck ≥ 1.5 s in 3 of 72 before and 6 of 72 after (worst 2.67 / 2.5 s) — that probe starts the watchdog's window stale and
  is mostly paint mode, so it does not show the duel case either way. **"Every node like it"**: my `slots.js` (floor the body cannot
  stand on, open over the feet, walkable into from a side, within 1.25 m of a valid node) finds 826 clusters on the stage — every wall
  foot — too broad to act on; I did not get to a narrower audit. The pocket and its twin are the ones that produced the two shifts.

## Online
No new record. The leap checks are the bot's own (the owner simulates its bots). The soft push is done by each screen for its own
actors only, as before (`ka`/`kb`: a remote body never moves, your own gives way); the cap and `pushOk` apply to that share.

## Found, not mine / open
1. **A body moved 1.08 m in one frame on the coping at the twin of the Ladle Road pocket, then fell into the lava** (t-g-all2, faces
   trial 3, Zest, shooter, fight, t 35.25, (22.99, -0.55, -28.62); a fight death, within the line): at 34.73 grounded at (24.23, 2.6,
   -28.37), move (0.98, 0.21) into the pocket between caldera wall 1802 and gauge post 858, speed 0.27 m/s; at 34.77 at (23.23, 2.6,
   -28.78) (1.08 m west), airborne the next frame, a second 0.66 m step at 34.9, then off the coping. No actor within 1.5 m (so not
   the soft push), no sub device within 1.5 m, no special, no kit move (a shooter). In the rise (34.7-44.7), as the Mac mini's Coral
   (38.85). Not reproduced (`zest.js`: a still body there from 33.5 to 36 does not move; `zest2.js`, `hunt.js` above; `pocket.js`: a
   body walked about both pockets with the stick turning every 4 frames, squid / fire / hops mixed, t 33-38 and 50, 600 tries, 15733
   frames: 0; `hunt2.js`: the mitts scenario's pairs put at both pockets with ten kits rotating, t 30-50, 40 trials at 30 Hz and 40 at
   hz=60, `collideBody` and every actor update wrapped: 0 such moves, 0 lava deaths). The class is the
   lead's "the collision solver throwing out a body that was stuck"; the pocket's geometry (a slot narrower than the body with floor
   under it, both halves) is the common factor. Not fixed.
2. Crew bots in the mitts scenario lose the test's 1e6 invulnerability on a leap's landing (the kit sets `invuln` to `landInvuln`),
   so some are splatted by the other Mitts bot and respawn: harmless for the gate, noted.

## Not done / uncertain
- The Ladle Road shift's cause (open, above) and a narrower "every spot like it" audit for the wedge.
- The 900 s watchdog cannot hold the full seven-scenario set under this load (24 min at 30 Hz, 24 min at hz=60 with three Electrons);
  I ran those three with WATCHDOG 3000000 / 5400000. The Mac mini will run it faster.
- `botFlightOk` costs 0.22 ms a call here (`bench.js`, load ~50); a charging bot asks it once a frame for ≤ 0.6 s.

# Highmark Foundry, fix round A5.1 (builder 1): HULLBREAKER's body pushes kids off the causeway — builder report (Opus, 2026-12-19)

Worktree `/Users/danielosling/Desktop/1/st-b5-caldera-art`, branch `b5-caldera-art` (pushed to `fork`). Started from 0687d72d (code =
ecd19468's). **Code head: 48751cec (first session); acde1b0c after the second session (below).** Only section A5.1 was done; A5.2-A5.4 are the next builders'. Every run on this machine under the
SLOTS=3 lock, each gate set run from a `git archive` copy of the head it names (`eng*/`), the "before" runs from one of 0687d72d (`prev/`).
Scratch: `/private/tmp/claude-501/s/495123352376/scratchpad/caldera-a5-1/` (queues `q*.sh` / `q*.out`, logs `t-*.log`, `m-*.log`).
The load was 4-20 at the start and 100-760 from about 18:30 (the user's own programs); the stepped tests do not feel it (rule 44 needed
a longer watchdog: below).

**Verdict I would give myself:** the lead's rule holds in every run I made at the head: bosslava 10 of 10 with 0 squad lava deaths, the
kid's page check (the player parked at the causeway's east edge, the south end, the shore's coping; the body walking past and into it,
at a walk and at a charge; the charge's ram) 0 deaths, the push still working mid-causeway; the Socket Collar's jump edge traced and
gone; probe-bosscamp 20/20, the matches clean, the other stages unchanged. One gate is not clean: **boss-check caldera was 6/6 in 9 of
10 runs at the head** (runs 6-10 five in a row, but run 4 of the first five failed: 97 s at the causeway's south end, A4 §7's class;
under "not done"). **Second session: that run traced to a wedge in the boss's walk and fixed (bee66270), and a stuck squad bot the
matches turned up fixed (acde1b0c); every gate re-run at acde1b0c and clean** (below).

## Second session (builder 1 continued, 2026-12-19 night): the open boss-check gate
Picked up at 8216d7a3 (code 48751cec), worktree clean. Scratch: `/private/tmp/claude-501/s/495123352376/scratchpad/caldera-a5-1b/`
(queues `q*.sh` / `q*.out`, logs `t-*.log` page tests, `m-*.log` matches; `eng4/` = git archive of bee66270, `eng6/` of acde1b0c,
`eng7/` = acde1b0c with a scratch-only `match.cjs` that also prints each lava death's place and trail (`LAVADEATH`; never committed),
`eng/` = 48751cec). Load 4-60 the whole session (one burst to 260). Each first-session claim I re-read against its log (bosslava ×10
2/2, boss-push 8/8, matches ×3 0 lava 0 stuck console 0, probe-bosscamp ×20 7/7): they hold.

### 1. boss-check run 4 (97 s at (−4.8, −24.4), 7 back-outs): a wedge in the boss's walk, not a camp — bee66270
- **Trail (before).** `tests/boss-wedge.js` (new) puts the boss down round the spot and its twin (3 × 3 spots 0.6-0.8 m apart, 8
  headings, squad held at its pad, the walk's state cleared, 20 s each). At 48751cec **32 of the 112 states never got 6 m away in 15 s**
  (worst: all 20 s), 68 back-outs. The step trace from (−4.8, −24.2) (`trace.js`, `t-trace.log`): its path is (−4.75, −24.25) →
  (−4.25, −24.25) → (−1.75, −21.25) → north. The corner (−4.25, −24.25) is within 1.1 m, so `_walk` skipped it and headed straight for
  (−1.75, −21.25) at 0.83 rad; that line's first step puts the belly over the lava's edge (FLOOR_BODY's middle circle: floor clearance
  1.33 < 1.5) and is refused. The detour, the 6 s back-out and each re-path came back to the same corner and cut it again, for good.
  The leg from the corner itself (0.69 rad) fits all the way. Picture: `out/fix-a5/a5-1-neck-wedge.jpg` (the plan round the neck, the
  path, 14 s at 48751cec in red, the same start at bee66270 in green; looked at).
- **Fix (bee66270), `bossBrain.js _walk`, roamAfter stages only (Highmark is the only one):** a waypoint within 1.1 m is skipped only
  when the body fits a straight walk from where it stands to the next one (`_legFits`: poseOk every 0.25 m of the first 3 m, the first
  sample 5 cm on) or it is within 0.3 m. Every other boss stage walks exactly as before (the `roamAfter` gate).
- **After:** boss-wedge at bee66270 **112 states, 0 stay 15 s, worst 12 s**, 10 back-outs (at acde1b0c: 0, worst 13, 11). The 32 starts
  where no heading's pose fits at all (belly over the edge every way: (−5.6, −23.6), (−4.8, −23.6) and twins) are listed apart and not
  gated: no step, turn or charge end can leave the boss there. The step trace: out of the neck in 1.5 s from both headings.

### 2. A squad bot stuck 5.25-5.5 s by a climb edge in Boss Battle (found by my matches, pre-existing) — acde1b0c
- **Trail.** `match.cjs MODE=boss DIAG=1` at bee66270, run 3: P1 (shooter) stuck 5.5 s at (11.4, 0, −21.3), the low floor (y 0) east of
  the 1.5 m block by the south causeway. `stuck.js` puts a bot there (shooter, roller, brolly; both twins; two goals): **8 of 12 never
  2.5 m on in 8 s, at 48751cec and at bee66270 alike**. Its route's next edge is a `climb` up the block's face (wallP (10.95, 0.35,
  −21.05)); in Boss Battle the brain is `_bossTick`, which never calls `_climb` (the climb driver runs only in the main brain), so it
  stood pressed to the wall (move −0.98, 0.21), the stuck recovery skipped to the next waypoint and came back to the same edge
  (`stuck2.js`, `t-h-stuck2.log`). The roller had a cheaper route along the floor and walked off.
- **Fix (acde1b0c), `bots.js _climbRule`:** in Boss Battle (G.boss) it returns true — plan without climb edges, as after a failed
  climb. All four boss stages have climb edges in their nav (Highmark 99, calamari 182, treehills 133, kelpline 460), so this changes
  squad routes on all of them: a boss-mode bot could not climb on any of them. After: `stuck.js` **12 of 12 out by 0.5 s**.

### 3. The gates at acde1b0c (`eng6/`, `eng7/` for the matches)
| gate | result at acde1b0c | earlier |
|---|---|---|
| bosslava ×10, 0 squad lava deaths | **10/10 2/2, 0 lava deaths**; squad deaths by the boss 10, 6, 6, 2, 15, 5, 7, 11, 6, 3 | bee66270: 10/10, 0 lava |
| the kid's page check (boss-push) | **8/8** (east, south, shore, mid, ram, hook, collar) | bee66270: 8/8 |
| boss-wedge (new) | **2/2**: 112 states, 0 stay 15 s | 48751cec: 1/2, 32 stay |
| match.cjs MODE=boss DIAG=1 | **×6: splats by cause boss 7 / 10 / 5 / 9 / 3 / 17, 0 lava, 0 stuck over 5 s (DIAG ≥ 2 s: one of 2.5 s), console 0** | bee66270 ×3: run 1 **one lava death** (untraced, below), run 3 the stuck bot of §2; + 8 runs with LAVADEATH logging: 0 lava, 0 stuck |
| boss-check caldera 6/6 ×5 | **5/5 6/6** (walked 91-130 m, worst idle 6 s, back-outs 0-1) | bee66270: **10/10 6/6** (back-outs 1 in all ten; at 48751cec 10, 7 of them run 4) |
| probe-bosscamp ×20 7/7 | **20/20 7/7**: worst idle 7 s, worst "neither" 4 s, south end ≤ 27 s with ≤ 2 s of neither | bee66270: 19/20 (run 10: idle 10 s, below) |
| boss-check calamari / treehills / kelpline | **6/6, 4/6, 5/6** (review 5's lines) | bee66270: 6/6, 4/6, 5/6 |
| match.cjs MODE=boss on calamari / treehills / kelpline (the climb rule) | acde1b0c: 0 stuck over 5 s, console 0, splats all by the boss, each | bee66270: the same |

The probe-bosscamp twenty at acde1b0c ran from `probe-bosscamp-trail.js` (scratch): the reviewer's probe with a read-only ring of the
walk's state each 0.25 s, dumped at the worst idle. The gates and the stepping are the same (60 frames of 1/60 s each probe second, in four
calls instead of one). Two of my Electrons overlapped twice for about a minute (a killed queue's page run finishing beside the next one).

### 4. Open after the second session
1. **One lava death in a match, not traced.** `match.cjs` at bee66270, run 1: `{"boss":12,"lava":1}`. It has no death trail, and the
   kits were roller, blade, two Mitts, shooter, roller, brush and brolly (Mitts deaths 4). The 20 bosslava runs (bee66270 and acde1b0c)
   had 0 lava deaths, and so did 14 matches with lava-death logging (8 at bee66270, 6 at acde1b0c). Mitts leaps into the lava are A5.2's
   class, but there is no trail to put this one there. If the Mac mini's record shows one, `LAVADEATH` logging in `match.cjs` (my
   scratch copy: `eng7/tools/botlab/match.cjs`) would name it.
2. **probe-bosscamp run 10 at bee66270: idle 10 s** at (−3, 1.2, −12.18), mid south causeway, poseOk false, turning through (the turn
   time-out's free turn), goal (7.75, 0.25). Putting the boss there (8 headings, squad held or live, `trace2.js` / `trace3.js`) never
   reproduced it (out in ≤ 1.5 s). The skip rule of §1 was not active in that state (its path at its last leg). The idle sums the turn
   time-out's own budget (1 s + 5 s the long way + 1 s + 3 s through). The first session's 40 runs without the margin had worst 8 s,
   and A4's ×30 on the Mac mini had 9 s twice. The twenty at acde1b0c had worst 7 s, and their ring never caught a long idle. The Mac
   mini's ×40 should settle the rate.
3. No boss nav margin (as the first session: it stranded the boss).

## What was ordered (LEAD-NOTES, "A5.1")
The lead's rule: the boss's body never moves anybody off their floor into a stage hazard or over an edge. A stageMods query the boss asks
before it moves an actor (the lava answers: floor within 0.5 m under the feet there, not lava now); no module / no answer = the push as
today. Refused: slide along the edge (the push's two tangents, the one that is fine and outside the body), else leave the actor; never a
throw, never further than the push. The boss nav's edge margin if cheap and stranding nothing. The Socket Collar's jump edge. Gates:
bosslava ×10 with 0 squad lava deaths; the kid's page check; `match.cjs MODE=boss DIAG=1` ×3 (0 lava deaths, no bot stuck over 5 s,
console 0); boss-check caldera 6/6 ×5; probe-bosscamp ×20 7/7; boss-check calamari / treehills / kelpline with the same lines (6/6,
4/6, 5/6). Online: say who pushes. A4 §7's relocation: not to be built.

## The trail (before)
Review 5's run 4 (nine deaths, `out/accept5-play/`): each bot's last grounded frames have the boss 2.25-2.45 m away (FLOOR_BODY r +
0.75, the push-out radius), the body moving +x at 0.3-1.3 m/s while its own intent points -x, then off the east edge at x 5.2-6.1.
`boss.js _pushActors` set `a.pos` on the circle of radius r + 0.75 for every owned actor with no look at the floor. My own runs at
0687d72d: bosslava ×3, lava deaths 1, 0, 0. My page check at 0687d72d (`tests/boss-push.js`, the same file as at the head, run in
`prev/`): **east 30 of 42 passes bad, 21 kids dead in the lava; south 30 of 42, 21 dead; shore 24 of 36, 12 dead**; the hook missing;
the collar 3 of 6 bots over 5 s (6.43 s, never in 8 s, 6.73 s; the other three 3.23 s), every one hopping to y 2.65 first.

## What was done (commits)
- **37278369** the rule.
  - `src/game/stageMods.js`: the R hook `pushOk` (`[b5-caldera]`, beside `rescue`): `pushOk(a, x, z)` → false if any module answers
    false; no module, or undefined: true (the canSuperJump pattern).
  - `src/boss/boss.js` `_pushActors`: computes the pushed spot as before; if `this.match.stage` refuses it, `_pushSlide`: both tangents of
    the body circle, each moved the push's own length (R − d) from where the kid stands, taken when the stage takes it and it is ≥ r + 0.3
    from the circle's centre; of two, the one along the kid's velocity relative to the boss's (the body passes the kid, it does not drag
    it along the edge); else nothing moves this frame. A stage that answers true (or none) runs exactly the old two lines.
  - `src/game/lava.js` `pushOk`: feet = the kid's y when grounded, else the floor under it; fine when `groundHeight` at (x, z) (up to a
    step's height) is within 0.5 m below the feet and `covers(x, z, gh, 0)` is false.
  - The Socket Collar (`lava.js buildNav`). Traced with my probes (`collar.js`, `nudged.js`): the stuck bot's node (−8.25, 2.3, −11.5)
    is a grid node **nudged** onto Organ L's base 0.21 m from a pipe (organL:16, 0.26 m thick, top 4.3): nav.js tests the body as a ring
    of 8 points 0.46 m out, which passes either side of the pipe; the kid's body cannot stand there and slides off the base's rim onto the
    collar. Dropping that node alone (first try, bp3) showed the real fault: **the pipes fence the base** (14 pipes in a hexagon, 0.51 m
    gaps, open only to the north, toward Organ B), and the grid's edges are lines: the bot's next route was a jump from the collar
    (−7.05, 1.3, −12.5) to (−8.5, 2.3, −12.75) straight through a gap; it hopped onto the rim outside the fence (y 2.64, review 5's DIAG
    entry at t 66.3) and could get no further. Fix, Highmark only: nudged nodes on a float's top with a solid within 0.3 m of the centre at
    0.4-1.4 m are dropped (5: (∓11.75, 2.3, ∓11.5), (∓8.25, 2.3, ∓11.5), (8.5, 2.3, 13.95)), and every walk / jump / drop edge onto or off
    a float's top at each pose with a solid within 0.3 m of its line at 0.4-1.4 m over its higher end is cut (`_cutThroughBody`; 18
    edges). The same in all five modes: valid nodes turf 4481 → 4476, boss 4679 → 4674, 18 cuts each (`cuts.js`).
  - Also a margin for the boss nav (`layout.boss.planFloor` 2.8 m, a bossNav option): taken out again in f15ba59c (below).
  - `tools/botlab/tests/boss-push.js` (new; the kid's page check), `docs/STAGE-MODS.md` (the query, the boss.js hook-in).
- **58ddb1e5** boss-push: a missing pushOk is a FAIL line (the old head ran to a harness error); 'mid' only on Highmark.
- **daacf0ed** the Carp Field's six new gap crossings pasted into `karpVeto.js` (lava-karp K8 at 37278369 9/10:
  with the collar's edges cut, the field's gap scan read those pairs as open air across the socket's lava; K8 prints the entries, the
  precedent is fix round 7's paste). lava-karp then 10/10.
- **f15ba59c** the margin out: at 37278369 it shrank the boss's home ground 816 → 599 m² (causeway plan ±2.75 → ±1.75 m; my sweep of
  planFloor 1.8-3.3: one region at every value) and **stranded it**: probe-bosscamp run 16 of 20 FAILED, idle 10 s at (−7.58, 1.2,
  −27.28), poseOk and turnOk false at the plan's new edge in the south-west wedge. The lead's order: then leave it out and say so.
- **48751cec** the charge's ram. bosslava at f15ba59c (no margin), run 4 of 10: **one lava death** — a charger at (−3.30, 1.2, −17.91),
  2.2 m inside the south causeway's west edge, rammed by the charge (`bossHazards.js`: +9 m/s aside, +5 along, 7 up); its intent
  steered back at once (0.99, 0.16), it still flew 2.7 m and came down at (−5.97, 0.77, −18.32) into the lava, credited to HULLBREAKER.
  That is the class of review 5's two south-end deaths. `bossHazards.js knockScale`: the ram's sideways knock (with the kid's own
  velocity) scaled 1 / 0.6 / 0.3 / none until its whole landing band is floor the stage takes (`pushOk` every 0.2 m from the steer-back
  landing to an idle kid's, 1.1 × v × 2·7/g + 0.5 m: an idle kid keeps its speed in the air, my first band from airDecel was 0.6 m short
  and the page check caught it); the pop (7 up) and the damage as ever; no stage or no answer: the knock as ever. boss-push 'ram'
  (12 kids 0.3 m inside the causeways' edges, the lane 1.0 / 2.0 m beside them): **before 8 of 12 dead in the lava; after 0**, a pop in
  place at the edge; mid-causeway the ram still bowls the kid 2.9-3.0 m aside (5.5-6.0 m before).

## Gates at the head (48751cec; `eng3/` = git archive of it)
| gate (the lead's) | command | result at 48751cec |
|---|---|---|
| bosslava ×10, 0 squad lava deaths | `MAP=caldera MODE=boss PAGE=review-tools/bosslava.js` page.cjs, WATCHDOG=900000 | **10/10 runs 2/2, 0 lava deaths**; squad deaths by the boss per run 11, 10, 6, 3, 9, 2, 6, 6, 4, 9 (mean 6.6; before: 6.7 by the boss + 1.1 in the lava over review 5's 8 runs and my 3 at 0687d72d) |
| the kid's page check | `MAP=caldera MODE=boss PAGE=tools/botlab/tests/boss-push.js` | **8/8** (×1 at the head; the same scenes 7/7 at 37278369 ×3 before the ram scene was added): east 42 passes 0 bad (the kid moved by the body in 30: slid along the edge), south 42 / 0 (30), shore 36 / 0 (23), mid 6 / 0 (moved 0.7-10.4 m, never left inside the push circle), ram 12 edges / 0 + mid bowled 2.9-3.0 m, hook (no module: true; causeway true, over the lava / past the edge false), collar (no valid node in the fence, 6 of 6 bots 2.5 m on by 0.48 s on foot, 18 edges cut). At 0687d72d: 2/7 (above) |
| match.cjs MODE=boss DIAG=1 ×3 | `MAP=caldera MODE=boss SECS=180 DIAG=1` match.cjs | splats by cause {boss 4}, {boss 7}, {boss 5}: **0 lava, 0 water; stuck over 5 s 0, 0, 0** (DIAG episodes ≥ 2 s: 0, 1, 0); **console 0** ×3 |
| boss-check caldera 6/6 ×5 | `MAP=caldera MODE=boss PAGE=tools/botlab/jobs/stretch/boss-check.js` | **9 of 10 runs 6/6** (runs 6-10: five in a row); **run 4: 5/6**, "it roams" 35 m, 97 s within 6 m of (−4.8, −24.4), camps 9, backOuts 7 (below). At 0687d72d ×5: 6/6 ×5 |
| probe-bosscamp ×20 7/7 | `MAP=caldera MODE=boss PAGE=review-tools/probe-bosscamp.js` | **20/20 7/7**: worst idle 7 s; south end at most 36 s with at most 2 s of neither; at most 3 s of neither in any spell |
| boss-check other stages | same, MAP=calamari / treehills / kelpline | calamari **6/6**, treehills **4/6** (home ground 115 m², roams 12 m), kelpline **5/6** (roams 17 m): review 5's lines. boss-push hook there 2/2 each (no stage run: the push and the knock as ever) |

Regressions (the round's hard limits my edits could touch: the lava module's nav, the Carp Field's vetoes):
- lava.js **60/60** (at 37278369; lava.js has not changed since). lava-bots `only=ledges,stones,edges,shelf,swim,faces` **12/12**, 720
  bot-trials, 0 escape deaths, 0 fight deaths, swim 7.00 m/s (37278369; bots.js and lava.js as at the head).
- lava-audit rules 14,21,22,25,38,42,45,46 **9/9**; rule 44 LOW **23/23**, HIGH **25/25** (at f15ba59c: the nav as at the head; under
  load 100-700 they needed WATCHDOG=3600000, 13 and 15 min: the first tries at 900000 timed out).
- lava-karp **10/10** after the paste (9/10 before it: K8, above). stage-mods (testbox) **36/36**.
- check-maps: caldera 1805 ok (no level piece changed; `layout.boss` is unchanged at the head).
- Earlier sets, for the record: at 37278369 (with the margin) bosslava 10/10 with 0, boss-check 5×6/6, probe-bosscamp 19/20 (the
  strand); at f15ba59c bosslava 9/10 (the ram death), boss-check 5×6/6, probe-bosscamp 20/20, matches ×3 0 lava 0 stuck console 0.

## Online
The push and the ram's knock are each actor's owner's, as before: `_pushActors` skips `a.remote` (every screen pushes its own kids), and
the hazards' damage and knock are judged victim-side (`_hurtLocal`, `a.remote` skipped). `pushOk` and `knockScale` read only the owner's
level and the stage clock every screen shares. No record is added, nothing new crosses the wire; no net test (as ordered).

## Found, not mine
- None of another section's class in my runs (bosslava ×30, matches ×6, page checks): every squad death in them was by the boss except
  the ram's, which I took as this section's (the boss's body).
- boss-check calamari is random: 5/6 (roams) in 1 of 4 runs at the head's code and in 1 of 3 at 0687d72d — not a change of mine (the
  code path there is unchanged: no stage run, `if (S)` false).

## Not done / uncertain
1. (**Closed in the second session**, above: run 4 was a wedge in the walk, fixed in bee66270; 10/10 and 5/5 since.) **boss-check caldera five in a row is not clean as ordered**: 9 of 10 runs at the head were 6/6 and runs 6-10 are five in a row,
   but run 4 was 5/6 — the boss spent 97 s at the causeway's south end, (−4.8, −24.4), 6 m west of the noGo disc (1.0, −25.5, 3.5),
   camping 9 times and backing out 7. That is A4 §7's class (the lead's camp at the south end, 1 in 30 in October); probe-bosscamp,
   which tells a fight from a camp, passed 20/20 at the same head with at most 3 s of neither in any spell; at 0687d72d boss-check was
   6/6 in 5 of 5 here. I cannot say from 15 runs whether this round's changes moved the rate: the boss's own walk is untouched (no
   bossNav / bossBrain edit at the head); what changed for it is where the kids stand (a kid at an edge is no longer pushed or bowled
   into the lava, so it stays by the boss). The relocation (A4 §7) was ruled unnecessary and is not built; the Mac mini's ×40 probe and
   more boss-check runs would settle it.
2. The boss nav margin: tried (planFloor 2.8) and taken out (it stranded the boss). Not built, as the lead's rule says.
3. No picture: the proof is the page check's numbers and the logs listed. The wall-clock tests (net, perf) were not run: nothing of
   this section crosses the wire.
4. The slide is judged frame by frame; a kid held between the body and an edge with no fine tangent stays inside the body for those
   frames (the lead's rule allows it): boss-push's south and shore passes show it (deepest 1.25 m, the kid unmoved, alive, on its floor).

# Highmark Foundry, fix round A4 (acceptance review 4 answered): builder report (Opus, 2026-12-19)

Worktree `/Users/danielosling/Desktop/1/st-b5-caldera-art`, branch `b5-caldera-art` (pushed to `fork`). Started from 7a69c36a; review 4's
files committed first (50c29902). **Code head: 3e0dafc7 (engine 3a3f9057 + lava-bots.js); art at b07bced3 (unchanged since).** Everything ran on this machine under
the SLOTS=3 lock, one Electron of mine at a time; the lava-bots gates ran in a scratch copy of the head's engine (`eng/`, `git archive`
+ the engine files of the head, byte-identical: bots.js, lava.js, lava-bots.js) so the art could be edited meanwhile. Scratch:
`/private/tmp/claude-501/s/495123352376/scratchpad/caldera-builder-4/` (queues `q*.sh` / `q*.out`, logs `t-*.log`, sweeps `sweep-<set>/`,
the bridge cameras `gorge-<time>-<level>/`, lava-bots summaries by `lbsum.py`). Pictures: `out/fix-a4/` (JPEG < 300 KB).
Scope: review 4's list in its order (both majors first), then the lead's "Fix round A4" where it overlaps; the rest of A4 is open (end).
**Verdict I would give myself: review 4's two majors fixed and proven by the gate the review named (lava-bots, every check, five in a row
at 30 Hz and three in a row at hz=60, 0 escape deaths, counted by ruling 1 as the lead said it exactly in A4 §4); ruling 3 stands as
review 4 confirmed it (nothing of it changed). The looks minors done but the hornito, which is better and still box-shaped. The lead's
A4 items 2 (Mitts leaps), 3 (a special's return everywhere, the marker, bots not setting moving specials off), 7 (the boss relocation)
and 8 (Tower / Boss stuck bots) are open.**

## Commits
- 50c29902 (scratch) review 4's files and sheets.
- 4491955b major 2 + major 1: the swim cap and the swim check read the same open lava; an escape's step-up reads the distance to the
  step's face and a solid on its line is the step; lava-bots counts ruling 1 exactly, the fight line ceil(n/360), no special or body
  overlap carried between trials, the `faces` scenario.
- b07bced3 the looks minors (capstan, hornito, the Casting Hall's roundel, the Spillway apron's sliver, three deep strata beds) and
  caldera-art's looked-objects check.
- 66344cf8 a flight's landing read at the landing + 1.5 s; net-lava absolute; probe-cover2 listings as information; probe-bosscamp's
  busy / neither seconds.
- fe6b4418 a super jump's landing (a special's return home included) judged by the floor it comes down on.
- 5aae5028 a route's hop is flown at its node only within a hop's reach.
- 3a3f9057 an escape's ink-the-feet counts per step, and a roller / brush rolls back from the step to ink under itself.
- 3e0dafc7 lava-bots resets each crew bot's weapon runner between trials (test only).
- 1acb82ce (scratch) `out/fix-a4/` and the A3 report's three corrected lines; this report.

## Per item (review 4's list, in its order)

### Minor 1 (looks) + the play reviewer's twin minor: the capstan lost its iron plate — FIXED
`layout.js`: `capstan: [IRON_PLATE, '#4f6a5a']` back on its own line (b07bced3). caldera-art gains a check that every one of the
acceptance phase's 39 looked tags, wherever the mode builds it, wears its own surface and never the stage rock (basalt / tuff): the
list is the test's own, so an entry a comment swallows fails it (11/11 in all five modes, `bad: {}`, the capstan pattern 11 = iron
plate). The capstan's faces now show plate again in capstan.0.0 and capstan.0.2, all four sets (`out/fix-a4/a4f-capstan.jpg`: same
committed cameras, before 9ebae3eb / after). No crack lines; the drum head still shows only as the two bars from 1.7 m (I left its
form: the lead's A4 §6.1 asks for the restore and the check). probe-cover2: capstan 14 % covered.

### Minor 2 (looks): the Slump hornito still reads as a box — IMPROVED, NOT SOLVED
`coverdress.js` (b07bced3): on its faces, within 8.5 cm — three courses of pale welded spatter clots that step in as they rise
(7.5 / 5.5 / 3.5 cm proud, between probe-cover2's sample rows) with dark drips under them, clots over the four arrises in the upper
third standing up to 6 cm over the off-limits top, and a glowing crack that branches round the north-east arris. Sheet
`a4f-hornito.jpg` (slump-hornito.0.0 and 1.1, four sets, before / after): the faces are knobbly and layered and the crack turns the
corner, but the outline is still the 1.4 m cube's — within an 8.5 cm envelope on a 1.4 m box the silhouette cannot become a cone.
probe-cover2: hornito 20 % covered (≤ a third). A real cone needs the collider (play geometry, frozen): the lead's call.

### Minor 3 (looks): decal 04 not on the Casting Hall — FIXED (the ring was the rose window's iron frame)
The looks reviewer was right: the ring is on the drawn hall face. `arch.js`'s hall facade drew a rose window whose glow box and spokes
lay behind the brick and whose iron torus (tube 0.12 at z0 − 0.12) poked 2.5 cm through the brick face (16 tube segments: the
"octagonal" ring). The ring is now the frame of a cast-iron roundel proud of the brick (a 4.7 m disc 5 cm proud, the frame 8 cm, a bead,
16 bolts) carrying decal 04's words in raised letters: HIGHMARK / FOUNDRY 0.55 m tall, BELLOWS CALDERA over, EST. 1931 under
(b07bced3). casting-hall.0.1 in all four sets (`a4f-casting-hall.jpg`): FOUNDRY and EST. 1931 read through the spawn barrier; from
the Moorings the whole roundel reads in the background of capstan.0.2 (`a4f-capstan.jpg`, top right of the after cells). Decal 05's
larger plate on the castings: not done (no mural slot; the lead's A4 list does not carry it).

### Minor 4 (looks): the dark spike at each Spillway gorge — FIXED (it was the outer apron, not the rim)
A raycast from the reviewer's bridge camera g3-arm-flat at the spike (`ray-spike.js`, `t-ray.log`) met StageBackdropPlain, a sliver
triangle from (9.3, −1.1, −34.8) to (17.1, 8.3, −130.2): the outer apron's first ring stood at r 36 in the notch's sectors and at the
rim's back (~130 m) in the next sector, and the quad between them stood up from the gorge's mouth to crest height in front of the rim.
`backdrop.js` (b07bced3): a notch sector within 8° of the notch's edge starts at its rim neighbour's radius, so the step lies behind
the rim wall. And three deep beds (tuff −25, basalt −19, scoria −13) under round A3's two, so the wall's foot through the notch is no
longer one navy band. `a4f-gorge.jpg`: the reviewer's four bridge / gorge cameras (g3-arm-flat, g3-bravo-arm, g2-gorgeA, g2-wallN) at
LOW and HIGH, day and dusk, before (review 4's own shots) / after: no spike in any of the 16; the band under the strata through the
gorge has beds. The sweep's caldera-wall.0.2 (21 % changed) and slag-pot.0.2 (13 %) show the same from the committed cameras.

### Minor 5 (looks): the report's three unsupported claims — CORRECTED
The A3 section's decal 04, capstan and hornito lines carry a dated correction (1acb82ce); the claims above cite the sweep view ids.

### MAJOR 1 (play): an escape death at hz=60 (a blaster at the Casting Floor's SE corner under the 1.5 m coping) — FIXED
Traced from review 4's trail (`t-lb-hz60.log`): pressed against the coping's face at (10.55, 0, −19.49) its next node (10.5, 1.5, −21.5)
stood 2.0–2.1 m away, so `_stepUp` never inked its feet (that rule and the braking read the distance to the NODE, `dh < 1.6 / 1.8`),
and `_lineFloor` read the line to the node as a gap (no floor under the coping's body), so at `dh ≥ 2.0` the run at the step was
dropped for the route's steering and the guards slid the bot along the face; it hopped 0.69 m (enemy ink) until the rise had it.
`lava.js` (4491955b, `[b5-caldera]`): `_lineFloor` counts a solid at knee height on the line as the step (the body bumps a face, it
does not fall); `_stepUp` reads `de = min(dh, face distance + 0.6)` (`_faceAt`: the first point along the line with a top more than
0.4 m over the feet or a solid at knee height) for the ink-the-feet rule and the brake. The class: lava-bots `faces` (new, on request
and in every gate run here) puts 3 bots per team in ENEMY ink at the foot of every drowning-floor node with a nav edge rising 1.3–1.9 m
to dry floor (9 spots in Alpha's half + their twins, the SE corner first; kits blaster, roller, charger, blade, shooter, brush), from the
rise warning: 0 lava deaths in every run below (120 bot-trials a run).
While the gate ran, two more deaths of the same family showed and were fixed at their cause (the gate below is at the code with both):
- 66344cf8 `bots.js`: a twins bot hopped in place on the dry Horn Step in the rise warning and was steered 3 m east in the air onto
  the Casting Floor 0.13 s before it turned deadly: the air guard read a flight's landing 0.5 s ahead from take-off (and the lava's
  "bot's eyes" look only reaches 3 m). Now `_landAhead(t)`: a landing is wet when the lava takes that floor by the landing + 1.5 s
  (an escaping bot keeps 0.5 s); in `_flightWet`, `_arcWet`, `_airDry`.
- 5aae5028 `bots.js`: three fight deaths off the Horn Step's east edge (review 4's charger at Alpha's, a charger and a bow at Bravo's in
  my runs; trails in `old/` and `t-e-lb2.log`, `t-e-lb60-3.log`) were route hops taken at a run whose node stood 33 m away — the
  flight was steered at it, (0.95, −0.31), east over the edge, with the air guard off. A route's hop is flown at its node only within
  a hop's reach (3.2 m); else it is a plain hop under the air guard. This is also the play reviewer's minor "one fight death … a
  charger's fight hop off the dry Horn Step" — a map-place recurrence, as the lead suspected, but the bots' fault, not the map's.
- fe6b4418 `lava.js` `superJumpLanding`: a Zipcaster set off mid-hop over the Casting Floor sent its bot home (the special's return is
  a super jump) to a spot 2 m up over the lava's reach; the floor under it had drowned and the body dropped into the rise (`t-e-lb60-2`,
  edges trial 18, hz=60). The landing is now judged by the floor it comes down on as well as the spot (the redirect to the nearest dry
  node, ≤ 12 m, already existed). The rest of the lead's A4 §3 (the marker moving at the warning, bots not setting off moving specials
  on doomed floor, the 23-special repro, the 2-client check) is open.
- 3a3f9057 `lava.js` `_stepUp`: my own `faces` scenario then caught a roller in enemy ink at the foot of a 1.2 m face (Bravo's twin of
  (−25.5, 0.2, −2.5)) standing 10 s and hopping 0.67 m until the rise had it (`old2/t-g-lb2.log`): firing while still, a roller
  flicks once behind it and its roll paints nothing, and the 1.5 s ink count restarted each time its next node flipped between two
  nodes on the step's top. The count is per step now (a new step: more than 1.6 m or 0.4 m from the last), and a roller or brush rolls
  0.6 s straight back from the step (the guards on) so the floor under it is its own, then runs at the step and hops. Check: `faces`
  with rollers and brushes in four of six seats, 20 trials, hz=60: 0 lava deaths (`t-faces-roll.log`).
  (This one is not new with round A4's code: rollers always inked their feet this way. `faces` is the first test to stand a roller in
  enemy ink at a face.)

### MAJOR 2 (play): the swim check failed at a 0.2–0.35 m void seam — FIXED (the cap and the check read the same open lava)
Review 4's seam probe (`caldera-accept4-play/t-seam.log`): the only "lava" within 1 m of (±10.5, 1.0, ±9.7) is a void of about 0.35 ×
0.2 m at x 10.42–10.8, z −8.6 … −8.8 (and its twin), a seam between the stepped casting-floor boxes and the deck-stair. No body can enter
it: `physics.groundProbe` holds a body up until its whole footprint (centre + a ring of `PLAYER.footRadius` 0.24 m) is off a floor.
So both now read OPEN lava — wet (the stage's `wet`, now: the floor under the level + kill, or no floor in the region) at the point AND
all round the foot's ring (bots.js `_lavaOpen`; lava-bots `openLava`, written in the test's header). The cap's rings (0.5 m apart, 24
directions) hold every point of the check's (0.5 m apart to 1 m, 12 directions); its look-ahead along a fast slide reads open lava too.
I did not loosen the check: its bound (8 m/s within 1 m) and rings are as they were; what it counts as lava changed, and the header says
so. Picture of the seam: `out/fix-a4/a4f-seam.jpg` (the place, cameras aimed at it; the gap hides under the box edges at that scale — review 4's `seam.js` numbers are the evidence).
Swim results in every gate run below: fastest swim with open lava within 1 m 7.00 m/s (bound 8) in all eight runs, 0 swim deaths.

### The gate for both majors (lava-bots, `only=ledges,stones,edges,shelf,swim,faces`, 20 trials, 720 bot-trials a run)
At the code of 3a3f9057 (= the head's engine):
- **30 Hz, five in a row (lava-bots.js of the head, 3e0dafc7): 12/12, 12/12, 12/12, 12/12, 12/12** — every scenario 0 lava deaths in
  every run (ledges, stones, edges, faces, shelf, swim: 3600 bot-trials, 0 escape and 0 fight deaths); the swim check's fastest swim with
  open lava within 1 m 7.00 m/s in all five (bound 8). `t-g-lb1..5.log`.
- **hz=60, three in a row (at 3a3f9057's code, the harness before 3e0dafc7's reset): 12/12, 12/12, 12/12** — 0 escape deaths; 2 fight
  deaths in 2160 bot-trials, both in run 1 and both Mitts bots in fight mode (ledges trial 14, from dry floor at (14.1, 2.3, −26.6) to
  (20.43, −0.38, −33.22) at t 37.42; edges trial 1, from (−13.65, 1.2, −5.85) to (−14.11, −0.56, −13.19) at t 35.12): A4 §2's Mitts
  leaps, inside the line's ceil(720 / 360) = 2 and ruling 3's rate; swim 7.00 m/s in all three. `t-g-lb60-1..3.log`. (3e0dafc7 only adds a reset between trials; I did not re-run
  hz=60 after it.)
- `faces` with rollers and brushes (3a3f9057, hz=60, 20 trials): 0 lava deaths.
Escape deaths are counted by ruling 1 as said in A4 §4 (a lava death in a move's window of a bot that stood — grounded on its own feet,
no special or Super Jump carrying it — on floor this move takes, at or after the warning, with no 0.5 s on dry floor since; the flag
does not matter); each death prints trial, who, kit, mode, special, t, place, kind and why (last doomed / last dry floor with times).
The runs before (each failure traced and fixed above, then the whole gate run again from the start): at 4491955b 30 Hz 12, 12, 12, 10/12
(the Horn Step hop, counted an escape death); at 66344cf8 30 Hz 12, 12, 12, 12, 12 (one fight death: a charger off the Horn Step) and
hz=60 12, 10/12 (the Zipcaster's return), 12 (one fight death: a bow off the Horn Step); at 5aae5028 hz=60 12, 12, 12 (2 fight deaths,
both Mitts: A4 §2) and 30 Hz 12, 10/12 (the roller at the face); at 3a3f9057 with the old harness 30 Hz 12, 12, 12, 10/12 (the shelf's carried-over
lunge, a test fault: fixed in 3e0dafc7, then the five at 30 Hz run again). Logs: `old/`, `old2/`, `old3/`, `t-e-*.log`.

### Minor (play): the swim cap is wider than asked — NARROWED
The cap reads 2.5 m unless the bot is fast (> 6 m/s: 3.5 m); it no longer widens to 3.5 m whenever the stick moves (4491955b), and
open lava only (no seams). turfcmp (the reviewer's seeded 180 s Turf War at 60 Hz) at the head: seed 1: cap on in 2307 of 8806 swim frames (26 %), travel 6048 m;
seed 2: 2486 of 9848 (25 %), travel 6038 m; paint 43.3 + 28.7 and 40.0 + 24.9 % (`t-tc1.log`, `t-tc2.log`)
(review 4 at 9ebae3eb: cap on in 2702 / 9121 and 5023 / 12488 swim frames; 0b79d2b6, no cap: travel 7021 / 6397 m). I did not add a
"toward the lava" condition: the check counts any swim faster than 8 m/s within 1 m of open lava, along an edge as well as at it.

### Minor (play): net-lava's results-screen check is relative — MADE ABSOLUTE
`net-lava.cjs` (66344cf8): at the results screen 0 lava cells and 0 other cells differ (and the differing cells' x, y, z listed).
At the head, each at a 1-minute load under 6: **13/13, 13/13, 13/13**, lava cells 0 / 74098 and other cells 0 / 346797 differing in all
three (inked 4026 / 3704 / 1978 lava cells), `diffWhere` n 0. The lead asked for ten in a row: three here (the other seven did not fit
in this round). Nothing reproduced the three cells of JOB-38; I did not try 4ad827e6's lava.js.

### Minor (play): ruling 2's shelf death was two bodies placed inside each other — FIXED IN THE TEST
lava-bots places every crew spot at least 1.1 m from the others (the jitter retried, wider each time) and `revive()` ends any special
(`specials.end(a, 'splat')`, no return jump) and resets the weapon runner between trials (3e0dafc7: at 3a3f9057 the shelf's trial 11
had a blade frozen mid-charge at trial 10's end release its charged cut at its first frame and lunge 1.05 m at 10.77 m/s off the shelf
before its brain ran — `old3/t-g-lb4.log`; 10.77 = lungeDist / (lungeTime × 0.75), the Cutlass's own lunge). Shelf: 0 lava deaths in every
gate run.

### Minor (play): the boss at the causeway's south end — THE PROBE SAYS IT NOW
probe-bosscamp counts every second of a spell busy (a move running, a stun, hp lost that second) or neither; gated at most 10 s of
neither in any spell, and the south end under 30 s or a fight all through it (≤ 10 s neither). At the head ×3: 7/7 each — longest idle 2 / 4 / 4 s; south end 22 / 25 / 17 s with 0 / 1 / 0 s of neither; longest spell at one
spot 30 s (31 busy, 0 neither) / 26 s (27 / 0) / 29 s (27 / 3): the boss fights the squad there, it does not stand. ×3, not the ×20 A4 asks.
The relocation the lead asks for in A4 §7 is not built (the brain already relocates after two camps, `bossBrain.js _camps`).

### Minor (play): one fight death in 3000 at 30 Hz (a charger off the Horn Step) — FIXED (5aae5028, above)

## Hard limits and tests at the head
- check-maps: caldera 1805, caldera.zones 1805, caldera.tower 1805, caldera.bazookarp 1867, caldera.boss 1674, all ok. No level face,
  paint flag or collider changed this round (the edits are visual dressing, the backdrop, TAG_LOOK's pattern and colour, bots and the
  lava module's bot code), so climb-audit, cover-map, spawn-mid and tower-check stand as review 4 measured them (not re-run).
- stage-audit at the head: "lightmap applied (baked for this build, not stale)" in turf 1625, zones 1625, tower 1625, bazookarp 1617,
  boss 1577 rows (3/3, 3/3, 4/4, 3/3, 1/1). No re-bake needed.
- probe-props2 3/3 in turf / zones / tower / bazookarp / boss, totals `{"ghost":0,"onTop":0,"rider":0,"lava":0,"body":0}` (fe6b4418's art =
  the head's art).
- probe-cover2 29/29 (listings now information): **floorFight 0.0, wallFight 0.0**, floorCov 7.8, wallCov 107.8 m² (106.2 at review 4:
  the hornito's courses, +1.6); every tag at most a third covered (largest: slag pot 31 %, surge office 27 %, firebrick store 25 %,
  hornito 20 %, capstan 14 %).
- caldera-art 11/11 in turf / zones / tower / bazookarp / boss (the new looked-objects check included).
- Sweeps: all four sets × 509 views from the committed `review-tools/views-<set>.json`, CONSOLE 0 in each; BEFORE = review 4's sweeps at
  9ebae3eb; 86 clusters over 1 % changed in each set (the roundel is seen from much of the Alpha half, the gorge's backdrop from the east);
  the largest: casting-hall.0 38.5 %, caldera-wall.0 21.3 %, ladle-road.0 16.4 %, slag-pot.0 13.0 % — each sheet looked at
  (`sweep-<set>/sheets/`), no other change.
- lava.js **60/60, 60/60, 60/60** (loads 5.9 / 5.9 / 5.2). lava-audit at the head: 14,21,22,25,38,42,45,46 **9/9** (rule 42 with the new
  apron and beds); 47 e (gated, steered tries) **2/2, 2/2**. 44 LOW **23/23**, 44 HIGH **25/25**. 47 a,c,d and b: not re-run (they judge the kid; this round's
  engine edits are the bots' code and the super jump's landing).
- stage-mods (testbox) 36/36, world-build (halyard) 5/5, lava-karp 10/10.
- No audio files; every committed picture JPEG < 300 KB. Cards not re-rendered (the Organs did not change; the roundel and the gorge's
  backdrop may show at card distance: open). The ink metric not re-run (no saturated colour added above the lava line; the deep scoria
  bed shows only through the notch).

## Shared files touched (all `[b5-caldera]`, small)
- `src/game/bots.js`: `_lavaNear` / `_lavaOpen` (open lava), the cap's radius, `_landAhead` in `_flightWet` / `_arcWet` / `_airDry`, a
  route hop's `_hopTo` only within 3.2 m.
- `src/game/lava.js`: `_lineFloor` (a solid on the line is the step), `_faceAt`, `_stepUp`'s `de`, `superJumpLanding` reads the floor.
- Tests: `lava-bots.js` (open lava, ruling 1, ceil(n/360), placement, `faces`), `net-lava.cjs` (absolute), `caldera-art.js` (looks);
  `review-tools/probe-cover2.js`, `probe-bosscamp.js`.
- Stage-owned: `layout.js` (capstan), `coverdress.js` (hornito), `arch.js` (roundel), `backdrop.js` (apron, beds).

## Unfinished, uncertain
1. **The lead's A4 §2, Mitts leaps and lunges into the lava**: not built. They are now the only lava deaths in my gate runs (2 in 2160
   at hz=60; 1 in 720 at 4491955b's stones). The A4 `mitts` scenario is not in lava-bots.
2. **A4 §3, a special's return**: only the landing's floor (fe6b4418). Open: the return marker moving at the warning, bots not setting off
   moving specials on doomed floor, the 23-special repro at 30 Hz, the kid's page check, the 2-client check.
3. **A4 §7, the boss**: the probe measures busy / neither (the bar the lead set); ×3 here, not ×20; no relocation built (none needed by
   these three runs: 0–1 s of neither at the south end).
4. **A4 §8, stuck bots** in Tower Command (the charger at the perch (9.5, 4.65, 11.1)) and Boss Battle: not looked at. No matches run
   (DIAG=1, Halyard / Bluestone Turf Wars for bots.js being shared): not run this round.
5. **The hornito** still has the cube's outline (above). **Decal 05** larger on the castings: not done.
6. **net-lava** three in a row, not ten. lava-audit 47 a,c,d and b not re-run at the head.
7. hz=60's three runs are at 3a3f9057's lava-bots.js (before 3e0dafc7's between-trial reset); hz=15 not run.
8. Cards and the ink metric not re-measured after the roundel / backdrop changes.

---

# Highmark Foundry, fix round A3 answered: builder report (Opus, 2026-12-18)

Worktree `/Users/danielosling/Desktop/1/st-b5-caldera-art`, branch `b5-caldera-art` (pushed to `fork`). Started from 8227c224 (the lead's
fix round A3 notes; nothing uncommitted). **Code head: af8033b1 (the last engine change: the swim cap); art at 380cbbe0; cards 61684f98.** Everything ran on this machine under the SLOTS=3 lock,
one Electron of mine at a time. The engine gates ran in a scratch worktree (`scratchpad/caldera-builder-3/eng`, checked out at the head's
engine code) so I could keep editing art in the main worktree. Scratch: `/private/tmp/claude-501/s/495123352376/scratchpad/caldera-builder-3/`
(queues `qE.out` and `qE4.out` engine, `qA.out` art; logs `e-*.log`, `e4-*.log`, `a-*.log`; sweeps `fin-<set>/`, the Organ cameras `ofin/`,
the shelf repro logs `rep-*.log`, `dbg*.log`, `fx*.log`). Pictures: `out/fix-a3/` (JPEG, < 300 KB each).
**Verdict I would give myself: both majors and ruling 3 fixed and proven by their gates; the carried engine minors and review 3's minors
done, except decal 05's larger plate (no mural slot is free), decal 04 (its "ring" is not the decal) and the new swim check, which
passed 4 runs of 5 at the head (see Unfinished).**

## Commits
- 45c4d68a major 1: the Organs' shaded side lifted (lavaFx.js rock shader).
- eea36718, 99b6e713 major 2: the warning starts the escape; no hop at a node over 1.8 m; an escape's hop waits braking at the step for
  the jump's cool-down; lava-bots.js `shelf` repro. (99b6e713 also: the swim cap reads the lava itself, after the edge guard.)
- f49c6e0f ruling 3: Tide Boards paint:false, the gauge machine house's two ends noPaint, part e's steered tries gated in lava-audit.
- 16369763 the Organ foot-holds / handles / lamp in the 8.5 cm envelope; caldera-art checks the riders' meshes and the paint grants.
- affa774e, af8033b1 carried minor: the swim cap + lava-bots `swim`; 5064495d the boss's noGo at the causeway's south end +
  review-tools/probe-bosscamp.js.
- 090c9efc, f2633717, 6491f98f, 7681f489, 380cbbe0 review 3's minors (gauge deck, stilling drum, hornito crown, cast-iron bollards,
  slag pot, valve chest stubs, capstan drum head, the backdrop band and the rim's rounded end, the gauge deck's signed face, the slag pot's
  plates).
- 61684f98 the four stage cards re-rendered.
- (scratch) this report and `out/fix-a3/`.

## Hard limits and tests at the head
(engine gates in `eng/` at af8033b1 = the head's code; the art proofs in the main worktree at 7681f489, 380cbbe0 only moves the slag
pot's two pad plates — re-checked there with probe-cover2, caldera-art turf / bazookarp and the slag pot's views in all four sets)
- check-maps: caldera 1805, caldera.zones 1805, caldera.tower 1805, caldera.bazookarp 1867, caldera.boss 1674, all ok.
- Geometry vs review 3's head (the reviewer's dump2.mjs, layoutFor in five modes): identical but for the ruled paint flags — tide-board
  `paint: false`, gauge-machine-house `noPaint: [[0,0,1],[0,0,-1]]` (boss: no difference; both pieces are noBoss).
- Bake: `bake.cjs caldera caldera.bazookarp caldera.boss` at 99b6e713 — hashes 173e599d / 7965b397 / 3a5c6055, **byte-identical** to the
  committed lightmaps (the AO bake does not read paint flags); stage-audit at the head "lightmap applied (baked for this build, not
  stale)" in turf 1625, zones 1625, tower 1625, bazookarp 1617, boss 1577 rows (3/3, 3/3, 4/4, 3/3, 1/1).
- climb-audit 91 climbs / 0 bad; cover-map 99.2 % within 5 m, largest open 8 m; spawn-mid 5.95 / 6.27 s (70.2 / 74 m); tower-check len
  100/100, holes 0, issues 0, 3 climbs 1 drop, both rides knockout (all at 99b6e713 / 380cbbe0's geometry — no geometry changed).
- lava-audit in parts: 14,21,22,25,38,42,45,46 **9/9** at the head (rule 42 after the backdrop's new beds and rounded rim);
  44 LOW 23/23 (5064495d); 44 HIGH 25/25, largest steered 14.74 m; 47 b low,high 2/2; b r30,r60 2/2; b r90 2/2; b f50 2/2 (99b6e713;
  the kid's rules and the geometry are unchanged since f49c6e0f); 47 a,c,d and e at af8033b1 below.
- probe-props2 3/3 in turf / zones / tower / bazookarp / boss, totals `{"ghost":0,"onTop":0,"rider":0,"lava":0,"body":0}`.
- probe-cover2: **floorFight 0, wallFight 0**, floorCov 7.8, wallCov 106.2 m² (was 109.6); the slag pot 1.5 / 4.8 m² (31 %, was 46 %).
- caldera-art.js **10/10** in turf / zones / tower / boss (7681f489) and bazookarp (380cbbe0; 9/10 at 7681f489 until the grant check
  left Bazookarp's own karp-* pieces to that mode), turf again 10/10 at 380cbbe0 (two checks added: the riders' look meshes within 8.5 cm, LOW and HIGH, 13,596 vertices,
  0 over; paint:false / noPaint only on the granted pieces — 9 + the 2 Tide Boards; noPaint only on the gauge machine house's ends).
- stage-mods (testbox) 36/36, world-build (halyard) 5/5 (99b6e713); lava-karp 10/10 (af8033b1).
- Sweeps: all four sets × 509 views from the committed `review-tools/views-<set>.json`, CONSOLE 0 each (`fin-<set>/`, BEFORE =
  review 3's sweeps at 49a44232).
- Ink (ink-shoot.sh from ink-cams.json): worst day 0.07 %, worst dusk 3.67 % (K5b aqua-cherry HIGH); gate 7.4 %.
- Cards: day 116.8 / top third 159.0, dusk 88.3 / 112.7 (Halyard, same sitting: 120.8 / 177.4, 86.6 / 129.1). `f3-cards.jpg`.
- No audio files; every picture JPEG < 300 KB.

## The engine gates at af8033b1 (`eng/`, queue `qE4.out`, logs `e4-*.log`)
- **lava.js three runs in a row: 60/60, 60/60, 60/60** (23:01–23:06, loads 5.56 / 5.94 / 5.19).
- **lava-bots.js five runs in a row with every scenario** (`only=ledges,stones,edges,shelf,swim`, 600 bot-trials a run):
  **10/10, 9/10, 10/10, 10/10, 10/10. 0 escape deaths in all five**; fight deaths 1, 0, 1, 0, 0 (gate ≤ 1 per 360). The original seven
  checks (ledges, stones, edges, the gate) and the shelf repro (20 trials a run, 0 lava deaths in each) passed in all five. The one miss
  is the swim check in run 2: 10.38 m/s at (−10.27, 1.08, 9.58) with the cap already on (move 0.58) — see "Unfinished".
- **The trial as a repro ×20: 0 escape deaths** in every run since 99b6e713 (5 × 20 here, 5 × 20 in my iteration runs); 2 lava deaths in
  20 before the fixes.
- **lava-audit rule 47 at af8033b1**: a,c,d **2/2** (40,066 touches, 0 died / flung / perched, 1,995 rescues, 0 far); e (now gated) in two
  parts **2/2, 2/2**: idle / back 0 deaths and **steered (push on, left, right) 0 deaths, 0 flings, 0 perches at LOW, HIGH, r30, r60, r90,
  f50** (657 / 561 / 513 / 561 / 561 / 561 steered tries; were 13–14 deaths per level). (The single a,c,d,e part hit the 900 s watchdog at a
  load of 11 at 5064495d: split.) lava-karp 10/10.

## Per item

### 1. MAJOR — the Organs' shaded faces near-black from the Pour Floor: FIXED (gate met)
Cause: review 2's fix (lavaFx.js rock shader): albedo #393a3e–#46474b, hemisphere ×0.95, lit colour pulled 80 % to grey: the faces away
from the sun got almost nothing. Now (45c4d68a, `[b5-caldera]`): the basalt tones ×1.45 (#53545a–#66676d, still neutral grey), the
hemisphere term on the rock ×1.35, the 80 % grey pull kept (no tan, no indigo), and the lava's warm bounce on the side faces (not the deck),
`albedo × (1, 0.42, 0.26) × 0.4 × e^(−0.8·(y − L))` in world space — it rides with the lava, so it grows as the lava nears a face.
Tried and dropped: a strong bounce (1.6 with a floor) turned the Organs tan-pink (scratch `c1.jpg`); albedo ×1.3 with hemi 1.45 left
pour-L day at 30.5.
- **pour-L HIGH, Organ L's face (x 400–980, y 150–700) mean luma: day 13.9 → 36.8 (gate ≥ 30), dusk 8.4 → 35.1 (gate ≥ 22)**; LOW
  43.3 → 59.5 / 32.7 → 51.4; pour-AB HIGH 44.9 → 57.4 day, 39.0 → 53.7 dusk. Joints visible in every one (`f3-organs-review1-cams-day.jpg`,
  `-dusk.jpg`: pour-L, pour-AB, island-L, island-AB, close-L at LOW and HIGH; before 49a44232 / after).
- **Views with > 25 % of the frame under luma 20 (gate: at or under review 2's counts), my count of review 2's sweeps in brackets
  (review 3's numbers at 49a44232 after them):** day-low **8** (8; 32), day-high **8** (20; 39), dusk-high **35** (51; 71), dusk-low
  **55** (75; 95). No Organ view is in day-low's list; the 8 are cupola-house.0.1, gauge-deck.0.3/0.4, coping.0.3, north-head.1.2,
  pattern-bay.0.0, island.1.4, winch-house.0.0 (all in review 2's list but the last, at 25.5 %). The valve chest's black flange disc had
  tipped valve-chest.1.2 over the line (25.3 %): galvanised now (090c9efc).
- **Dusk "violet" share of the Organ views (glare.py's rule, lower 2/3): dusk-high 23.4 % → 3.8 %, dusk-low 26.6 % → 13.1 %** (gate: no
  higher than 49a44232).
- Every lava:organ* view in all four sets, before / after: `f3-organs-sweep-{day-low,day-high,dusk-high,dusk-low}.jpg` (71 views each).
  By my eye: the shaded sides read as grey columnar basalt with joints from the Pour Floor and the causeway (organL:13.0.0, :14.0.0, :0.0.1);
  the sunlit island side is paler grey, no tan, no planks; at dusk the lava's warmth shows low on the faces.

### 2. MAJOR — an escape death in lava-bots.js: FIXED (gate: see the engine block)
Traced with the test's own trail (plus jumpCd / _needJump / _jRef / wall contact added in a scratch copy, `dbg*.log`), in a repro built
from the trial (`lava-bots.js only=shelf`: 3 blades per team on Bravo's Slump shelf under the coping's 2.2 m face, on Alpha's twin and on
the Horn Step above, from the rise warning, 20 trials). Before: 2 lava deaths in 20 trials (`rep-before1.log`). Three causes, three fixes:
- lava.js `botAct` (eea36718): the rise's warning (and the rise) now start an escape for a bot on a floor this rise covers, whatever its
  brain mode (it used to start only when the time left fell under the escape's own estimate); in that window such a floor is only a way
  out for a route (soft cost) and never a goal (`navNode` looks over the warning + rise). Trial 16's bot had walked in paint mode down onto
  the shelf 3 s before.
- bots.js: no route hop aims at a node more than 1.8 m above the feet.
- lava.js `_stepUp` (99b6e713): an escape's hop asked for while the brain's jump is still cooling down (0.6 s after the last hop) now
  stands braking at the step and hops from a stand. The trail showed the body run on into the Horn Step's face at a slant and slide along
  it at 5.4 m/s off the shelf's north end into the lava — the remaining escape deaths (2 in 20 at 5064495d, `e-shelf.log`).
- The mirrored shelf (Alpha's) is in the repro (its deaths were the twin's); the same rule covers every drowning floor.
- Repro after 99b6e713: 0 deaths in 6 × 20 trials (`fx1–3`, `fx9–10` with swim, `e3-…`); see the engine block for the gates.

### 3. RULING 3 — rule 47 part e: FIXED (gate met)
f49c6e0f: the two Tide Boards `paint: false` (no face takes ink: probe of L.faces), the gauge machine house `noPaint` on its north and
south ends only (their squid climbs ended in the lava over the top and to the side); its east / west faces keep their ink and land dry.
No piece added (a "top course" would have been a new piece: check-maps frozen), so the face-only flag. lava-audit gates part e's steered
tries now (push on, steer left / right: 0 deaths, 0 flings, 0 perches at every level). `r47ids=711,1537,842,1668` at all six levels:
**0 deaths in idle / push / back / left / right** (12 feet left on the two houses' inkable faces, 0 on the boards) — were 13–14 steered
deaths per level. The whole part e: see the engine block. The Tide Board push-off minor closes with it (no climb onto the boards).
caldera-art checks the grants (item 5).

### 4. Carried engine minors
- **The swim's overshoot (review 10): FIXED.** bots.js: a swimming bot within 2.5 m of the lava (3.5 m once it moves fast; the lava
  read on the floor itself, no look-ahead, 16–24 samples a ring; and along the slide's next 0.35 s ±1 m when faster than 7.5 m/s), after
  the edge guard, asks for at most 7 m/s, read every frame once it moves. lava-bots.js `swim` recreates the case (bots swimming in their
  own ink beside open lava at LOW, 20 trials): fastest swim with the lava within 1 m **11.8 m/s without the cap, 7.0–7.06 with it** in
  4 runs (gate ≤ 8), 0 deaths. Three earlier versions leaked, each found by the check: the edge guard's slide asked full speed again,
  `_wetHi` read a kerb as ground, and a 0.1 s cache taken while slow let a swim reach 10.7 m/s (a swim reaches 90 % speed in 0.18 s);
  the Mac mini's JOB-39a at 6491f98f saw the first two (99b6e713 fixed them), my own runs at 380cbbe0 the third (af8033b1).
- **The boss's camp at the causeway's south end: noGo there and at its twin** (5064495d; goals and anchors only, the cells stay its
  ground). `review-tools/probe-bosscamp.js` recreated from the engine phase's boss-idle.js (150 s stepped Boss Battle; gated: idle under
  10 s, under 30 s round the south end). Before the noGo, one run: 26 s at (−0.5, −25.7). **×10 at 5064495d: 9 of 10 pass; longest
  idle 3–6 s in all ten (no idle camp); round the south end 15–30 s (one run 30 s → fail)** — the boss fights the squad there, it does not
  stand: the noGo does not keep it away from its targets. Honest reading: the idle camp is gone; the presence is a fight, and I could
  not move it without changing the boss's targeting (not this stage's code). The lead's JOB-39a ×30 agrees (6/6 in 30, worst 29 s).

### 5. Review 3's minors
- **Organ step plates / handles / lookout lamp within 8.5 cm: FIXED** (16369763): foot-holds — a dark notch at the face, a galvanised
  tread and a yellow nosing ≤ 7.75 cm out, handles in their own recess, the lamp ≤ 8 cm; caldera-art checks every rider look-mesh
  vertex against the solid faces at LOW and HIGH (0 of 13,596 over). The climb still reads (organL:4.0.0, :15.0.0, :17.0.2 in the sheets).
- **Hornito: spatter crown** on its off-limits top (clots round the rim, a ragged ring round a glowing mouth, ≤ 8 cm) — the top's
  silhouette is broken; the body stays the collider's box (`f3-objects-*.jpg`). *[Corrected in round A4: the crown on the off-limits
  top cannot be seen from any eye-level view (slump-hornito.0.0–0.2, 1.0–1.2); the A4 courses on the faces are what changed there.]* **Gauge deck**: a riveted steel kerb angle under its edge,
  board seams, panel joints with tie-holes, cast scuppers with rust streaks (not across the CASTING FLOOR sign: 7681f489); **stilling drum**:
  hoops, rivets, a flanged inlet, a stencil. **Bollards**: cast iron, not tarred timber (the cap, mushroom lip and rope turns were
  there; the timber look was the box's material). **Capstan**: a cast drum head, four bar sockets and two bars on its off-limits top.
  *[Corrected in round A4: the same commit, 090c9efc, put the capstan's TAG_LOOK entry inside a line comment, so its faces wore the
  stage's cracked basalt (capstan.0.0–0.2 in every set) — not "done"; restored in b07bced3.]*
- **The smooth dark band under the rim strata: FIXED.** A raycast from terrace-parapet.1.0's camera (`ray.js`) hit the backdrop's crater
  wall 76 m out at y −9 … +1: one basalt-base colour below the old lowest bed. Two more beds down to the lava (a tuff bed and a basalt bed
  with ribs). **The rim's end** rounds down into each Spillway gorge over 12° (smoothstep). Rule 42 passes. `f3-backdrop.jpg`.
- *[Corrected in round A4: wrong. A raycast through the barrier meets the drawn hall face; the ring was the rose window's iron frame
  poking 2.5 cm through the brick, the window itself behind it. It is now the frame of a cast-iron roundel carrying decal 04's words:
  casting-hall.0.1, b07bced3.]* ~~**Decal 04 on the casting hall: NOT a decal problem.**~~ casting-hall.0.1's "ring" is the spawn barrier's hex shield seen in front of the
  hall's brick (the view looks through it; the arcs are its edge): taking the gable mural off the hidden collider wall changed nothing
  in the shot (tried, reverted). Decal 04 reads on the cupola house. **Decal 05 larger on the castings: not done** — one mural carries one
  placement for every face it is on (the 0.9 m lamp plinth limits it) and all 12 mural slots (`uMurA[12]`, levelMaterial.js) are used.
- **The slag pot's covered wall: FIXED** — the chassis shade band gone, the pad plates off the sample row: 1.5 / 4.8 m² (31 %).

### 6. Last
Bake: byte-identical (above). Cards re-rendered (the Organs changed at card distance): 61684f98, `f3-cards.jpg`.

## Shared files touched (all `[b5-caldera]`, small)
- `src/fx/lavaFx.js`: the rock shader (ROCK_TONES, ROCK_LIGHT: hemi, the lava bounce; `uLavaS` on the basalt), the Organ foot-holds.
- `src/game/lava.js`: `_rising` / `_riseSpan`, botAct's warning escape, `navEdge` / `navNode` in the rise's window, `_stepUp`'s brake.
- `src/game/bots.js`: the 1.8 m route-hop rule; the swim cap and `_lavaNear`.
- Tests: `tools/botlab/tests/lava-bots.js` (shelf, swim), `lava-audit.js` (part e gated), `caldera-art.js` (riders, grants);
  `review-tools/probe-bosscamp.js` (new).
- Stage-owned: `layout.js` (Tide Boards, gauge machine house, bollard looks, boss noGo), `coverdress.js`, `arch.js`, `props.js`,
  `backdrop.js`; `assets/stages/caldera-*.webp`.

## Unfinished, uncertain
1. **The swim check (lava-bots `swim`, my own new check for the carried minor) is not yet 5 in a row**: 4 of 5 at af8033b1; run 2 had a
   bot at 10.38 m/s within 1 m of the lava at (−10.27, 1.08, 9.58) with the cap already on (move 0.58). Earlier misses clustered at the same
   spot and its twin (±10.3, ±9.6, y ≈ 1.05, by Organs A / B on the island's edge) — something there carries a swimming bot faster than
   its own stick (a slope, a rider, or a knock-back I could not separate in time). No bot died in any swim trial (0 in 5 × 120).
2. **The boss round the causeway's south end** (probe-bosscamp ×10: 9/10; idle never over 6 s, but 15–30 s of fighting there): the noGo
   keeps goals off the spot, not targets. A fix belongs to the boss's targeting (src/boss/), not this stage.
3. **Decal 05 larger on the castings**: not possible without a free mural slot (all 12 used) or a per-face placement in the engine.
   **Decal 04**: the "ring" in casting-hall.0.1 is the spawn shield seen in front of the wall, not the decal; nothing to fix there.
   *[Corrected in round A4: wrong — see item 5 above.]*
4. The hornito and the bollards keep their collider boxes' outline (dressing only within 8.5 cm): their tops and faces read as what they
   are; the silhouette below the crown stays square.
5. The lead's three addenda to round A3 arrived while my last gates ran (the third after them) and are not done here: net-lava's
   absolute cell check; lava-bots at hz=60 / hz=15 (the swim check at 60 Hz included); ruling 1 of the third addendum (lava-bots to count
   any lava death of a bot that stood on floor the coming rise covers, between the warning and the end of the rise, as an escape death —
   the page still counts by `_lavaEsc` within 1 s; my five runs at af8033b1 had 2 "fight" deaths, both in the `stones` scenario at the
   fall (run 1: roller, t 67.65 at (16.37, 0.87, −22.31); run 3: mitts, t 69.97 at (13.15, 0.91, 18.67)) — outside a rise's window, so they
   stay fight deaths under that rule; 2 in 3000 bot-trials, inside ruling 3's rate); ruling 2's special-by-special shelf repro (a bot in its
   special or throwing a sub must still escape: the warning rule in botAct is mode-blind, but a running special may own the brain's move —
   not verified).
6. lava-audit's 44 LOW and la-a ran at 5064495d, 44 HIGH and 47 b at 99b6e713: the kid's rules, the lava rules and the geometry did not
   change after them (the later commits touch bots.js, lava.js's bot code and dressing); la-a (rules 14 … 46, incl. 42) re-ran at 7681f489.


---

# Highmark Foundry, acceptance review 2 answered: builder report (Opus, 2026-12-18)

Worktree `/Users/danielosling/Desktop/1/st-b5-caldera-art`, branch `b5-caldera-art` (pushed to `fork`). Started from the review's commit
4c8ecfeb (code 4165ca64). **Code head: 49a44232; cards e09cea42.** Everything ran on this machine under the SLOTS=3 lock, one
Electron of mine at a time; lava.js, the matches, the ink shots and GPU each started at a 1-minute load under 6.
Scratch: `/private/tmp/claude-501/s/495123352376/scratchpad/caldera-builder5/` (queues `qA.out` engine, `qB1.out`, `qB2.out` art;
logs `t-*.log`; sweeps `sweep-<set>/` at d96b5817 and the Organ re-sweeps `sw-org3-<set>/` at 49a44232; GPU `g/`; ink `ink/`; the
F8c repro `f8c.js`, `f8c-*.log`). Pictures: `out/accept2-fix/` (JPEG, < 300 KB).
**Verdict I would give myself: both majors fixed and proven; most minors fixed; four minors left open (listed at the end).**

## Commits
- e0c1ffe6 lava escape: a hop spot belongs to the escape that found it, never stamped later than now (major 2).
- c3697e41, 49a44232 the Organ Pipes as columnar basalt (major 1).
- aa0e4119 Boss Battle builds no decor lamp; the dusk glints on plate floors.
- 3f8297a5 valve chest handwheels / flanged stubs, capstan drum head and pawl ring, bollard cast heads.
- d96b5817 decal 05 at the plate's shape; two more strata beds; the Spillway ridges; cairn / gauge machine house off the sample rows.
- e09cea42 the four stage cards re-rendered at 49a44232.
- (scratch) this report and `out/accept2-fix/`.

## Hard limits and tests at the head
(engine queue `qA.out` at 3f8297a5 — the later commits change no engine file, no block, no collider; art queue `qB2.out` at
d96b5817; 49a44232 changes only the Organs' rock colour and its light mix in lavaFx.js, re-swept in all four sets)
- check-maps: caldera 1805, caldera.bazookarp 1867, caldera.boss 1674, all ok. No level face changed: no re-bake needed.
- stage-audit: turf 3/3, zones 3/3, tower 4/4, bazookarp 3/3, boss 1/1, each "lightmap applied (baked for this build, not stale)".
- climb-audit 91 climbs / 0 bad; cover-map 1/1; spawn-mid 1/1; tower-check len 100/100, holes 0, issues 0, both rides knockout.
- lava-audit in parts: 14,21,22,25,38,42,45,46 **9/9** (at 3f8297a5 and again at d96b5817 with the new backdrop: rule 42 passes);
  44 LOW 23/23; 44 HIGH 25/25; 47 a,c,d,e 2/2; 47 b low,high 2/2; r30,r60 2/2; r90 2/2; f50 2/2.
- **lava.js three runs in a row: 60/60, 60/60, 60/60** (11:35–11:46, loads 4.44 / 5.71 / 5.36).
- lava-bots 7/7; lava-karp 10/10; stage-mods (testbox) 36/36; world-build (halyard) 5/5.
- lava-match turf 7/7, zones 7/7, tower 7/7, bazookarp 7/7: 0 lava deaths, 0 sea falls, no episode over 10 s; the Organ-lookout
  claim check passed in all four (turf lookLong [28.1, 0]).
- probe-props2 3/3 in turf / zones / tower / bazookarp / boss, totals `{"ghost":0,"onTop":0,"rider":0,"lava":0,"body":0}`.
- probe-cover2: **floorFight 0, wallFight 0**, floorCov 7.8, wallCov 109.6 m² (was 131.9). probe-bare 3/34 (the listing, as before).
- caldera-art.js 8/8 in all five modes (the lamp check now tests each built lamp's plinth in the level's mode).
- Sweeps: all four sets × 509 views from the committed `review-tools/views-<set>.json`, CONSOLE 0 each; Organ clusters (71 views per
  set) re-swept at 49a44232, CONSOLE 0.
- Ink (ink-shoot from ink-cams.json): worst frame 2.77 % (dusk K5b aqua-cherry HIGH), day <= 0.1 %; gate 7.4 %.
- GPU method C (the reviewer's gpu-high / gpu-low + gshoot), 2 rounds, caldera HIGH / Halyard / caldera LOW alternated, loads 3.0–4.4:
  Cdone day HIGH 5.56 / 5.60 vs Halyard 5.34 / 5.10 (1.07×), dusk HIGH 5.87 / 5.90 vs 5.25 / 5.29 (1.12×); LOW 1.06× / 1.09×.
- Cards (stageart SS 2 → 1920 × 1080, Halyard in the same sitting): day mean 116.3 / top third 158.7 (Halyard 120.8 / 177.4), dusk
  87.8 / 112.5 (86.6 / 129.1). `a2f-cards.jpg`.

## Per issue

### Major 1 — the Organ Pipes as columnar basalt: FIXED
Cause as the review said: one hex prism per column, a mid-grey vertex colour times a fixed groove grid, full-round 0.9 m rings and
iron bands, the dusk's warm ground term turning it tan. Now (src/fx/lavaFx.js, `organRock` / `pipeRock` and the rock shader):
- each flat of each column is a cluster of columns of their own width (0.42–0.8 m on Organ L, 0.42–0.62 m on A / B), each with a
  three-facet front set 1.2–8.5 cm in from the face (never proud: Organ L's side ink lies on the face), a dark groove between
  columns and at the hex corners, a tone of its own; all in the rider's group, so it moves with it; nothing solid added;
- the shader (keyed by an `aRock` attribute): rock grain, small vesicles, weathering streaks, cross-joints with a pitch and phase
  per column (staggered, a little out of level), chipped lighter arrises, a pale weathered cap course; the deck shows polygonal
  column ends (ink still lies over it);
- the crown pipes are hex basalt columns, their tops ±6 cm round the collider's, under a pale bevelled weathered end;
- gone: the 0.9 m rings, the three course lines, the iron bands (including Organ L's single band), the corner chamfer strips;
- the rock stays charcoal at every time of day: neutral charcoal #393a3e–#46474b; the hemisphere term ×0.95 on it and its lit colour
  pulled 80 % to its own grey (a first cut with a cool tint read indigo in the dusk shade — the purple murk of polish item 5);
- found on the way and fixed: the steps' plates and gussets and the lookout's lamp stood 0.2–0.4 m off the faces (placed at the
  corner radius); Organ L's deck "curb" was a capped cylinder whose top lay 0.12 m over the deck and over its ink; five thin brass
  pipes stood 0.19 m out beyond the lake flat on nothing. Steps and lamp are on the flats; the curb and the floating pipes are gone.
Proof (sweep's own shots, committed cameras): `a2f-organs-review-views.jpg` — day-high / dusk-high organL:3.0.0 and organB:0.0.0,
dusk-high organL:13.0.0, dusk-low organL:0.0.0 / 13.0.0, day-low organL:0.0.0, before 4165ca64 / after 49a44232: no planks, no crate
battens, no tan posts, no panel grid. `a2f-organs-four-sets.jpg` (organA / B / L in all four sets) and `a2f-organs-review1-cams.jpg`
(review 1's island-L, island-AB, pour-L and close-L cameras, dusk and day, LOW and HIGH). The step plates still read as a climb.
Note for the reviewer: the dusk sweep's "violet" share of the Organ views rose (3–8 % → 23–27 %): the metric counts dark bluish
pixels, and neutral charcoal and the pale deck under the lilac sky trip it; by eye they read charcoal, not purple (the before was
mauve, which the metric did not count).

### Major 2 — lava.js F8c: FIXED in the engine (cause found)
Traced with a scratch copy of F8c that repeats it (`f8c.js`, blade, 6 reps of all 76 cases): 4 of 6 reps failed, every failing case
carrying a stale `_escHop` — the escape's hop spot of a LATER case (t 40.75–41.08, at (−20.77, −13.63), 2.4 m west of race1's head
step). The test rewinds the clock between cases (39.6 → 40.4 → 39.6 ...), so the spot's "younger than 1.2 s" check passed: the run
was steered at it and the hop flown at it, into the lava — exactly JOB-36 / the review's trail. A first guard (never a spot stamped
later than now) left one case: once the clock reached the stamp, the old spot was "fresh" again. Fix (src/game/lava.js `_stepUp`,
tagged): a spot carries the escape that found it (`esc: b.escN`) and is used only within that escape and never before its stamp.
In a live match the clock never runs back, so play is unchanged except that a spot can never outlive its own escape.
Proof: the repro 456/456 over 6 reps after the fix (`f8c-4.log`; was 4 failing reps in `f8c-1.log`); **lava.js 60/60, 60/60, 60/60
in a row at the head**; F10 and F8b passed in all three.

### Minor — weak objects: MOSTLY FIXED
- valve chest: a red handwheel (rim, spokes, hub) on a spindle out of a gland, and a flanged pipe stub with eight bolts and a
  blanked bore, on each long face (within 8.5 cm). Reads as valves.
- capstan: a rolled bead and whelps round the drum head, the pawl ring's teeth at the foot and a pawl.
- bollards: a rolled mushroom lip under the cap and a turned collar (rods, each placed clear of probe-cover2's rows).
- `a2f-objects.jpg` (day-low / dusk-high, before / after). The valve chest and capstan read better; the bollards only a little.
- NOT done: the Slump hornito's cone silhouette (its top is walkable, the 8.5 cm envelope cannot make a cone), the gauge deck's
  kerb / formwork / scuppers (the deck is a level block the arch dressing does not reach as a half piece; not attempted in time).

### Minor — Boss Battle decor lamps: FIXED
A decor lamp may carry its mode flags (`[x, z, { notIn: 'boss' }]`); `variants.js layoutFor` (tagged) leaves it out with its
plinth. caldera-art checks each built lamp stands on a lamp plinth's top in the level's own mode (boss: 0 built, turf: 8).
`a2f-boss-lamps.jpg` (review 1's boss cameras, before / after).

### Minor — backdrop: PARTLY FIXED
- The Spillway gorges: a second ridge across each gorge's far view (270–340 m out, 15–45 m high, lower where the gorge runs out),
  hidden by the rim everywhere but through the notch. `a2f-backdrop-decal05.jpg` (bk-mid-SE / NW, lower-surge-steps.0.3).
- The rim wall: two more strata beds (ribs with shaded undersides) under the old lowest band. BUT the smooth blue-grey band the
  review named in terrace-parapet.1.0 did not change (sweep `sweep-day-low/shots/terrace-parapet.1.0.jpg`): it is not the rim's
  lower wall. Not identified in time; OPEN. The rim's rounded end into the gorge wall: not done.

### Minor — dusk glints: FIXED
The lava module's level extension holds up-facing faces at roughness >= 0.8 under the sunset theme. Full dusk sweeps (509 views
each): **0 views over 0.5 % at luma >= 225 in dusk-low and dusk-high** (worst 0.18 %); capstan.0.1 4.27 → 0 %, gallery-lamp.1.1 3.23 →
0.04 %. `a2f-dusk-glints.jpg`.

### Minor — covered wall: FIXED
The cairn's beds and drill lines and the gauge machine house's plinth course and cornice moved between probe-cover2's sample rows:
cairn 11.3 → not listed (0), gauge machine house 10.2 → 1.2 of 30.8 m². The largest share now: surge office 45 / 165.2 (27 %).

### Minor — the bot lookout check: PASSED THIS TIME, NOT CHANGED
lava-match turf 7/7 at the head (lookLong [28.1, 0]), zones / tower / bazookarp 7/7. The claim already passes to the team's next
long kit when the claimant dies or goes busy (the review's own log shows charger → bow → charger); the failure is a claimant that
does not reach the top in time while fighting. No engine change; it may recur.

### Minor — decals: 05 FIXED, 04 OPEN
05 is drawn at the plate's own shape (HIGH MARK in letters ~9 cm tall, the warning under it). The old region was a 1024 × 80 strip
with opaque edge rows that the face smeared across its whole width (the "thin strip"); the new one keeps a clear margin. The plinth
plate now reads from review 1's plinth camera (`a2f-backdrop-decal05.jpg`); on the ferry castings the plate sits at its placed spot
near the face's end (the long strip that showed before was that smear). 04 on the casting hall: the hall's collider wall carrying
the gable mural is hidden (props draw the hall), so the mural does not show there; not fixed.

### Minor — engine minors for the lead: NOT STARTED
Rule 47 part e (Tide Boards #842 / #1668, gauge machine house #711) awaits the lead's ruling; boss camp 1/30 and the squid's overshoot
probe were not recreated.

### Minor — the report against the pictures
Every claim above rests on a sweep view, a probe or a test run named with it; lava.js ran three times in a row at the head.

## Shared files touched
- `src/fx/lavaFx.js` (`[b5-caldera]`: the rock shader, `organRock` / `pipeRock` / `rockTag`, `aRock` in mergeGeos, the riders' Organ
  build, `uLavaR` in the level extension), `src/game/lava.js` (`[b5-caldera]`: `_stepUp`'s hop spot, `uLavaR`),
  `src/world/variants.js` (`[b5-caldera]`: decor lamps' mode flags), `tools/botlab/tests/caldera-art.js` (the lamp check).
- Stage-owned: `src/world/stages/caldera/{layout.js, arch.js, props.js, coverdress.js, murals.js, backdrop.js}`; `assets/stages/caldera-*.webp`.

## Unfinished
1. The smooth band under the strata in terrace-parapet.1.0 (not the rim wall; unidentified); the rim's rounded end into the gorge.
2. Hornito cone silhouette; gauge deck kerb / formwork / scuppers; bollards still box-shaped in outline.
3. Decal 04 on the casting hall (its mural is on a hidden wall).
4. Rule 47 e ruling, boss camp 1/30, the squid's overshoot probe (lead).
5. The bot lookout claim is unchanged (passed 4/4 matches today).
