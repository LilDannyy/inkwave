# A6.16 — Highmark Foundry: a bot's Dash Pellet is checked along the line it really flies — builder report (Opus, 2026-12-24)

Worktree `/Users/danielosling/Desktop/1/st-b5-caldera-dash`, branch `b5-caldera-a6-16` (pushed to `fork`), from 938f088a.
Under `src/` only `src/game/kits/dash.js` changes (46 lines added, 10 changed or removed). Item 1: ebd1987a. Item 3: cc3743a3. Item 2: 3d64d83d. The tests came after them, in their own commit.
Scratch: `/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-16/`: trees `base` (938f088a) and `v2` (dash.js as at the head), `runs/` one file a match, `logs/`.

**Result: 0 squad deaths in the lava after a dash in 300 Boss matches, 9 before, on the same seeds. The bots dash about as often and the fight comes out the same.**

## 1. What changed (`src/game/kits/dash.js`)
1. **A ground dash that leaves its floor** (`landing` :496, `airLanding` :507). The old look along the level line still comes first. Then the dash is flown from the ground too, with 0.75 m of its run-out.
   - If it keeps to its floor and clear of the boss, the old answer stands.
   - If it runs off an edge, it is flown to where it comes down and asked what an air dash is asked.
2. **The boss's body** (`bossPush` :562, called at :545; `turned` :573). **I chose to fly the dash as the boss turns it, not to refuse every line that meets the body.**
   - Why: the rule can be reckoned. The code asks the boss's own `_wayOut` and `_pushV` and reads only its position, `vel`, `turn` and charge (`chargeDist`). In the test on the causeway, dashes past a standing boss ended where reckoned, apart from the run-out's brake (0.45 m, left out on purpose).
   - It is refused where the turned way goes wet, where the push would shove the body off its floor, where it is turned by more than 30° from the way asked (the leeway a dodge already had), or where it gets less than half its length.
   - `botAct` then tries its other two lines as before.
   - Without a boss, `B` is null and `bossPush` is never called.
3. **Off-limits roofs** (:535). A dash that would come down on one is refused. I did not judge it at the roof's way off: `_roofExit` reads the actor's own position and slide state, so asking it about another place would mean moving the body.

## 2. Proof
"Before" is 938f088a, "after" is this round, on the same seeds in plain node.

**a. The named seeds** (`runs/named-base`, `runs/named-v1`; v1 differs from the head only by a guard for the boss's first frame)

| seed | death at 938f088a | cause | after |
|---|---|---|---|
| 24 Kelp, 31 Fizz, 39 Marlo | yes | A: the boss turned or pushed the dash | gone |
| blade 4 Moxie, 21 Tako, 42 Marlo | yes | A | gone |
| 71403 Tako | yes | A | gone; also a fixed case in the test |
| 119 Squiddo | yes | B: ran off an edge, no push | gone; the same dash asked again at its spot is refused (`spots.mjs`) |
| 2, blade 41, mitts 115 | **no death at 938f088a** | they died at the older 458cba1b; the matches play out otherwise now | none |

**b. Boss Battle on caldera, the whole squad on the Dash Pellet**

| | builder's 120 | builder's 60, blade | my 120 (81007 to 81840, step 7) |
|---|---|---|---|
| squad lava deaths | 4, then **0** | 3, then **0** | 2, then **0** (81084 Moxie, twins: A; 81091 Kelp, blade: B) |
| ground dashes asked / taken | 5616 / 3975, then 5802 / 3965 | 3553 / 2594, then 3687 / 2552 | 5360 / 3840, then 5330 / 3719 |
| air dashes asked / taken | 575 / 478, then 610 / 502 | 425 / 369, then 448 / 380 | 550 / 466, then 530 / 435 |
| squad downs by the boss | 818, then 790 | 228, then 233 | 823, then 819 |
| of these slam + charge + frenzy | 123, then 111 | 13, then 21 | 115, then 101 |
| boss health at the end | 12.9 %, then 11.9 % | 51.9 %, then 52.7 % | 13.8 %, then 13.8 % |

- Refused is asked less taken. Ground dashes taken: 10409, then 10236 (-1.7 %). Downs: 1869, then 1842. Slam + charge + frenzy: 251, then 233.
- With the blade alone these three go from 13 to 21. They are few; over all 300 matches they fall.

**Asks whose answer changed.** In the new tree every ground ask was put to 938f088a's check too.

| | lines the old check takes | refused now, by the boss's body | refused now, off an edge (wet, or a roof) | kept to its floor, clear of the boss: changed | old no, new yes |
|---|---|---|---|---|---|
| 300 Boss, caldera | 11020 | 700 (turned over 30° or stopped 525, wet 122, shoved off its floor 53) and 1 roof | 85 (77 wet, 8 roof) | **0** | **0** |
| 40 Turf War, caldera | 449 | 0 | 13 (10 wet, 3 roof) | **0** | **0** |
| 20 Turf War, Halyard | 165 | 0 | 1 (wet) | **0** | **0** |

- In the 300 Boss matches 300 asks found no line where the old check had one. In 136 the bot took another of its three lines instead.

**c. Turf War, no boss** (the Dash Pellet in every loadout). Deaths in lava or sea after a dash (`DASH_STATS.seaAfter`): 0 before, 0 after.

| | ground taken | air taken |
|---|---|---|
| caldera, 40 | 461 of 918, then 436 of 908 | 141, then 142 |
| Halyard, 20 | 159 of 487, then 164 of 492 | 17, then 17 |

**d. The other boss stages, 20 matches each.** Deaths in the water after a dash: 0 before and after on all three.

| | ground taken | all water deaths | downs by the boss |
|---|---|---|---|
| calamari | 885, then 851 | 1, then 1 | 160, then 157 |
| treehills | 1171, then 1189 | 0, then 0 | 127, then 154 |
| treehills, 20 more seeds (21 to 40) | 1182, then 1208 | 0, then 0 | 154, then 142 |
| kelpline | 1390, then 1397 | 4, then 3 | 189, then 189 |

- Treehills' first set looked worse, so I ran 20 more seeds: 281, then 296 over the 40 (+5 %).

**e. A real player**, `dashp.mjs`, 60 presses each in Turf and Boss: the output with its per-frame hash is the same byte for byte (`runs/player-*`).

**f. Directed runs**
- Air, `dashfly.mjs`, 3000 throws: 19 die, all 19 refused, none dies after a yes. It also refuses 415 that would have lived (197 in A6.13's run); I put the rise down to the roof rule but did not split it out.
- Ground, `dashground.mjs` (new), 4000 dashes at the living boss's flank and off edges, all taken by the old check: 21 die, all 21 refused, none dies after a yes (`logs/dg1.txt`, `dg2.txt`, `dg-v2-11.txt`).

**g. Tests**, `tests/sub-dash.js`, two new sections
- `ground` (testbox): refused where the dash flies past the step below, taken on a longer step, and it comes down where the check said.
- `boss` (caldera, Boss Battle, `PAGE_ARGS=boss`): seed 71403's dash is not taken, and of 265 asks all round the boss 163 are taken and none ends wet.
- **Electron:** the whole file 50/50 (49 + 1); `boss` 3/3; no console errors. On 938f088a's dash.js `ground` fails in Electron (1/2) and `boss` fails in node (1/3).
- check-maps: caldera 1807 pieces, ok.

## 3. Open
1. **Refusing "turned over 30°" is a choice, not a safety need.** It is 525 of the 700 refusals by the boss's body, and in the directed runs none of the dashes refused for that died. It follows your line that no bot is sent where it did not ask to go. Loosening it is one number in `turned`.
2. The push is reckoned by its nearest way out only. Where the boss must take another way (a wall, or no floor), the body ends elsewhere: in the 300 matches 12 of 499 dashes past the boss were over 1.2 m off (some of that is the bot's own steering), the worst 5.6 m. None ended wet.
3. The flight is reckoned with the stick let go. A bot that steers in the air after running off an edge lands elsewhere, and its own air guard answers there. No death seen.
4. The spawn barrier is still not reckoned, as the review advised.
5. One reckoned flight cost 1.3 ms in node with this Mac heavily loaded (load about 60); not measured on a quiet machine. It runs only on asks the old check takes, at most three at a time.
6. I read the online side only: a guest that takes over a bot reads the same boss fields. No online run was made.

## 4. Mac mini
Nothing is owed. JOB-105 to 107 were queued before the pause; I withdrew them before they ran and made the same runs here in node. The runs took far longer than your two hours: about four and a half.
