#!/bin/bash
# kind: tests
# timeout: 3
# [b5-bluestone] JOB-93 (A6.14): net-spret as corrected after JOB-92 was sent (096cecbb): three times, and once on eeda2456's src (its Organ L lines must fail there)
H=096cecbb; O=eeda2456
set -u
J="$JOB_OUT"; RP="$PWD"; mkdir -p "$J/t"
R=tools/botlab/run.sh; TS=tools/botlab/tests
for c in $H $O; do git cat-file -e "$c^{commit}" 2>/dev/null || git fetch -q origin b5-caldera-a6-14; git cat-file -e "$c^{commit}" 2>/dev/null || { echo "### $c is not here after a fetch: nothing run"; exit 1; }; done
L() { sysctl -n vm.loadavg | awk '{print $2}'; }
BLK() { echo; echo "======== $1   [load $(L)] $(date +%H:%M)"; }
X() { rm -rf "$2"; mkdir -p "$2"; git -C "$RP" archive "$1" | tar -x -C "$2"; ln -s "$RP/node_modules" "$2/node_modules"; }
slot() { while [ "$(jobs -rp | wc -l)" -ge 2 ]; do sleep 2; done; }
pg() { local v=$1 n=$2; shift 2; ( cd "$J/m-$v"; env WATCHDOG=3600000 "$@" $R tools/botlab/page.cjs > "$J/t/$n.log" 2>&1 ); }
show() { for n in "$@"; do local f="$J/t/$n.log"; echo "== $n: $(grep -E '^RESULT|^WATCHDOG|HARNESS ERR|MAP MISMATCH' "$f" | tr '\n' ' ') $(grep -c '^FAIL' "$f") FAIL $(grep -E '^console errors' "$f" | cut -c1-300)"; grep -E '^FAIL ' "$f" | cut -c1-${W:-900}; done; }
echo "### JOB-93 load $(sysctl -n vm.loadavg) | $H, before = $O | $(date '+%F %H:%M')"
X $H "$J/m-new"; X $O "$J/m-old"; cp "$J/m-new/$TS/lava-spret.js" "$J/m-new/$TS/net-spret.cjs" "$J/m-old/$TS/"
T="MAP=caldera MODE=turf"
BLK "net-spret (its own local relay, one at a time)"
net() { ( cd "$J/m-$1"; env WATCHDOG=1500000 WIPSTAGES=1 CLIENTS=2 NET=$TS/net-spret.cjs $R tools/botlab/netpage.cjs > "$J/t/$2.log" 2>&1 ); show $2; grep -E '^PASS |^c[0-9] console' "$J/t/$2.log" | cut -c1-420; }
net new net-1; net new net-2; net new net-3; net old net-before
cd "$RP"; rm -rf "$J"/m-*; echo "### done $(date +%H:%M)"
