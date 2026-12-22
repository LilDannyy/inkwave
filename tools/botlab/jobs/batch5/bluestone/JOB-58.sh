#!/bin/bash
# kind: tests
# timeout: 3
# [b5-bluestone] JOB-58 (Highmark A6.5, the boss's push): boss-push ease at shaken spots on four stages (new head against the old), hold, 160 seeded matches, all in plain node
NAME="JOB-58 (A6.5)"; H=8e65820d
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
BLK "1. boss-push ease, plain node, the spots shaken (jit=11..18), 30 / 60 / 144 Hz; the head before (e961311c) with the same test, jit=11..14"
X e961311c "$J/old"; cp "$M/$TS/boss-push.js" "$J/old/$TS/"
for k in 11 12 13 14 15 16 17 18; do for m in treehills calamari kelpline caldera; do slot; np j-$m-$k $TS/boss-push.js $m "only=ease;jit=$k" & done; done
for k in 11 12 13 14; do for m in treehills calamari kelpline caldera; do slot; ( cd "$J/old"; np o-$m-$k $TS/boss-push.js $m "only=ease;jit=$k" ) & done; done; wait
for m in treehills calamari kelpline caldera; do echo "NEW $m: $(cat "$J"/t/j-$m-*.log | grep -c '^FAIL') lines fail, $(cat "$J"/t/j-$m-*.log | grep -c '^PASS ease (') ease lines pass   OLD: $(cat "$J"/t/o-$m-*.log | grep -c '^FAIL') fail, $(cat "$J"/t/o-$m-*.log | grep -c '^PASS ease (') pass"; done
for f in "$J"/t/j-*.log; do grep -q '^FAIL' "$f" && { echo "-- $(basename $f)"; python3 $ND/sum.py -v -t < "$f" | grep -A34 '^FAIL' | cut -c1-140 | head -90; }; done
echo "OLD:"; for f in "$J"/t/o-*.log; do python3 $ND/sum.py -v < "$f" | grep -A4 '^FAIL' | cut -c1-200; done
BLK "2. hold, every stage"
for m in treehills calamari kelpline caldera; do slot; np h-$m $TS/boss-push.js $m "only=ease;hz=60;part=hold" & done; wait
for m in treehills calamari kelpline caldera; do echo "== $m"; python3 $ND/hsum.py < "$J/t/h-$m.log" | cut -c1-420; done
BLK "3. bosslava-trace, plain node, seeds 301-340"
N=""; for m in kelpline calamari treehills caldera; do for k in $(seq 301 340); do slot; SEED=$k np n-$m-$k $TS/bosslava-trace.js $m & N="$N n-$m-$k"; done; done; wait
for m in kelpline calamari treehills caldera; do echo "SUMMARY $m: $(grep -lE '^RESULT ([0-9]+)/\1$' "$J"/t/n-$m*.log | wc -l) of 40 with every line passed; squad lava deaths in $(grep -lE '^FAIL no squad death' "$J"/t/n-$m*.log | wc -l)"; done
for n in $N; do grep -qE '^RESULT ([0-9]+)/\1$' "$J/t/$n.log" || trace $n; done | grep -vE '^PASS' | cut -c1-600 | head -300

cd "$RP"; rm -rf "$M" "$J/old"
echo; echo "### done load $(sysctl -n vm.loadavg) | $(date +%H:%M)"
