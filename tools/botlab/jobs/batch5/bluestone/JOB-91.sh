#!/bin/bash
# kind: tests
# timeout: 4
# [b5-bluestone] JOB-91 (the lead): the RATES of JOB-90's three findings, tree against tree. M2 = 458cba1b (b5-caldera-final: the looks +
# the bubbles + the boss branch), M1 = 32a1e04d (b5-caldera-art: the same without the boss branch), OLD = acadd191 (where the boss
# branch was cut). 1. lava-bots 'edges' x5 at M2 and x5 at M1 (JOB-90: one escape death at M2). 2. probe-bosscamp x10 at M2 and x10
# at M1 (JOB-90 bc-5: the boss idle 57 s). 3. Boss matches on kelpline x8 at M2 and x8 at OLD: squad deaths in the water (JOB-90: Zest).
NAME="JOB-91 (the rates of JOB-90's findings)"; M2=458cba1b; M1=32a1e04d; OLD=acadd191
set -u
J="$JOB_OUT"; RP="$PWD"; mkdir -p "$J/t"
R=tools/botlab/run.sh; TS=tools/botlab/tests; RT=tools/botlab/jobs/batch5/stages/caldera/review-tools
for b in b5-caldera-final b5-caldera-art b5-caldera-boss2; do git fetch -q origin $b; done
for h in $M2 $M1 $OLD; do git cat-file -e "$h^{commit}" 2>/dev/null || { echo "### $h is not here after the fetches: nothing run"; exit 1; }; done
L() { sysctl -n vm.loadavg | awk '{print $2}'; }
BLK() { echo; echo "======== $1   [load $(L)] $(date +%H:%M)"; }
X() { rm -rf "$2"; mkdir -p "$2"; git -C "$RP" archive "$1" | tar -x -C "$2"; ln -s "$RP/node_modules" "$2/node_modules"; }
slot() { while [ "$(jobs -rp | wc -l)" -ge 2 ]; do sleep 2; done; }
pg() { local n=$1; shift; env "$@" $R tools/botlab/page.cjs > "$J/t/$n.log" 2>&1; }
show() { for n in "$@"; do echo "== $n: $(grep -E '^RESULT|^WATCHDOG|HARNESS ERR|MAP MISMATCH|Error' "$J/t/$n.log" | head -3 | tr '\n' ' ') $(grep -E '^console errors' "$J/t/$n.log")"; grep -hE '^FAIL' "$J/t/$n.log" | cut -c1-700; done; }
echo "### $NAME load $(sysctl -n vm.loadavg) | M2 $M2, M1 $M1, OLD $OLD | $(date '+%F %H:%M')"
X $M2 "$J/m2"; X $M1 "$J/m1"; X $OLD "$J/old"
BLK "1. lava-bots only=edges, hz=30: x5 at M2, x5 at M1 (alternated)"
N=""; for k in 1 2 3 4 5; do for v in m2 m1; do slot; ( cd "$J/$v" && pg lb-$v-$k MAP=caldera MODE=turf PAGE=$TS/lava-bots.js "PAGE_ARGS=only=edges;hz=30" WATCHDOG=3600000 ) & N="$N lb-$v-$k"; done; done; wait
show $N
BLK "2. probe-bosscamp: x10 at M2, x10 at M1 (alternated; M1 has the boss code of before round A6.3 with the art branch's geometry)"
N=""; for k in 1 2 3 4 5 6 7 8 9 10; do for v in m2 m1; do slot; ( cd "$J/$v" && pg bc-$v-$k MAP=caldera MODE=boss PAGE=$RT/probe-bosscamp.js WATCHDOG=2400000 ) & N="$N bc-$v-$k"; done; done; wait
show $N
BLK "3. Boss matches on kelpline, SECS=180 DIAG=1: x8 at M2 (who died in the water, with the trail), x8 at OLD (the count only)"
( cd "$J/m2" && python3 $RT/match-lava.py tools/botlab/match.cjs )
for k in 1 2 3 4 5 6 7 8; do for v in m2 old; do slot; ( cd "$J/$v" && env MAP=kelpline MODE=boss SECS=180 DIAG=1 $R tools/botlab/match.cjs > "$J/t/mk-$v-$k.log" 2>&1 ) & done; done; wait
for v in m2 old; do for k in 1 2 3 4 5 6 7 8; do f="$J/t/mk-$v-$k.log"; echo "== mk-$v-$k: $(grep -E '^== |^WATCHDOG|HARNESS|MAP MISMATCH' "$f" | tr '\n' ' ' | cut -c1-200)"; grep -E 'splats [0-9]+ \(water|STUCK episodes' "$f" | cut -c1-260; grep -oE 'DEATH (water|sea|lava) .{0,2600}' "$f" | cut -c1-2600; done; done
echo "-- water deaths: M2 $(cat "$J"/t/mk-m2-*.log | grep -oE 'splats [0-9]+ \(water [0-9]+' | awk '{s+=$4} END {print s+0}') in 8, OLD $(cat "$J"/t/mk-old-*.log | grep -oE 'splats [0-9]+ \(water [0-9]+' | awk '{s+=$4} END {print s+0}') in 8"
cd "$RP"; rm -rf "$J/m2" "$J/m1" "$J/old"
echo; echo "### done load $(sysctl -n vm.loadavg) | $(date +%H:%M)"
