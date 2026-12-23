#!/bin/bash
# kind: tests
# timeout: 2
# [b5-bluestone] JOB-99 (A6.15): net-bubble-roll x8 at b5-caldera-a6-15 cc3a52a9 and x8 at eeda2456, in turn: its line "A rolled twice, three
# times" failed in 2 of 3 runs on the MacBook (one press lost in the first of three rolls): the mend's, or the test's? The test's own local relay
H=cc3a52a9; O=eeda2456
set -u
J="$JOB_OUT"; RP="$PWD"; mkdir -p "$J/t"
for c in $H $O; do git cat-file -e "$c^{commit}" 2>/dev/null || git fetch -q origin b5-caldera-a6-15; git cat-file -e "$c^{commit}" 2>/dev/null || { echo "### $c is not here after a fetch: nothing run"; exit 1; }; done
X() { rm -rf "$2"; mkdir -p "$2"; git -C "$RP" archive "$1" | tar -x -C "$2"; ln -s "$RP/node_modules" "$2/node_modules"; }
X $H "$J/m-new"; X $O "$J/m-old"; echo "### $(basename "$0") load $(sysctl -n vm.loadavg) $(date +%H:%M)"
for k in 1 2 3 4 5 6 7 8; do for v in new old; do ( cd "$J/m-$v"; env WATCHDOG=900000 CLIENTS=2 Q0=autopilot Q1=autopilot NET=tools/botlab/tests/net-bubble-roll.cjs tools/botlab/run.sh tools/botlab/netpage.cjs > "$J/t/$v-$k.log" 2>&1 ); echo "== $v-$k: $(grep -E '^RESULT|^WATCHDOG|HARNESS' "$J/t/$v-$k.log" | tr '\n' ' ') rolls $(grep 'rolled twice' "$J/t/$v-$k.log" | grep -o '"rolls":[0-9]' | tr '\n' ' ')"; grep '^FAIL' "$J/t/$v-$k.log" | cut -c1-500; done; done
cd "$RP"; rm -rf "$J"/m-*; echo "### done $(date +%H:%M)"
