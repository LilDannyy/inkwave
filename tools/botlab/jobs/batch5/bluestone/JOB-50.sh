#!/bin/bash
# kind: tests
# timeout: 3
# [b5-bluestone] JOB-50 (Highmark A6.5, the boss's push): a first reading: the node harness against Electron, 'ease' on four stages, the new tests on the engine before (c726edee), traces
NAME="JOB-50 (A6.5)"; H=094fe188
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
O="$J/old"; X c726edee "$O"; mkdir -p "$O/$ND"; cp $TS/boss-push.js $TS/bosslava-trace.js "$O/$TS/"; cp $ND/* "$O/$ND/"

BLK "1. the controls: the new tests on the engine of c726edee (each new line has to FAIL somewhere here), plain node"
( cd "$O"; for m in caldera calamari treehills kelpline; do slot; np old-ease-$m $TS/boss-push.js $m "only=ease;hz=60" & done
  for k in 1 2 3 4; do slot; SEED=$k np old-tr-caldera-$k $TS/bosslava-trace.js caldera & done; for k in 1 2; do slot; SEED=$k np old-tr-calamari-$k $TS/bosslava-trace.js calamari & done; wait )
ease old-ease-caldera old-ease-calamari old-ease-treehills old-ease-kelpline
trace old-tr-caldera-1 old-tr-caldera-2 old-tr-caldera-3 old-tr-caldera-4 old-tr-calamari-1 old-tr-calamari-2

BLK "2. the head in plain node: 60 matches on caldera, 12 on each other stage"
N=""; for k in $(seq 1 60); do slot; SEED=$k np n-caldera-$k $TS/bosslava-trace.js caldera & N="$N n-caldera-$k"; done
for m in calamari treehills kelpline; do for k in $(seq 1 12); do slot; SEED=$k np n-$m-$k $TS/bosslava-trace.js $m & N="$N n-$m-$k"; done; done; wait
echo "   runs whose every line passes: $(for n in $N; do grep -qE '^RESULT ([0-9]+)/\1$' "$J/t/$n.log" && echo x; done | wc -l) of $(echo $N | wc -w)"
for n in $N; do grep -qE '^RESULT ([0-9]+)/\1$' "$J/t/$n.log" || trace $n; done
for n in $N; do grep -E '^FAIL no squad death' "$J/t/$n.log" | cut -c1-14000; done

BLK "3. Electron: boss-push (caldera: the old scenes + mac; 'ease' everywhere at 60 Hz)"
slot; pg push MAP=caldera MODE=boss PAGE=$TS/boss-push.js PAGE_ARGS=only=east,south,shore,mid,ram,collar,hook,mac WATCHDOG=3600000 &
for m in caldera calamari treehills kelpline; do slot; pg ease-$m MAP=$m MODE=boss PAGE=$TS/boss-push.js "PAGE_ARGS=only=hook,ease;hz=60" WATCHDOG=3600000 & done; wait
show push; grep -E '^FAIL' "$J/t/push.log" | cut -c1-1500; ease ease-caldera ease-calamari ease-treehills ease-kelpline

BLK "4. Electron: bosslava-trace caldera x4, the others x1"
for k in 1 2 3 4; do slot; pg tr-$k MAP=caldera MODE=boss PAGE=$TS/bosslava-trace.js WATCHDOG=2400000 & done
for m in calamari treehills kelpline; do slot; pg tr-$m MAP=$m MODE=boss PAGE=$TS/bosslava-trace.js WATCHDOG=2400000 & done; wait
trace tr-1 tr-2 tr-3 tr-4 tr-calamari tr-treehills tr-kelpline

cd "$RP"; rm -rf "$M" "$J/old"
echo; echo "### done load $(sysctl -n vm.loadavg) | $(date +%H:%M)"
