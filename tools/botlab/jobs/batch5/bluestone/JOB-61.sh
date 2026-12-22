#!/bin/bash
# kind: tests
# timeout: 3
# [b5-bluestone] JOB-61 (A6.6, part 1) = the gate at b5-caldera-eng3 022f4aa8 (pinned): bubble-push on halyard / caldera at 60 / 30 Hz,
# the same file at 50cc16b3 (its rows into *.txt), caldera-pocket 60 / 30, sub-dash, sp-rules, bot-specials, sub-bobber, int3 (the
# rolls; also at 50cc16b3), lava-bots specials sp=blower and mitts at 30 Hz, two DIAG=1 matches, bubble-bots; then online (local
# relay only): net-bubble-roll x2, net-blower-team, net-sub-dash. 2 sims at a time.
H=022f4aa8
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
show() { local f="$J/t/$1.log"; echo "== $1: $(res "$f")"; grep -E '^FAIL ' "$f" | cut -c1-700; grep -E '^console errors' "$f" | grep -v none
  { echo "== $1: $(res "$f")"; grep -E '^(PASS|FAIL) ' "$f" | cut -c1-"${2:-420}"; grep -E '^console errors' "$f"; grep -qE '^RESULT' "$f" || tail -8 "$f" | cut -c1-400; } >> "$J/${3:-all}.txt"; }
echo "### $(basename "$0") load $(sysctl -n vm.loadavg) | b5-caldera-eng3 $H (pinned) | $(date '+%F %H:%M')"
M="$J/m-new"; O="$J/m-old"; X $H "$M"; X 50cc16b3 "$O"; cp "$M/$TS/bubble-push.js" "$O/$TS/bubble-push.js"
BLK "1. bubble-push, head and 50cc16b3"
for v in new old; do cd "$J/m-$v" || exit 1; for m in halyard caldera; do for hz in 60 30; do slot; pg bp-$v-$m-$hz MAP=$m MODE=turf PAGE=$TS/bubble-push.js PAGE_ARGS=hz=$hz & done; done; done; wait
for v in new old; do for m in halyard caldera; do for hz in 60 30; do show bp-$v-$m-$hz 1300 bp-$v-$m-$hz >> "$J/t/x"; echo "== bp-$v-$m-$hz: $(res "$J/t/bp-$v-$m-$hz.log")"; [ $v = new ] && grep '^FAIL' "$J/t/bp-$v-$m-$hz.log" | cut -c1-900; done; done; done
BLK "2. pages at the head"
cd "$M"
slot; pg pocket-60 MAP=caldera MODE=turf PAGE=$TS/caldera-pocket.js &
slot; pg pocket-30 MAP=caldera MODE=turf PAGE=$TS/caldera-pocket.js PAGE_ARGS=hz=30 &
for t in sub-dash sp-rules bot-specials sub-bobber int3; do slot; pg $t MAP=testbox MODE=turf PAGE=$TS/$t.js & done
slot; (cd "$O"; pg int3-old MAP=testbox MODE=turf PAGE=$TS/int3.js) &
slot; pg lb-blower MAP=caldera MODE=turf PAGE=$TS/lava-bots.js "PAGE_ARGS=only=specials;sp=blower;trials=20" &
slot; pg lb-mitts MAP=caldera MODE=turf PAGE=$TS/lava-bots.js "PAGE_ARGS=only=mitts;trials=20" &
slot; pg bubble-bots MAP=halyard MODE=turf PAGE=$RT/bubble-bots.js "PAGE_ARGS=charge=3" &
for m in halyard caldera; do slot; env WATCHDOG=1800000 MAP=$m MODE=turf SECS=180 DIAG=1 $R tools/botlab/match.cjs > "$J/t/match-$m.log" 2>&1 & done; wait
for n in pocket-60 pocket-30 sub-dash sp-rules bot-specials sub-bobber int3 int3-old; do show $n 300 pages; done
for n in lb-blower lb-mitts bubble-bots; do show $n 2500 bots; done
for m in halyard caldera; do f="$J/t/match-$m.log"; { echo "== match-$m"; grep -vE 'RESULT_JSON|deprecated' "$f" | cut -c1-600 | head -60; } >> "$J/match.txt"; echo "== match-$m: $(grep -E 'STUCK|over 5 s|stuck |CONSOLE|FRAME ERR|console|WATCHDOG' "$f" | tr '\n' '|' | cut -c1-900)"; done
BLK "3. online, one client set at a time"
net() { local n=$1 t=$2; env WATCHDOG=1200000 CLIENTS=2 Q0=autopilot Q1=autopilot NET=$TS/$t.cjs $R tools/botlab/netpage.cjs > "$J/t/$n.log" 2>&1; show $n 1500 net; }
net roll-1 net-bubble-roll; net roll-2 net-bubble-roll; net blower-team net-blower-team; net net-dash net-sub-dash
cd "$RP"; rm -rf "$M" "$O"; echo "### done $(date +%H:%M)"
