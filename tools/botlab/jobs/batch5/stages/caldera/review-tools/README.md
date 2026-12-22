# The independent reviewer's probes (copied by the lead, 2026-10-26)
These are the measures the reviews are judged by. Run them the way the review JSON's evidence says (page tests through
tools/botlab/run.sh with PRE= / PAGE= as each file's header states) and quote their numbers in the report — the builder's own
counts are not comparable unless they come from these files. probe-bare.js: the bare-piece count on review 1's 812-piece basis.
probe-props*.js: loose / ghost dressing on walkable floors and in lava. probe-cover.js (if present): paintable floor area
coplanar with or covered by dressing, and paintable wall area under opaque skins. inkmetric.py + ink-pre.js: the share of
background pixels at least as saturated as the ink, lower two thirds of the frame. tile.py: contact sheets.

A6.9, the slits through the floor (from the looks recheck of review 6): slit-cpu.mjs measures them on the level mesh in Node (with the joint
strips of src/fx/floorJoints.js; BARE=1 without, DEEP=1 also slits that show a lower surface); slits.js the same on screen, dressing included
(page test), slits-shots-gap.json / slits-hgap.json its close cameras (Highmark, Halyard).
joints-check.mjs: no strip stands out of the blocks or lies in a drawn top. blocks-dump.mjs + slit-colour.py: over a sweep's shots, the
pixels of sky colour (or lava glow) inside a floor, per view (gate: no view over 250).
slits-shots-under.json: the causeways from below and from the lake; slits-shots-ridge.json: the Ridge's cracks and the Rim Head (VIEWS= for stage-sweep.cjs).
A6.10: upright-holes.mjs: the upright joints a player can see through, in Node (ROCK: a side that is not drawn; FOOT: under a strip that ends over its block's foot).
A6.11: joints-check.mjs also holds LEAD-NOTES ruling 15: no point of a strip part stands more than 1 mm above or outside the mesh buildGeometry draws (worst offender per kind of piece).
