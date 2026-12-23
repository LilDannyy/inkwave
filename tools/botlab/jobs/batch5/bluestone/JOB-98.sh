#!/bin/bash
# kind: tests
# timeout: 4
# [b5-bluestone] JOB-98 (A6.15): THE GATE of the crown round at b5-caldera-a6-15 cc3a52a9 (pinned): bubble-push whole on Halyard and
# Highmark at 60 and 30 Hz; its new parts on eeda2456's bubbleHold.js (they must fail); the reviewers' two lookout trials in Electron;
# caldera-pocket, sub-dash, sp-rules, lava-audit 47 e; net-bubble-roll, net-bubble-size, net-blower-team (their own local relay, one at a time)
H=cc3a52a9; O=eeda2456
set -u
J="$JOB_OUT"; RP="$PWD"; mkdir -p "$J/t"
R=tools/botlab/run.sh; TS=tools/botlab/tests; RV=tools/botlab/jobs/batch5/stages/caldera/review-tools/accept6-play
for c in $H $O; do git cat-file -e "$c^{commit}" 2>/dev/null || git fetch -q origin b5-caldera-a6-15; git cat-file -e "$c^{commit}" 2>/dev/null || { echo "### $c is not here after a fetch: nothing run"; exit 1; }; done
BLK() { echo; echo "======== $1   [load $(sysctl -n vm.loadavg | awk '{print $2}')] $(date +%H:%M)"; }
X() { rm -rf "$2"; mkdir -p "$2"; git -C "$RP" archive "$1" | tar -x -C "$2"; ln -s "$RP/node_modules" "$2/node_modules"; }
slot() { while [ "$(jobs -rp | wc -l)" -ge 2 ]; do sleep 2; done; }
res() { echo "$(grep -E '^RESULT|^WATCHDOG|HARNESS ERR|MAP MISMATCH' "$1" | tr '\n' ' ') $(grep -c '^FAIL' "$1") FAIL $(grep -E '^console errors' "$1")"; }
show() { local f="$J/t/$1.log"; echo "== $1: $(res "$f")"; grep -E '^FAIL ' "$f" | cut -c1-"${2:-900}"; grep -qE '^RESULT' "$f" || tail -8 "$f" | cut -c1-400; }
net() { local n=$1 c=$2 t=$3 q=$4; shift 4; ( cd "$J/m-new"; env WATCHDOG=1500000 CLIENTS=$c Q0=$q Q1=$q Q2=$q NET=$TS/$t.cjs "$@" $R tools/botlab/netpage.cjs > "$J/t/$n.log" 2>&1 ); show $n; }
pg() { local v=$1 n=$2; shift 2; ( cd "$J/m-$v"; env WATCHDOG=5400000 "$@" $R tools/botlab/page.cjs > "$J/t/$n.log" 2>&1 ); }
echo "### $(basename "$0") load $(sysctl -n vm.loadavg) | b5-caldera-a6-15 $H (pinned) | $(date '+%F %H:%M')"
X $H "$J/m-new"; X $H "$J/m-old"; git -C "$RP" show $O:src/game/bubbleHold.js > "$J/m-old/src/game/bubbleHold.js"
BLK "1. pages"
for hz in 60 30; do slot; pg new push-caldera-$hz MAP=caldera MODE=turf PAGE=$TS/bubble-push.js PAGE_ARGS=hz=$hz & slot; pg new push-halyard-$hz MAP=halyard MODE=turf PAGE=$TS/bubble-push.js PAGE_ARGS=hz=$hz & done
slot; pg new pocket MAP=caldera MODE=turf PAGE=$TS/caldera-pocket.js &
for t in sub-dash sp-rules; do slot; pg new $t MAP=testbox MODE=turf PAGE=$TS/$t.js & done
slot; pg new audit47e MAP=caldera MODE=turf PAGE=$TS/lava-audit.js "PAGE_ARGS=rules=47;r47=e" & wait
for n in push-caldera-60 push-caldera-30 push-halyard-60 push-halyard-30 pocket sub-dash sp-rules audit47e; do show $n; done
echo "-- the new parts, passed:"; grep -hE '^PASS (crown|walls)' "$J"/t/push-caldera-?0.log | cut -c1-420
BLK "2. the new parts on eeda2456's bubbleHold.js: they must fail"
for hz in 60 30; do slot; pg old old-caldera-$hz MAP=caldera MODE=turf PAGE=$TS/bubble-push.js "PAGE_ARGS=only=crown,walls;hz=$hz" & done; wait
for n in old-caldera-60 old-caldera-30; do show $n 330; done
BLK "3. the reviewers' lookout trials in Electron"
for hz in 60 30; do slot; pg new trial-look-$hz MAP=caldera MODE=turf PAGE=$RV/engine/trial-walls.js "PAGE_ARGS=only=lookout;n=80;seed=3;hz=$hz" & done
slot; pg new trial-real-60 MAP=caldera MODE=turf PAGE=$RV/verify-engine/trial-real.js "PAGE_ARGS=only=look;n=20;seed=77;hz=60" & slot; pg new trial-real-30 MAP=caldera MODE=turf PAGE=$RV/verify-engine/trial-real.js "PAGE_ARGS=only=look;n=30;seed=77;hz=30" & wait
for n in trial-look-60 trial-look-30 trial-real-60 trial-real-30; do show $n 1200; done
BLK "4. online"
for k in 1 2; do net roll-$k 2 net-bubble-roll autopilot; done; net size 3 net-bubble-size autopilot; net size-lag 3 net-bubble-size autopilot NET_ARGS=lag=1; net blower-team 2 net-blower-team autopilot
cd "$RP"; rm -rf "$J"/m-*; echo "### done $(date +%H:%M)"
