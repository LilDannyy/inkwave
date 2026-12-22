#!/bin/bash
# kind: tests
# timeout: 2
# [b5-bluestone] JOB-80 (A6.8, a first look, no gate) = net-bubble-size at b5-caldera-eng3 ae1314cd: plain, lagged, on 14a02f14's src, and
# with one client on new-stages 73e58438 (served from this machine) either way round. Local relay only. One online run at a time.
H=ae1314cd; O=14a02f14; N=73e58438
set -u
J="$JOB_OUT"; RP="$PWD"; mkdir -p "$J/t"
R=tools/botlab/run.sh; TS=tools/botlab/tests
for c in $H $O $N; do git cat-file -e "$c^{commit}" 2>/dev/null || git fetch -q origin b5-caldera-eng3 new-stages; git cat-file -e "$c^{commit}" 2>/dev/null || { echo "### $c is not here after a fetch: nothing run"; exit 1; }; done
X() { rm -rf "$2"; mkdir -p "$2"; git -C "$RP" archive "$1" | tar -x -C "$2"; ln -s "$RP/node_modules" "$2/node_modules"; }
res() { echo "$(grep -E '^RESULT|^WATCHDOG|HARNESS ERR|MAP MISMATCH' "$1" | tr '\n' ' ') $(grep -c '^FAIL' "$1") FAIL"; }
show() { local f="$J/t/$1.log"; echo "== $1: $(res "$f")"; grep -E '^(PASS|FAIL) |^c[0-9] (console|netlog)' "$f" | cut -c1-700; grep -qE '^RESULT' "$f" || tail -5 "$f" | cut -c1-400; }
echo "### $(basename "$0") load $(sysctl -n vm.loadavg) | b5-caldera-eng3 $H (pinned) | $(date '+%F %H:%M')"
M="$J/m-new"; X $H "$M"; X $O "$J/m-old"; X $N "$J/m-host"; cp "$M/$TS/net-bubble-size.cjs" "$J/m-old/$TS/"
net() { local t=$1 n=$2 a=$3; ( cd "$J/m-$t"; env WATCHDOG=900000 CLIENTS=3 NET=$TS/net-bubble-size.cjs NET_ARGS="$a" $R tools/botlab/netpage.cjs > "$J/t/$n.log" 2>&1 ); show $n | tee -a "$J/net.txt"; }
net new plain ""; net new lag "lag=1"; net old old ""
node "$J/m-host/tools/host/selfhost.cjs" --root "$J/m-host" --port 18791 --host 127.0.0.1 > "$J/t/selfhost.log" 2>&1 & SH=$!
sleep 2; net new mixed-old-owner "old1=http://127.0.0.1:18791/"; net new mixed-old-host "old0=http://127.0.0.1:18791/"
kill $SH; cd "$RP"; rm -rf "$J"/m-*; echo "### done $(date +%H:%M)"
