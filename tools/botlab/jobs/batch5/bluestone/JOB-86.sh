#!/bin/bash
# kind: tests
# timeout: 5
# [b5-bluestone] JOB-86 (A6.8 after the review) = THE GATE at b5-caldera-eng3 92858c46 (pinned): net-bubble-size x4 plain, x2 lagged, x1 plain on 14a02f14's src and x1 on a5283231's (the reviewed one);
# up to 10 lagged runs of its last case with the lag simulator as it was (05d208aa's transport.js), until one swaps two messages;
# net-bubble-roll x4, net-blower-team, net-sub-dash, net-lava x3 on Highmark, one 180 s online Turf War on Highmark; bubble-push
# Halyard / Highmark at 60 / 30 Hz, sp-rules, sub-bobber. The net tests' own local relay only, one online run at a time; pages 2 at a time.
H=92858c46; O=14a02f14; P=a5283231
set -u
J="$JOB_OUT"; RP="$PWD"; mkdir -p "$J/t"
R=tools/botlab/run.sh; TS=tools/botlab/tests
for c in $H $O $P; do git cat-file -e "$c^{commit}" 2>/dev/null || git fetch -q origin b5-caldera-eng3; git cat-file -e "$c^{commit}" 2>/dev/null || { echo "### $c is not here after a fetch: nothing run"; exit 1; }; done
L() { sysctl -n vm.loadavg | awk '{print $2}'; }
BLK() { echo; echo "======== $1   [load $(L)] $(date +%H:%M)"; }
X() { rm -rf "$2"; mkdir -p "$2"; git -C "$RP" archive "$1" | tar -x -C "$2"; ln -s "$RP/node_modules" "$2/node_modules"; }
slot() { while [ "$(jobs -rp | wc -l)" -ge 2 ]; do sleep 2; done; }
res() { echo "$(grep -E '^RESULT|^WATCHDOG|HARNESS ERR|MAP MISMATCH' "$1" | tr '\n' ' ') $(grep -c '^FAIL' "$1") FAIL"; }
show() { local f="$J/t/$1.log"; echo "== $1: $(res "$f")"; grep -E '^FAIL ' "$f" | cut -c1-700
  { echo "== $1: $(res "$f")"; grep -E '^(PASS|FAIL) |^c[0-9] (console|netlog)|^console errors' "$f" | cut -c1-"${2:-600}"; grep -qE '^RESULT' "$f" || tail -8 "$f" | cut -c1-400; } >> "$J/${3:-net}.txt"; }
net() { local v=$1 n=$2 c=$3 t=$4 q=$5; shift 5; ( cd "$J/m-$v"; env WATCHDOG=1500000 CLIENTS=$c Q0=$q Q1=$q Q2=$q NET=$TS/$t.cjs "$@" $R tools/botlab/netpage.cjs > "$J/t/$n.log" 2>&1 ); show $n 600 net-$t; }
pg() { local n=$1; shift; ( cd "$J/m-new"; env WATCHDOG=3000000 "$@" $R tools/botlab/page.cjs > "$J/t/$n.log" 2>&1 ); }
echo "### $(basename "$0") load $(sysctl -n vm.loadavg) | b5-caldera-eng3 $H (pinned) | $(date '+%F %H:%M')"
X $H "$J/m-new"; X $O "$J/m-old"; X $P "$J/m-prev"; for v in old prev; do cp "$J/m-new/$TS/net-bubble-size.cjs" "$J/m-$v/$TS/"; done
BLK "1. net-bubble-size: plain x4, lagged x2, 14a02f14's src, a5283231's src"
for k in 1 2 3 4; do net new size-$k 3 net-bubble-size autopilot; done
for k in 1 2; do net new size-lag-$k 3 net-bubble-size autopilot NET_ARGS=lag=1; done
net old size-at-14a02f14 3 net-bubble-size autopilot; net prev size-at-a5283231 3 net-bubble-size autopilot
X $H "$J/m-sim"; git -C "$RP" show a5283231:src/net/transport.js > "$J/m-sim/src/net/transport.js"
for k in 1 2 3 4 5 6 7 8 9 10; do net sim old-simulator-$k 3 net-bubble-size autopilot "NET_ARGS=lag=1;only=e"; grep -q "^FAIL" "$J/t/old-simulator-$k.log" && break; done
BLK "2. the other online tests"
for k in 1 2 3 4; do net new roll-$k 2 net-bubble-roll autopilot; done
net new blower-team 2 net-blower-team autopilot; net new sub-dash 2 net-sub-dash autopilot
for k in 1 2 3; do net new lava-$k 2 net-lava "" MAP=caldera WIPSTAGES=1; done
net new turf-highmark-180 2 net-turf autopilot MAP=caldera WIPSTAGES=1 "NET_ARGS=map=caldera;secs=180;bots=6"
echo "console of the 180 s match:"; grep -E '^c[0-9] console' "$J/t/turf-highmark-180.log" | cut -c1-900
BLK "3. pages"
for m in halyard caldera; do for hz in 60 30; do slot; pg push-$m-$hz MAP=$m MODE=turf PAGE=$TS/bubble-push.js PAGE_ARGS=hz=$hz & done; done
for t in sp-rules sub-bobber; do slot; pg $t MAP=testbox MODE=turf PAGE=$TS/$t.js & done; wait
for n in push-halyard-60 push-halyard-30 push-caldera-60 push-caldera-30 sp-rules sub-bobber; do show $n 200 pages; done
cd "$RP"; rm -rf "$J"/m-*; echo "### done $(date +%H:%M)"
