#!/bin/bash
# kind: tests
# after: JOB-43
# timeout: 8
# [b5-bluestone] JOB-44 = the lead's BEHAVIOUR record at b5-caldera-art 7a271ff2 (pinned), part B: the bots by the lava
# (stepped). Report only: nothing is fixed. lava-bots-sum2.cjs sums up each lava-bots log (every death with its 'why'
# and the trail's last second; mitts leaps taken / refused, overlapping, "thrown" with each one; specials landings; zips).
#   B1. lava-bots only=ledges,stones,edges,shelf,swim,faces,mitts (20 trials) x5 at 30 Hz, x2 at hz=60
#   B2. only=specials (23 specials x 20 trials, 30 Hz), in three groups of SPECIAL_ORDER (sp=a/b/...) side by side
#   B3. only=zips x3 at 30 Hz, x1 at hz=60; only=spown x1
#   B4. tests/lava-spret.js x2 at 30 Hz, x1 at hz=60
#   B5. lava.js x3; lava-audit in its parts (rules 14-46; 44 LOW; 44 HIGH; 47 a,c,d,e; 47 b at low+high, r30+r60, f50,
#       r90); lava-karp (bazookarp); lava-match turf (180 s) and zones
# 2 at a time (16 GB: three caldera sims beside a 5.4 GB VM that is not ours swap, JOB-43); WATCHDOG generous.
set -u
J="$JOB_OUT"; RP="$PWD"; mkdir -p "$J/t"
R=tools/botlab/run.sh; TS=tools/botlab/tests
cp "$RP/tools/botlab/jobs/batch5/bluestone/lava-bots-sum2.cjs" "$J/"
git cat-file -e '7a271ff2^{commit}' 2>/dev/null || git fetch -q origin b5-caldera-art
L() { sysctl -n vm.loadavg | awk '{print $2}'; }
TOP() { ps -Ao pcpu,comm -r | sed -n '2,5p' | awk '{c=$1; $1=""; n=split($0,a,"/"); printf "%s%% %s; ", c, a[n]}'; }
BLK() { echo; echo "======== $1   [1-min load before: $(L) | top CPU: $(TOP)] $(date +%H:%M)"; }
res() { echo "$(grep -E '^RESULT|^WATCHDOG|HARNESS ERR' "$1" | tr '\n' ' ') $(grep -c '^FAIL' "$1") FAIL"; }
X() { rm -rf "$2"; mkdir -p "$2"; git -C "$RP" archive "$1" | tar -x -C "$2"; ln -s "$RP/node_modules" "$2/node_modules"; }
slot() { while [ "$(jobs -rp | wc -l)" -ge 2 ]; do sleep 2; done; }
# lb <name> <PAGE_ARGS> <watchdog ms>: one lava-bots run in the background, its wall time to <name>.wall
lb() { local n=$1 a=$2 w=$3; ( t0=$(date +%s); lb0=$(L); env MAP=caldera MODE=turf PAGE=$TS/lava-bots.js PAGE_ARGS="$a" WATCHDOG=$w $R tools/botlab/page.cjs > "$J/t/$n.log" 2>&1
  echo "load before $lb0, wall $(( $(date +%s) - t0 )) s, PAGE_ARGS $a" > "$J/t/$n.wall" ) & }
sum() { for n in "$@"; do echo "== $n ($(cat "$J/t/$n.wall" 2>/dev/null))"; node "$J/lava-bots-sum2.cjs" "$J/t/$n.log"; done; }
pgw() { local n=$1 w=$2; shift 2; ( t0=$(date +%s); lb0=$(L); env "$@" WATCHDOG=$w $R tools/botlab/page.cjs > "$J/t/$n.log" 2>&1; echo "load before $lb0, wall $(( $(date +%s) - t0 )) s" > "$J/t/$n.wall" ) & }
echo "### BEHAVIOUR record part B (JOB-44) load $(sysctl -n vm.loadavg) | b5-caldera-art 7a271ff2 (pinned) | $(date '+%F %H:%M')"
M="$J/m-7a"; X 7a271ff2 "$M"; cd "$M" || exit 1

# ---------------------------------------------------------------- B1. the full set
BLK "B1. lava-bots only=ledges,stones,edges,shelf,swim,faces,mitts x5 at 30 Hz, x2 at hz=60, 2 at a time"
FULL='only=ledges,stones,edges,shelf,swim,faces,mitts'
for k in 1 2 3 4 5; do slot; lb lb30-$k "$FULL" 10800000; done
for k in 1 2; do slot; lb lb60-$k "$FULL;hz=60" 14400000; done; wait
sum lb30-1 lb30-2 lb30-3 lb30-4 lb30-5 lb60-1 lb60-2
echo "== B1 per run [RESULT | gate escape / fight (allowed) of bot-trials | swim max | mitts leaps taken, refused | thrown]:"
for n in lb30-1 lb30-2 lb30-3 lb30-4 lb30-5 lb60-1 lb60-2; do node -e '
const L = require("fs").readFileSync(process.argv[1], "utf8").split("\n"), n = process.argv[2];
const g = (re) => { const l = L.find((x) => re.test(x)); if (!l) return null; try { return JSON.parse(l.slice(l.indexOf("  {") + 2)); } catch (e) { return null; } };
const r = (L.find((l) => /^RESULT|^WATCHDOG|HARNESS ERR/.test(l)) || "(no RESULT)").trim(), G = g(/^(PASS|FAIL) the gate:/) || {}, S = g(/^(PASS|FAIL) swim: no swim/) || {}, Mt = g(/^(PASS|FAIL) mitts: leaps taken/) || {}, Th = g(/^(PASS|FAIL) mitts: a body thrown/) || {};
const D = Mt.decisions || {}, ref = ["refUnder", "refLand", "refRun", "refSlide", "refNone", "relRef"].reduce((s, k) => s + (D[k] || 0), 0);
console.log(`   ${n}: ${r} | escape ${G.esc} / fight ${G.fight} (allowed ${Math.ceil((G.botTrials || 0) / 360)}) of ${G.botTrials} | swim ${S.maxSwimNearLava} m/s | leaps ${Mt.taken}, refused ${ref} of ${D.checked} | thrown ${Th.n}`);' "$J/t/$n.log" $n; done

# ---------------------------------------------------------------- B2. specials
BLK "B2. lava-bots only=specials, 20 trials, 30 Hz: SPECIAL_ORDER in three groups, 2 at a time"
G1='slam/storm/barrage/barrage_sticky/barrage_burst/barrage_seeker/barrage_mist/bubbler'
G2='sonar/strike/zooka/wail/kraken/blower/jetpack/stamp'
G3='booyah/zipcaster/crab/surf/drainbow/barrage_waddle/barrage_mystery'
slot; lb sp-1 "only=specials;trials=20;sp=$G1" 10800000; slot; lb sp-2 "only=specials;trials=20;sp=$G2" 10800000; slot; lb sp-3 "only=specials;trials=20;sp=$G3" 10800000; wait
sum sp-1 sp-2 sp-3

# ---------------------------------------------------------------- B3. zips, spown
BLK "B3. only=zips x3 at 30 Hz, x1 at hz=60; only=spown x1 (20 trials)"
for k in 1 2 3; do slot; lb zips30-$k 'only=zips;trials=20' 7200000; done
slot; lb zips60-1 'only=zips;trials=20;hz=60' 10800000
slot; lb spown-1 'only=spown;trials=20' 7200000; wait
sum zips30-1 zips30-2 zips30-3 zips60-1 spown-1

# ---------------------------------------------------------------- B4. the kid's page check
BLK "B4. lava-spret.js x2 at 30 Hz, x1 at hz=60"
slot; pgw kid30-1 3600000 MAP=caldera MODE=turf PAGE=$TS/lava-spret.js
slot; pgw kid30-2 3600000 MAP=caldera MODE=turf PAGE=$TS/lava-spret.js
slot; pgw kid60-1 3600000 MAP=caldera MODE=turf PAGE=$TS/lava-spret.js PAGE_ARGS='hz=60'; wait
for n in kid30-1 kid30-2 kid60-1; do f="$J/t/$n.log"; echo "== $n ($(cat "$J/t/$n.wall")): $(res "$f")"; grep -E '^(PASS|FAIL) ' "$f" | cut -c1-900 | sed 's/^/   /'; done

# ---------------------------------------------------------------- B5. the lava's own tests
BLK "B5. lava.js x3; lava-audit in parts; lava-karp; lava-match turf and zones, 2 at a time"
for k in 1 2 3; do slot; pgw lava-$k 3600000 MAP=caldera MODE=turf PAGE=$TS/lava.js; done
slot; pgw la-r14-46 10800000 MAP=caldera MODE=turf PAGE=$TS/lava-audit.js PAGE_ARGS='rules=14,21,22,25,38,42,45,46'
slot; pgw la-44low 10800000 MAP=caldera MODE=turf PAGE=$TS/lava-audit.js PAGE_ARGS='rules=44;lv=low'
slot; pgw la-44high 10800000 MAP=caldera MODE=turf PAGE=$TS/lava-audit.js PAGE_ARGS='rules=44;lv=high'
slot; pgw la-47acde 10800000 MAP=caldera MODE=turf PAGE=$TS/lava-audit.js PAGE_ARGS='rules=47;r47=a,c,d,e'
slot; pgw la-47b-lowhigh 10800000 MAP=caldera MODE=turf PAGE=$TS/lava-audit.js PAGE_ARGS='rules=47;r47=b;r47lv=low,high'
slot; pgw la-47b-r30r60 10800000 MAP=caldera MODE=turf PAGE=$TS/lava-audit.js PAGE_ARGS='rules=47;r47=b;r47lv=r30,r60'
slot; pgw la-47b-f50 10800000 MAP=caldera MODE=turf PAGE=$TS/lava-audit.js PAGE_ARGS='rules=47;r47=b;r47lv=f50'
slot; pgw la-47b-r90 10800000 MAP=caldera MODE=turf PAGE=$TS/lava-audit.js PAGE_ARGS='rules=47;r47=b;r47lv=r90'
slot; pgw lava-karp 3600000 MAP=caldera MODE=bazookarp PAGE=$TS/lava-karp.js
slot; pgw lmatch-turf 3600000 MAP=caldera MODE=turf PAGE=$TS/lava-match.js PAGE_ARGS='mode=turf;secs=180'
slot; pgw lmatch-zones 3600000 MAP=caldera MODE=zones PAGE=$TS/lava-match.js PAGE_ARGS='mode=zones'; wait
for n in lava-1 lava-2 lava-3; do f="$J/t/$n.log"; echo "== $n ($(cat "$J/t/$n.wall")): $(res "$f")"; grep -E '^FAIL ' "$f" | cut -c1-500 | sed 's/^/   /'; done
for n in la-r14-46 la-44low la-44high la-47acde la-47b-lowhigh la-47b-r30r60 la-47b-f50 la-47b-r90; do f="$J/t/$n.log"; echo "== $n ($(cat "$J/t/$n.wall")): $(res "$f")"; grep -E '^(PASS|FAIL) ' "$f" | cut -c1-420 | sed 's/^/   /'; done
for n in lava-karp lmatch-turf lmatch-zones; do f="$J/t/$n.log"; echo "== $n ($(cat "$J/t/$n.wall")): $(res "$f")"; grep -E '^(PASS|FAIL) ' "$f" | cut -c1-600 | sed 's/^/   /'; done

cd "$RP"; rm -rf "$M"
echo; echo "### done load $(sysctl -n vm.loadavg) | top CPU: $(TOP)| $(date +%H:%M)"
