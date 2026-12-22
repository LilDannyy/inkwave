#!/bin/bash
# kind: tests
# timeout: 4
# [b5-bluestone] JOB-53 (Highmark A6.5, the boss's push): the gate, part 1, Electron: boss-push every scene at 30 / 60 / 144 Hz on four stages, hold, prop, the push's cost, probe-bosscamp, boss-check, lava-bots
NAME="JOB-53 (A6.5)"; H=40a2aec2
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
BLK "1. boss-push on caldera: the old scenes, mac, prop; ease by site; hold"
P() { local n=$1 m=$2 a=$3; pg $n MAP=$m MODE=boss PAGE=$TS/boss-push.js "PAGE_ARGS=$a" WATCHDOG=5400000; }
slot; P push caldera only=east,south,shore,mid,ram,collar,hook,mac & slot; P prop caldera only=prop,seed=6303,from=0,n=400 &
slot; P ease-open-edge caldera "only=ease;site=open,edge" & slot; P ease-block caldera "only=ease;site=block" &
for m in calamari treehills kelpline; do slot; P ease-$m $m "only=hook,ease" & done; slot; P hold caldera "only=ease;hz=60;part=hold" &
slot; pg cost MAP=caldera MODE=boss PAGE=$RT/push-cost.js WATCHDOG=2400000 & wait
show push prop; grep -hE '^(PASS|FAIL)' "$J/t/push.log" "$J/t/prop.log" | cut -c1-330; grep -hE '^FAIL' "$J/t/push.log" "$J/t/prop.log" | cut -c1-3000
ease ease-open-edge ease-block ease-calamari ease-treehills ease-kelpline
show hold; python3 $ND/hsum.py < "$J/t/hold.log" | cut -c1-600; show cost; grep -hE '^(PASS|FAIL)' "$J/t/cost.log"
BLK "2. probe-bosscamp x5, boss-check caldera x5, the others x2; lava-bots edges, faces at 30 Hz"
for k in 1 2 3 4 5; do slot; pg bc-$k MAP=caldera MODE=boss PAGE=$RT/probe-bosscamp.js WATCHDOG=2400000 & slot; pg chk-caldera-$k MAP=caldera MODE=boss PAGE=$BC WATCHDOG=2400000 & done
for m in calamari treehills kelpline; do for k in 1 2; do slot; pg chk-$m-$k MAP=$m MODE=boss PAGE=$BC WATCHDOG=2400000 & done; done
slot; pg lavabots MAP=caldera MODE=turf PAGE=$TS/lava-bots.js "PAGE_ARGS=only=edges,faces;hz=30" WATCHDOG=3600000 & wait
for n in bc-1 bc-2 bc-3 bc-4 bc-5 chk-caldera-1 chk-caldera-2 chk-caldera-3 chk-caldera-4 chk-caldera-5 chk-calamari-1 chk-calamari-2 chk-treehills-1 chk-treehills-2 chk-kelpline-1 chk-kelpline-2 lavabots; do show $n; grep -hE '^FAIL' "$J/t/$n.log" | cut -c1-420; done
grep -hE '^(PASS|FAIL)' "$J/t/lavabots.log" | cut -c1-300
{ show push prop ease-open-edge ease-block ease-calamari ease-treehills ease-kelpline hold cost; python3 $ND/hsum.py < "$J/t/hold.log" | cut -c1-500; cut -c1-200 "$J/t/cost.log" | grep -E '^(PASS|FAIL)'; grep -hE '^(PASS|FAIL)' "$J/t/prop.log" | cut -c1-600; for n in ease-open-edge ease-block ease-calamari ease-treehills ease-kelpline; do python3 $ND/sum.py < "$J/t/$n.log"; done; } > "$J/numbers.txt" 2>&1

cd "$RP"; rm -rf "$M" "$J/old"
echo; echo "### done load $(sysctl -n vm.loadavg) | $(date +%H:%M)"
