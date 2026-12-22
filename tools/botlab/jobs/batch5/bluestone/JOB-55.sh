#!/bin/bash
# kind: tests
# timeout: 2
# [b5-bluestone] JOB-55 (Highmark A6.5, the boss's push): treehills: boss-check x40 before (c726edee) and after in node (one of two runs of JOB-53 never charged), and the one 'held' run of ease block3 in detail
NAME="JOB-55 (A6.5)"; H=40a2aec2
set -u
J="$JOB_OUT"; RP="$PWD"; mkdir -p "$J/t"
R=tools/botlab/run.sh; TS=tools/botlab/tests; RT=tools/botlab/jobs/batch5/stages/caldera/review-tools; ND=$RT/node; BC=tools/botlab/jobs/stretch/boss-check.js
git cat-file -e "$H^{commit}" 2>/dev/null || git fetch -q origin b5-caldera-boss2
git cat-file -e "$H^{commit}" 2>/dev/null || { echo "### $H is not here after a fetch of b5-caldera-boss2: nothing run"; exit 1; }
L() { sysctl -n vm.loadavg | awk '{print $2}'; }
BLK() { echo; echo "======== $1   [load $(L)] $(date +%H:%M)"; }
X() { rm -rf "$2"; mkdir -p "$2"; git -C "$RP" archive "$1" | tar -x -C "$2"; ln -s "$RP/node_modules" "$2/node_modules"; }
slot() { while [ "$(jobs -rp | wc -l)" -ge 2 ]; do sleep 2; done; }
pg() { local n=$1; shift; env "$@" $R tools/botlab/page.cjs > "$J/t/$n.log" 2>&1; }
# np <name> <page> <map> [args]: the same page test in plain node (review-tools/node)
np() { local n=$1; shift; ROOT="$PWD" TMP_DIR="$J/t" node --import "./$ND/hook.mjs" "$ND/page.mjs" "$@" > "$J/t/$n.log" 2>&1; }
show() { for n in "$@"; do echo "== $n: $(grep -E '^RESULT|^WATCHDOG|HARNESS ERR|MAP MISMATCH|Error' "$J/t/$n.log" | head -3 | tr '\n' ' ') $(grep -E '^console errors' "$J/t/$n.log")"; done; }
ease() { for n in "$@"; do show $n; python3 $ND/sum.py -v < "$J/t/$n.log" | grep -v '^RESULT' | cut -c1-420; done; }
trace() { for n in "$@"; do show $n; python3 $ND/trsum.py < "$J/t/$n.log" | grep -vE '^RESULT|^PASS boss match' | grep -E '^FAIL|^   |over05s|drops|no squad' | cut -c1-420; done; }
echo "### $NAME load $(sysctl -n vm.loadavg) | b5-caldera-boss2 $H (pinned) | $(date '+%F %H:%M')"
M="$J/m"; X $H "$M"; cd "$M" || exit 1
O="$J/old"; X c726edee "$O"; mkdir -p "$O/$ND"; cp $ND/* "$O/$ND/"
BLK "1. boss-check treehills, node, 40 seeds a side"
( cd "$O"; for k in $(seq 1 40); do slot; SEED=$k np bo-$k $BC treehills & done; wait )
for k in $(seq 1 40); do slot; SEED=$k np bn-$k $BC treehills & done; wait
for p in bo bn; do echo "SUMMARY $p: $(cat "$J"/t/$p-*.log | grep -oE '^RESULT [0-9]+/[0-9]+' | sort | uniq -c | tr '\n' ' ') | $(cat "$J"/t/$p-*.log | grep -E '^FAIL' | sed 's/  {.*//' | sort | uniq -c | tr '\n' ';')"; done
BLK "2. ease block3 at 60 Hz, Electron, x2 (after 30 Hz as in JOB-53, and alone)"
slot; pg e1 MAP=treehills MODE=boss PAGE=$TS/boss-push.js "PAGE_ARGS=only=hook,ease;site=block" WATCHDOG=3600000 & slot; pg e2 MAP=treehills MODE=boss PAGE=$TS/boss-push.js "PAGE_ARGS=only=hook,ease;site=block3;hz=60" WATCHDOG=3600000 & wait
show e1 e2; for n in e1 e2; do echo "== $n"; python3 $ND/sum.py -v -t < "$J/t/$n.log" | grep -A60 FAIL | cut -c1-160; done > "$J/held.txt"

cd "$RP"; rm -rf "$M" "$J/old"
echo; echo "### done load $(sysctl -n vm.loadavg) | $(date +%H:%M)"
