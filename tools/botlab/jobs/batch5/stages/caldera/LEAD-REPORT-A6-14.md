# A6.14: a special's return from a top that moves; the Mitts' cross on the lava (builder report, Opus, 2026-12-23)

Worktree `/Users/danielosling/Desktop/1/st-b5-caldera-ret`, branch `b5-caldera-a6-14` (pushed to `fork`), from eeda2456.
Logs: `/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-14/` ("S/" below). "Before" is eeda2456's
tree in `S/before`.

| commit | what |
|---|---|
| 378f5413 | item 1: `src/game/lava.js`, `tests/lava-spret.js` |
| a7b624c3 | item 2: `src/game/kits/mitts.js`, `showPreview` only |
| 5de0e40d, 096cecbb | `tests/net-spret.cjs`, the Organ L part |
| (scratch) | node `page.mjs` takes `MODE=`; pictures; `review-tools/a6-14-cross.js`, `a6-14-fuzz.js`; this report |

No other file under src/ changed: `specials.js` and `actor.js` did not need a hunk.

## Item 1: the return from a moving top (ruling 20)
### What changed, `src/game/lava.js`
- `_deckOf` (1137): which rider a spot belongs to, by footprint, whatever its top is now. The very rim counts too, up to the
  foot's radius (0.24 m) outside, when no other floor is under it.
- `_landLost` (1178): on a rider, the rider decides. An Organ is never lost; a stone is lost unless it is up at touchdown AND
  1.5 s after. In the region, a spot with no floor within 2 m under it is lost (1190).
- `superJumpLanding` (1126): a landing on a rider goes to its top at touchdown + 0.02 (`_topAt`, 1152).
- `_onDeck` (1155): a spot off the footprint, or over the lookout's stub or crown or race 3's boulder, moves toward the middle
  until a body stands there.
- `_rideReturns` (1168, called each frame at 715): the take-off spot and its marker ride with the top while they wait, and
  through the flight home. Each screen does it on its own columns, so no record was added.
- `returnSpot` (1217): the marker never goes back onto a stone; a spot already lost (set off in the air over the lake) also
  moves at a calm level.

### Before and after
`tests/lava-spret.js`, P1's brain off. Deaths / trials, 60 Hz in node (30 Hz gives the same before-counts for these rows;
the `bot` row and race 3's boulder were added after the 30 Hz before-run):

| case | before | after |
|---|---|---|
| (a) Ink Jet on a stone, 66 to 73 | 12 / 24 (every one at 71 and 73) | 0 |
| Zipline on a stone, 66 to 73, moved away | 18 / 24 | 0 |
| (b) Ink Jet on Organ L and twin, 24 to 45 | 16 / 60 dead, 14 off the top | 0 dead, 60 on the top |
| Zipline on Organ L and twin, moved away | 20 / 60 dead, 20 off the top | 0 dead, 60 on the top |
| (c) mate's jump, Ink Jet on a stone at 72 | 5 / 6 | 0 |
| (c) mate's jump, Ink Jet on Organ L, 33 to 39 | 5 / 18 dead, 9 off the top | 0 dead, 18 on the top |
| a bot's own return, Organ L and stones | 16 / 52 | 0 |
| Organs A, B, L, rise and fall | 6 / 36, all six on L | 0, 36 on the top |
| the rim of A and B; hops; stones in the rise | 0 / 12; 2 / 18; 0 / 23 | 0, all on the top |
| mate standing on a stone; on Organ L; on A and B | 0 / 24; 0 / 42 (13 land 0.4 to 0.6 m over the sinking top); 0 / 16 | 0; 0, all 42 on the top; 0 |

- The whole test: **12/24 on eeda2456's lava.js** (`S/new60-before.log`), **24/24 with mine** in node at 60 Hz
  (`S/new60-after.log`) and in Electron at 30 Hz, console errors none (`S/e-spret.log`).
- The verifier's own page, `v2.js`: Ink Jet on Organ L at 33 to 39, 16 of 24 dead before and 24 of 24 on the top after; stones
  at 70 and 72, 24 of 24 dead before and 0 after; mates 17 of 30 dead before and 0 after (`S/v2-before.log`, `S/v2-after.log`).
  Its "stone" line still says FAIL: those are kids who stay on a sinking stone and never fly.
- Random returns (`a6-14-fuzz.js`: nodes round the lake, rider tops, the air over the lake; both specials and mates' jumps):
  **75 of 620 dead before, 0 of 620 after** on the same seed, and 0 of 618 and 0 of 627 on two more seeds.
- 32 seeded Turf Wars in node, everybody on the Ink Jet or on the Zipline (16 a tree): 0 lava deaths before and after. Bots
  hardly meet the fault, so this only shows no regression.
- Online, `net-spret.cjs`: **10/10** in Electron here (`S/net-local2.log`), **8/10 on eeda2456's src**: the
  two marker lines fail, the marker stays 0.8 m under the top (`S/net-before.log`). Organ L and its twin, set off at 36.2 with the top at
  3.89: the two screens' markers at most 0.007 m apart, at most 0.02 m off the top up to 4.65, both kids land on it.

### The "think about" list
- **Touchdown times.** `superJumpLanding` has the exact one (`s.dur` is fixed before the landing moves). `returnSpot` has an
  estimate, the special's time left + the flight from where the user is now, asked 4 times a second; for a Zipline it shifts
  with the user's distance. That is why the marker may not go back onto a stone. The launch decides again with the exact time.
- **An Organ in the fall.** Before, the kid came down over the sunk top (about 1.9 m for Organ L set off at 69, worked out from the schedule) and dropped onto it. Now it lands on the top.
- **Rim and crown.** See `_onDeck`. A rim take-off lands up to about 0.25 m further in; one over the stub lands beside it.
- **Organs A and B.** 0 deaths before, 0 after; they now land on the top rather than beside or above it.
- **Other riders.** There are none: the stage's riders are the stones and Organs L, B, A. The Tide Boards are a fixed prop and
  murals. No static floor lies inside any rider's footprint (`S/foot.mjs`).
- **A Zipline flown away.** Tested with the test moving the kid to the island 1 s in, not with a real zip.
- **A bot on Organ L.** 10 of its 40 returns there died before, 0 now. `botSpecial` is unchanged.
- **A mate who only stands there.** 0 deaths before too: the top rises at most about 0.6 m in a flight and the body was lifted
  out. In the fall it landed up to 0.6 m over the top; now on it. On a sinking stone the jump was already redirected.
- **The second screen.** Each screen rides its own copy; see net-spret above.

### The old cases ran with the brain ON
With it off, on the old code, they still pass 10/10 (`S/old-off-before.log`). One passed without testing anything: "island-low
zipcaster" flew home only because the brain walked the kid off; with it off the kid stays and never flies. The test now moves
it away to the Horn Step, and it flies home and passes. The brain is off for the whole file now.

**Correction to round A5.3's report:** "the kid lands dry in every case" was true of its own cases only (the Slump shelf, the
island, the Casting Floor). It never set off from a top that moves, and from those the kid died.

## Item 2: the Mitts' cross (ruling 22), `src/game/kits/mitts.js:547`
- Confirmed before: aiming at the lake at LOW and HIGH the cross was at y -1.55, under the lava; aiming at the far bank the ring
  was on the bank's face at y -0.77, also under it.
- Now the arc is followed to where it meets the liquid (`G.level.liquidY`): the cross lies there, 0.05 m over the surface
  (y -0.55 at LOW, 0.85 at HIGH), and there is no ring. Aims at dry floor keep the same ring.
- Pictures, `out/a6-14/`: `mitts-cross-before-after.jpg` (left before, right after; lake LOW, lake HIGH, bank LOW, bank HIGH),
  four of them singly, and `mitts-cross-halyard.jpg`.
- Halyard: the page gives the same output on both trees (cross at y -1.55, same rings). Only the lava module registers a
  liquid, so on every other stage `liquidY` is the sea's height and the new lines are skipped.
- The leap, its flight check and the bots' use of it are untouched.

## Gates
All at my head's src (lava.js of 378f5413, mitts.js of a7b624c3). **The Mac mini has returned nothing: JOB-92 (the whole gate, sent
19:46) and JOB-93 (net-spret, sent 19:56) had no result by 23:05, and the runner branch shows no result of anybody's since JOB-91 at
17:01.** I do not know why. So I ran the gates here, one Electron at a time, and some in plain node.

| gate | result | where |
|---|---|---|
| lava.js | 60/60 | Electron, `e-lava.log` |
| lava-spret, 30 Hz / 60 Hz | 24/24 / 24/24 | Electron `e-spret.log` / node `new60-after.log` |
| net-spret | 10/10, one run | Electron, `net-local2.log` |
| lava-leap, lava-notch | 3/3, 3/3 | **node only**, `n-leap.log`, `n-notch.log` |
| lava-audit, rules 14 to 43, 45, 46 | 9/9 | Electron, `e-au-rules.log` |
| lava-audit 44 low, high | 23/23, 25/25 | **node only**, `n-au-rules_44_*.log` |
| lava-audit 47 a, c, d; 47 b low, high | 2/2, 2/2 | **node only**, `n-au-rules_47_*.log` |
| lava-audit 47 b r30, r60; 47 b r90, f50; 47 e | 2/2 each | Electron, `e-au47b2.log`, `e-au47b3.log`, `e-au47e.log` |
| lava-bots specials, 60 Hz, 23 x 120: 0 lava deaths | 18/18, 16/16 | Electron, `e-sp1.log`, `e-sp2.log` (12 specials, the Ink Jet and Zipline among them) |
| the same, the other 11 | 16/16, 14/14 | **node only**, `n-sp3.log`, `n-sp4.log` |
| lava-karp | 10/10 | Electron, `e-karp.log` |
| mitts-flight, mitts-special | 2/2, 2/2 | Electron, `e-mflight.log`, `e-mspecial.log` |
| check-maps | caldera 1807 pieces, ok | `check-maps.txt` |

## Open
1. JOB-92 and JOB-93 are still in the queue. JOB-92 carries the first net-spret, whose Organ L marker lines fail by a fault of the
   TEST: it set the special off in the frame it teleported the kid, and the other screen's copy was still at the old place (8/10 here
   too, `S/net-local.log`). Expect those two FAILs in JOB-92; JOB-93 has the corrected test.
2. The gates marked "node only" have not run in Electron at this head.
3. The Ink Jet's hover height hangs on the take-off spot (`specials.js:1686`). That spot now rides, so a kid who set off from Organ L
   in the rise hovers up to 2.35 m higher over open lava, and lower in the fall. I left it; keeping it apart needs a hunk in specials.js.
4. A special set off in a hop over an ordinary floor still returns to the spot in the air and drops up to 2 m onto that floor, as on
   every stage (26 of 620 random returns; nobody died).
5. A spot in the region with its floor more than 2 m below is now "lost" even where that floor is dry, as ruling 20 says; the kid
   lands on the nearest dry node instead.
6. If the stage clock is corrected, or overtime cancels a move, during the 1.2 to 1.8 s flight, the height chosen at the launch can
   be a little off. Not tested.
7. The red cross is small and thin against the lava's orange at 13 m (see the pictures). Its look was outside this item.
8. A return with a real zip away and back was not run with a scripted player, only with the kid moved by the test.
