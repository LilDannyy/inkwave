#!/bin/bash
# kind: tests
# timeout: 3
# [b5-bluestone] JOB-60 (A6.6, part 1) = the inherited state at b5-caldera-eng3 7ba9bc31: tests/bubble-push.js with every
# case at 60 and 30 Hz on halyard and caldera, and the SAME test file run at 50cc16b3 (what the roll and the other movers
# did before the hold); then net-bubble-roll.cjs x2 (local relay only). 2 sims at a time.
H=7ba9bc31
set -u
J="$JOB_OUT"; RP="$PWD"; mkdir -p "$J/t"
R=tools/botlab/run.sh; TS=tools/botlab/tests; RT=tools/botlab/jobs/batch5/stages/caldera/review-tools
for c in $H 50cc16b3; do git cat-file -e "$c^{commit}" 2>/dev/null || git fetch -q origin b5-caldera-eng3; git cat-file -e "$c^{commit}" 2>/dev/null || { echo "### $c is not here after a fetch: nothing run"; exit 1; }; done
L() { sysctl -n vm.loadavg | awk '{print $2}'; }
BLK() { echo; echo "======== $1   [load $(L)] $(date +%H:%M)"; }
X() { rm -rf "$2"; mkdir -p "$2"; git -C "$RP" archive "$1" | tar -x -C "$2"; ln -s "$RP/node_modules" "$2/node_modules"; }
slot() { while [ "$(jobs -rp | wc -l)" -ge 2 ]; do sleep 2; done; }
pg() { local n=$1; shift; env WATCHDOG=3000000 "$@" $R tools/botlab/page.cjs > "$J/t/$n.log" 2>&1; }
res() { echo "$(grep -E '^RESULT|^WATCHDOG|HARNESS ERR|MAP MISMATCH' "$1" | tr '\n' ' ') $(grep -c '^FAIL' "$1") FAIL"; }
show() { local f="$J/t/$1.log"; echo "== $1: $(res "$f")"; grep -E '^PASS ' "$f" | cut -c1-"${2:-260}" | sed 's/^/   /'; grep -E '^FAIL ' "$f" | cut -c1-"${3:-2200}" | sed 's/^/   /'; grep -E '^CONSOLE' -A4 "$f" | cut -c1-300 | sed 's/^/   /'; grep -qE '^RESULT' "$f" || tail -8 "$f" | cut -c1-400 | sed 's/^/   tail> /'; }
echo "### $(basename "$0") load $(sysctl -n vm.loadavg) | b5-caldera-eng3 $H (pinned) | $(date '+%F %H:%M')"
M="$J/m-new"; O="$J/m-old"; X $H "$M"; X 50cc16b3 "$O"; cp "$M/$TS/bubble-push.js" "$O/$TS/bubble-push.js"
BLK "1. bubble-push, head and 50cc16b3"
for v in new old; do cd "$J/m-$v" || exit 1; for m in halyard caldera; do for hz in 60 30; do
  slot; pg bp-$v-$m-$hz MAP=$m MODE=turf PAGE=$TS/bubble-push.js PAGE_ARGS=hz=$hz & done; done; done; wait
for v in new old; do for m in halyard caldera; do for hz in 60 30; do show bp-$v-$m-$hz 260 1500; done; done; done
BLK "2. net-bubble-roll x2 at the head"
cd "$M"; for k in 1 2; do env WATCHDOG=900000 CLIENTS=2 Q0=autopilot Q1=autopilot NET=$TS/net-bubble-roll.cjs $R tools/botlab/netpage.cjs > "$J/t/nbr-$k.log" 2>&1; show nbr-$k 900 1800; done
cd "$RP"; rm -rf "$M" "$O"; echo "### done $(date +%H:%M)"
