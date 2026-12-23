# A6.23: a bot's dash check knows what the boss's hand does to its line (builder's report, Opus, 2026-12-24)

**The mend is built and the proof of item 4 holds; no fallback.** Branch `b5-caldera-a6-16`. "Before" is 7a51ea1a, "after" is 54f5f0b3 (the only game commit: `src/game/kits/dash.js`, +7 lines).
`src/boss/boss.js` is not touched. Plain node unless it says Electron.
Logs: `/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-23/log/` (`-b` before, `-a` after); probes: `review-tools/a6-23/`.

**One limit stays, and it is older than A6.21:** where the boss cannot use its nearest way out and pushes the body another way, the check still misjudges the landing, by up to 7 m (section 5, 1). None of those ended in the lava.

## 1. Reproduced: the lead's reading holds
7a51ea1a: 2/3, worst 0.77. 4475e80d: 3/3, worst 0.45. Of the 163 dashes taken, `_keepLine` changed the line of six, each once, in the dash's first frame, and only turned it (none cut).
Those six are all the dashes past the body that got worse.

| start | direction dashed | check said | came down | the hand's turn | off by | after the mend |
|---|---|---|---|---|---|---|
| (-2.03, -14.51) | (-0.71, 0.70), asked (-0.97, 0.26) | (-5.78, -10.56) | (-5.01, -10.54) | 7.5° | 0.77 | 0.45 |
| (-2.03, -14.51) | (-0.71, 0.71) | (-5.77, -10.55) | (-5.00, -10.53) | 7.5° | 0.77 | 0.45 |
| (0.63, -19.11) | (1, 0) | (7.25, -19.11) | (4.51, -17.15) | 30° | 3.37 | 0.45 |
| (0.63, -19.11) | (0.97, -0.26) | (7.17, -20.85) | (4.44, -21.77) | 22.5° | 2.89 | 0.45 |
| (0.63, -19.11) | (0.87, 0.5) | (6.97, -15.45) | (4.58, -16.16) | 7.5° | 2.50 | 0.45 |
| (0.63, -19.11) | (0.87, -0.5) | (5.80, -22.04) | (4.67, -22.05) | 7.5° | 1.13 | 0.45 |

The last four never showed in the row: the check thought they ran off the causeway's side (`off`), and the row leaves such dashes out. So the fault was larger than 0.77 m.

Six other dashes of the ring are 0.6 to 2.1 m off, on 4475e80d and after the mend too. They run off an edge and the boss never touches them. That is not this fault; I did not look for its cause.

## 2. The mend
After its own push step the check calls the boss's `_keepLine` itself, with a stand-in body: the flown spot, on the ground or not, and what the dash still carries. The line that comes back is the one it flies on.

- **One code, not two.** `lineLeft` and the stage's `pushOk` only read a body's spot, `grounded`, `form` and dash clock, so the stand-in has just those. No bot is moved for the call, and `boss.js` needed no change.
- **The boss's result.** Its file is the same, so its arithmetic is too; the runs in section 4 confirm it.
- **When the hand has the body.** In the frames `bossPush` answers, while the dash still runs after the frame. In the dash's last frame the boss sees no line either.
- **The cut.** A cut line is a direction shorter than 1. The check's speed is direction × `way()`, so the rest of the way and the run-out shrink with it. `turned` then refuses what gets under half its way.
- **Stages without pushOk.** `_keepLine` was asked 0 times on Calamari, Treehills, Kelpline and Bluestone, by the boss and the check together.
- **Not modelled.** The boss lets a body in the air over no floor be; the check still pushes it, and refuses it there as wet. I left it that way because it errs on the safe side.

**The cost** of one check, ms (`askcost.mjs`: least of 15 tries an ask, the Mac at load about 7; two runs a tree agree within 0.02 in the mean)

| pose | | before: mean / p95 / max | after: mean / p95 / max |
|---|---|---|---|
| causeway | beside the boss | 0.20 / 0.35 / 0.60 | 0.28 / 0.59 / 0.73 |
| crown's lip | beside the boss | 0.30 / 0.43 / 0.57 | 0.40 / 0.66 / 0.90 |
| both | clear of it | 0.25 and 0.33 mean | 0.27 and 0.34 mean |

So about 0.1 ms more beside the boss. A bot asks at most three times in a frame.

## 3. The test (`tests/sub-dash.js`, `boss`)
- The ring's row passes with its 0.5 m bound unchanged.
- **New row:** the same ring with the boss by the crown's lip, at (-3.75, -0.25), yaw 0.42. Every dash whose line the hand turned or cut must come to within 0.5 m of the check's landing.
  They are told apart by what `_keepLine` did, and dashes the check thinks run off an edge count too. It also wants at least 15 such dashes, 3 of them cut.
- 7a51ea1a's files: **2/4**. After: **4/4**, in node and in Electron with the same numbers.

| | causeway, before | after | crown's lip, before | after |
|---|---|---|---|---|
| asked / took / met | 265 / 163 / 79 | 265 / 163 / 83 | 288 / 229 / 62 | 288 / 205 / 90 |
| line turned or cut (of these cut) | 6 (0) | 6 (0) | 53 (32) | 28 (9) |
| worst of these | 3.37 m | 0.45 m | 5.01 m | 0.45 m |
| refused: turned / wet / held / the level line | 34 / 16 / 22 / 30 | 50 / 1 / 21 / 30 | 26 / 2 / 0 / 31 | 52 / 0 / 0 / 31 |

- **Causeway:** no more are refused than before. `met` rises by the four dashes that were thought to run off the side. 15 refusals change their reason from wet to turned, one from held to turned.
- **Crown's lip:** 24 more are refused, as turned over 30° or stopped short of half their way.
- (The reason is that of the last of the three lines the bot tried.)
- The pose was chosen so that the boss uses its nearest way for every dash whose line it changes there. The row does not cover the limit in section 5, 1.

**A wider look** (`mkring.py`, `sumr.py`: the ring at 45 random poses, 15 of them with the boss walking at 3.8 m/s; 12,864 asks a tree)

| dashes taken | before: over 0.5 m | after: over 0.5 m |
|---|---|---|
| line changed, the boss on its nearest way | 966 of 978 | **0 of 708** |
| line changed, the boss on another way | 214 of 216 | 85 of 125 |
| in hand, line not changed, nearest way | 1 of 3252 | 1 of 3244 |
| in hand, line not changed, another way | 126 of 292 | 122 of 288 |
| ended in the lava | 0 of 9444 | 0 of 9140 |

## 4. Proof

**The boss is the same.** Every run hashed in every frame (the boss's place and heading; the body's place, speed, line and way), 0 lines differ:

| set | lines compared |
|---|---|
| mine0 44105; 44106 (charge, N=700) | 8363; 2158 |
| mine 44102; 44103 | 8354; 8379 |
| rv 62211; 62213 (N=60 each) | 10590; 10605 |
| far (N=90) | 1080 |

(In the mine and rv sets a line is one run or one printed press, so a press can give several.) boss-push `only=rolls` 7/7, default parts 39/39. bosslava-trace 14/14 on seeds 72101, 72102 and 72106 (twins with dash), its cost rows among them.

**No Dash Pellet, or no pushOk, no change.** Per-frame hash of a whole match, identical: caldera 62405 (twins, burst) and 62406 (default weapons, bomb); calamari 62401, treehills 62402, kelpline 62403, bluestone 62404 with dash.

**The bots** (`dashm.mjs`, SUB=dash MODE=boss, the 17 matches added up: seeds 24, 31, 39, 119; blade 4, 21, 42; mine 92301 to 92308, blade 92309, 92310)

| | before | after |
|---|---|---|
| squad lava deaths | 0 | 0 |
| ground dashes asked / taken | 832 / 622 | 832 / 622 |
| air dashes asked / taken | 79 / 70 | 81 / 72 |
| downs by the boss | 109 | 109 |

Sixteen of the 17 give the same counts on both trees; only blade 92310 differs (air 6 / 6, then 8 / 8). **So the fault is rare in real play.** To see that the check really runs there I counted in 14 matches
(`inmatch.mjs`: seeds 24, 21 and 93001 to 93012): after the mend it asked `_keepLine` 288 times and the line changed 22 times. One dash with a changed line was flown before (3.71 m off), none after. Lava deaths 0 and 0.

**Directed**, `dashground.mjs` SEED=11, 2000 dashes at the living boss and off edges: none dies after a yes, on either tree. Landings past the body over 0.5 m off: 39 of 296, then 15 of 297.

**Turf War on caldera**, sub-dash.js: the same verdict on every row of every section the node harness gets through, before and after. Many rows fail there on both trees, because the sections are built for testbox;
`dir`, `limits`, and the whole-file run stop in the harness, and `hud` I did not run on its own. It shows no change, not a pass. A Turf match (seed 5, dash): the same counts.

**Electron on this Mac**, one run each, no console errors: sub-dash `boss` 4/4; boss-push `only=rolls` 7/7.

## 5. Open
1. **What the check still does not know: the boss's other ways** (A6.16's open point 2). `bossPush` takes the nearest way out only. Where that is refused (missing floor, a wall), `_pushOne` picks another by `_otherWay`,
   and the body ends elsewhere: 207 of 413 such dashes in the wide look are over 0.5 m off, the worst about 7 m, none in the lava. Scene: boss (2.25, 0.75), yaw 6.16, body (2.45, 3.93), dash (0.87, -0.5): said (4.77, 0.27),
   came (4.69, 1.83), way 2 in its first frames. For batch 6: let the check ask `_pushOne` itself with the stand-in. That needs the boss's place as an argument, so it is a change to `boss.js`.
2. Dashes that run off an edge clear of the boss: 0.6 to 2.45 m off for some of them (section 1), on every tree.
3. `pushOk` is asked with the lava as it is now, not as it will be up to 0.2 s later. The check's own look at the floor is still 1.5 s ahead.
4. No online run was made. No record changed.

## 6. Owed to the Mac mini (nothing queued)
Added to section 4 of LEAD-REPORT-A6-21.md; from the repo root at this branch's head. The first three were already owed by ruling 35.
```
MAP=testbox MODE=turf WATCHDOG=900000 PAGE=tools/botlab/tests/sub-dash.js tools/botlab/run.sh tools/botlab/page.cjs
MAP=caldera MODE=boss WATCHDOG=900000 PAGE=tools/botlab/tests/sub-dash.js PAGE_ARGS=boss tools/botlab/run.sh tools/botlab/page.cjs
CLIENTS=2 Q0=autopilot Q1=autopilot NET=tools/botlab/tests/net-sub-dash.cjs WATCHDOG=900000 tools/botlab/run.sh tools/botlab/netpage.cjs
(cd tools/botlab/jobs/batch5/stages/caldera/review-tools/a6-23 && ROOT=$(git rev-parse --show-toplevel) node --import ../node/hook.mjs askcost.mjs)
```

## Commits
54f5f0b3 (`dash.js`), 6fe39bc9 (`sub-dash.js`), then the probes with this report.
