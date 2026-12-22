#!/bin/bash
# kind: tests
# timeout: 2
# [b5-bluestone] JOB-83 (A6.8 after the review, a first look, no gate) = net-bubble-size with its new last case (the owner leaves with
# records still queued) at b5-caldera-eng3 a5283231 (pinned): plain, lagged, and the same file on a5283231's (reviewed) and 14a02f14's src.
# Local relay only, one online run at a time.
H=a5283231; P=a5283231; O=14a02f14
set -u
J="$JOB_OUT"; RP="$PWD"; mkdir -p "$J/t"
R=tools/botlab/run.sh; TS=tools/botlab/tests
for c in $H $P $O; do git cat-file -e "$c^{commit}" 2>/dev/null || git fetch -q origin b5-caldera-eng3; git cat-file -e "$c^{commit}" 2>/dev/null || { echo "### $c is not here after a fetch: nothing run"; exit 1; }; done
X() { rm -rf "$2"; mkdir -p "$2"; git -C "$RP" archive "$1" | tar -x -C "$2"; ln -s "$RP/node_modules" "$2/node_modules"; }
res() { echo "$(grep -E '^RESULT|^WATCHDOG|HARNESS ERR|MAP MISMATCH' "$1" | tr '\n' ' ') $(grep -c '^FAIL' "$1") FAIL"; }
show() { local f="$J/t/$1.log"; echo "== $1: $(res "$f")"; grep -E '^(PASS|FAIL) |^c[0-9] (console|netlog)' "$f" | cut -c1-600; grep -qE '^RESULT' "$f" || tail -8 "$f" | cut -c1-400; }
echo "### $(basename "$0") load $(sysctl -n vm.loadavg) | b5-caldera-eng3 $H (pinned) | $(date '+%F %H:%M')"
X $H "$J/m-new"; X $P "$J/m-prev"; X $O "$J/m-old"; for v in prev old; do cp "$J/m-new/$TS/net-bubble-size.cjs" "$J/m-$v/$TS/"; done
net() { local v=$1 n=$2 a=$3; ( cd "$J/m-$v"; env WATCHDOG=1500000 CLIENTS=3 Q0=autopilot Q1=autopilot Q2=autopilot NET=$TS/net-bubble-size.cjs NET_ARGS="$a" $R tools/botlab/netpage.cjs > "$J/t/$n.log" 2>&1 ); show $n | tee -a "$J/net.txt"; }
net new plain ""; net prev at-a5283231 ""; net new lag "lag=1"; net old at-14a02f14 ""
cd "$RP"; rm -rf "$J"/m-*; echo "### done $(date +%H:%M)"
