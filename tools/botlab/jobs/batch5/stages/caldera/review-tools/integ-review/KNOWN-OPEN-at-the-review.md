# Highmark Foundry: what is KNOWN and already ruled (do not report these again)
The lead's list at the release head 913db8a1. Each item is either accepted play, or carried to batch 6.
The rulings themselves are in `tools/botlab/jobs/batch5/stages/caldera/LEAD-NOTES.md` (rulings 16 to 53, from the
section "A6.12" on). If you find one of these again, say so in one line ("known: item n") and move on. If you find
that one of them is much WORSE at the head than the list says, that is a finding.

## Bubbles (src/game/bubbleHold.js; rulings 36 to 41, 45 to 48, 52, 53)
1. A MOVING kid (pressing, sliding round the bubble, walking) at a STATIC kerb or coping beside a sinking stone
   hangs beside it, up to 1.65 s / 0.80 m; one trial (race4~ from (23.576, 3.751), pressing, 60 Hz) has no floor
   within 3 m for 1.43 s. Older than A6.22.
2. A squid at a static step's face: 0.29 m.
3. A bubble's push from a kerb onto a stone in its last seconds.
4. Going under with a stone behind an enemy bubble is ACCEPTED PLAY (a kid held by a bubble sinks with its floor).
5. Two bubbles shaking a standing kid; a hopper hanging 1 s between a bubble and the crown at HIGH
   (bubble-push `hz=30;seed=332`).
6. The ring search in `aside()` is not bounded for spots that fit but are refused (1.37 ms in an artificial scene).
7. sink-p.js does not pair the bubble's bob between two trees; two single trials over the one-frame bound.
8. Bubbles easing kids off Halyard's piers; a rare third-screen bubble ghost and late-joiner bubbles online.
9. A wedged kid stays wedged (ruling 38).

## The boss's hand (src/boss/boss.js, bossBrain.js; rulings 17, 25 to 30, 42 to 44, 49)
10. The boss never bends OR shoves a roll or a dash off its floor. The PRICE is accepted: rolls started in the
    boss's hand near the lava are often shorter (median way 3.2 to 1.35 m); a player's own roll toward a lip while
    touching the boss slides along the lip; dry rolls near the lava are shortened too.
11. A roll along a SCALLOPED lip whose line crosses a bite of lava can be stopped beside the boss (4 of 855).
12. pushOk does not tell a dry drop from the lava (the Pour Floor's 0.6 m step).
13. One dash to and fro at a charging boss on seeds 6181 / 44801 / 44802; the boss turning to and fro 10 s (seed 90418).
14. A body deep in a TURNING boss has no way out in every frame; a kid shut in under the boss 4 s; airborne spells
    in the boss; the host sees a guest's kid inside the boss 1 to 2 s.
15. The boss pushes a body off a quay into the SEA on Kelpline / Calamari (ruling 17). The eased push's rare
    half-second cases. The boss's corner no-go spots; the boss pose (-20.63, -22.38).
16. Props throwing a kid that stands up; a Kelpline bot 9 s in the standing boss; Kelpline stuck bot at (12.8, 0, 8.4).

## The Dash Pellet's flight check for bots (src/game/kits/dash.js; rulings 25, 35, 50, 51)
17. The check assumes the boss keeps moving: where the boss's own pose rule stops it in mid-dash, a kept line
    lands 0.5 to 1.9 m off, dry.
18. Where the boss pushes a body another way than its nearest (`_otherWay`), the landing is misjudged (46 of 104
    over 0.5 m, worst 6 to 7 m, none in the lava; one newly taken dash 5.43 m off).
19. Dashes that run off an edge clear of the boss land up to 4.4 m from the check's landing, on every tree.
20. The run-out brake is not reckoned; three flights in one frame; `turned` is 0.866 (30 degrees) by choice.
21. `pushOk` is asked with the lava as it is now, not as it will be 0.2 s later.

## Special returns, super jump, the Mitts (src/game/lava.js, kits/mitts.js; rulings 20 to 24, 31 to 34)
22. A special set off in a hop returns to the spot in the air and drops about 2 m.
23. Overtime cancel / a stage-clock correction during a return flight is untested.
24. A leap charge started during a special. Slam special trials losing bots to blade hits.
25. A brain-driven P1 counts as a bot for the Mitts (every test match's P1 has a brain; ruling 19).
26. Roller / brush escape hop (ruling 16: lava-bots specials are judged under a ceiling, not 0).

## The lava and the bots
27. Bots stepping back onto doomed floor during the warning. A body inside a block falling through the island.
28. JOB-59's one unexplained lava death. Lava splats in tower-match / karp-match. `hz=30` tests are not real 30 fps.
29. The lookout trials show a few deaths of the trial's own walk into the lake (ruling 36: the north flat is an
    ordinary edge).

## Online
30. NEVER RUN on this code (owed to the Mac mini, which the user has paused): net-lava, net-boss.cjs, net-spret,
    net-bubble-roll, net-bubble-size, net-blower-team, net-sub-dash. "Not run online" is known; a finding here must
    be a concrete defect read out of the code (which line, which side, what the host and the guest each do).
31. A new host's object counter (`registry.js:135`); ink after time-up; splat order under latency.

## Looks, other stages, tools
32. Hornito outline; scoria-tip facets; terrace notch near (5.8, 2.4, -28.5); square tabs at rounded corners; sky
    slits on other stages; joint strips' 1.8 s load cost; aquarium.bazookarp lightmap; Bluestone minors and three
    frame hitches; Halyard's ramp 25.7 degrees (check-maps exit 1); Zipline / Cutlass test-P1 hole.
33. match.cjs prints push frames in its stuck line; bazookarp-rules L8 S52; boss-check "it roams" / "home ground"
    on Kelpline / Treehills.
