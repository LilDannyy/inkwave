#!/bin/bash
# kind: tests
# timeout: 2
# [b5-bluestone] JOB-85 (A6.8 after the review, no gate) = net-bubble-size's last case alone (only=e), lagged x6, at 231ff533 (the lag simulator as it
# was) and at 705f77e3 (first in, first out), then the whole test once lagged at 705f77e3: why JOB-84's two lagged runs failed it.
# Local relay only, one online run at a time.
H=705f77e3; P=231ff533; O=231ff533
set -u
J="$JOB_OUT"; RP="$PWD"; mkdir -p "$J/t"
R=tools/botlab/run.sh; TS=tools/botlab/tests
for c in $H $P $O; do git cat-file -e "$c^{commit}" 2>/dev/null || git fetch -q origin b5-caldera-eng3; git cat-file -e "$c^{commit}" 2>/dev/null || { echo "### $c is not here after a fetch: nothing run"; exit 1; }; done
X() { rm -rf "$2"; mkdir -p "$2"; git -C "$RP" archive "$1" | tar -x -C "$2"; ln -s "$RP/node_modules" "$2/node_modules"; }
res() { echo "$(grep -E '^RESULT|^WATCHDOG|HARNESS ERR|MAP MISMATCH' "$1" | tr '\n' ' ') $(grep -c '^FAIL' "$1") FAIL"; }
show() { local f="$J/t/$1.log"; echo "== $1: $(res "$f")"; grep -E '^(PASS|FAIL) |^c[0-9] (console|netlog)' "$f" | cut -c1-600; grep -qE '^RESULT' "$f" || tail -8 "$f" | cut -c1-400; }
echo "### $(basename "$0") load $(sysctl -n vm.loadavg) | b5-caldera-eng3 $H (pinned) | $(date '+%F %H:%M')"
X $H "$J/m-new"; X $P "$J/m-prev"; :
net() { local v=$1 n=$2 a=$3; ( cd "$J/m-$v"; env WATCHDOG=1500000 CLIENTS=3 Q0=autopilot Q1=autopilot Q2=autopilot NET=$TS/net-bubble-size.cjs NET_ARGS="$a" $R tools/botlab/netpage.cjs > "$J/t/$n.log" 2>&1 ); show $n | tee -a "$J/net.txt"; }
for k in 1 2 3 4 5 6; do net prev before-$k "lag=1;only=e"; net new after-$k "lag=1;only=e"; done
net new whole-lag "lag=1"
cd "$RP"; rm -rf "$J"/m-*; echo "### done $(date +%H:%M)"
