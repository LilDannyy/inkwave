#!/bin/bash
# kind: tests
# timeout: 2
# [b5-bluestone] JOB-51 (Highmark A6.5, the boss's push): the push in 80 seeded node matches on caldera and 16 on each other stage, every failing line with its detail
NAME="JOB-51 (A6.5)"; H=4da74867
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
BLK "plain node, seeded"
N=""; for k in $(seq 1 80); do slot; SEED=$k np n-caldera-$k $TS/bosslava-trace.js caldera & N="$N n-caldera-$k"; done
for m in calamari treehills kelpline; do for k in $(seq 1 16); do slot; SEED=$k np n-$m-$k $TS/bosslava-trace.js $m & N="$N n-$m-$k"; done; done; wait
echo "SUMMARY runs whose every line passes: $(for n in $N; do grep -qE '^RESULT ([0-9]+)/\1$' "$J/t/$n.log" && echo x; done | wc -l) of $(echo $N | wc -w)"
for n in $N; do grep -qE '^RESULT ([0-9]+)/\1$' "$J/t/$n.log" || trace $n; done | grep -vE '^PASS' | cut -c1-360 > "$J/fails-all"
split -l 145 "$J/fails-all" "$J/fails-"; rm "$J/fails-all"; for f in "$J"/fails-*; do mv "$f" "$f.txt"; done

cd "$RP"; rm -rf "$M" "$J/old"
echo; echo "### done load $(sysctl -n vm.loadavg) | $(date +%H:%M)"
