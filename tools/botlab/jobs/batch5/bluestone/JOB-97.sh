#!/bin/bash
# kind: tests
# timeout: 2
# [b5-bluestone] JOB-97 (A6.15): bubble-push's new parts 'crown' and 'walls' as they are at 75cf0177 (pinned; the game file is the same as in JOB-96;
# the test now also counts feet under the rising deck): with the mend (must pass), then on eeda2456's bubbleHold.js (must fail)
H=75cf0177; O=eeda2456
set -u
J="$JOB_OUT"; RP="$PWD"; mkdir -p "$J/t"; TS=tools/botlab/tests
for c in $H $O; do git cat-file -e "$c^{commit}" 2>/dev/null || git fetch -q origin b5-caldera-a6-15; git cat-file -e "$c^{commit}" 2>/dev/null || { echo "### $c is not here after a fetch: nothing run"; exit 1; }; done
X() { rm -rf "$2"; mkdir -p "$2"; git -C "$RP" archive "$1" | tar -x -C "$2"; ln -s "$RP/node_modules" "$2/node_modules"; }
slot() { while [ "$(jobs -rp | wc -l)" -ge 2 ]; do sleep 2; done; }
pg() { local v=$1 n=$2; shift 2; ( cd "$J/m-$v"; env WATCHDOG=3000000 "$@" tools/botlab/run.sh tools/botlab/page.cjs > "$J/t/$n.log" 2>&1 ); }
echo "### $(basename "$0") load $(sysctl -n vm.loadavg) | $H | $(date '+%F %H:%M')"
X $H "$J/m-new"; X $H "$J/m-old"; git -C "$RP" show $O:src/game/bubbleHold.js > "$J/m-old/src/game/bubbleHold.js"
for v in new old; do for hz in 60 30; do slot; pg $v $v-$hz MAP=caldera MODE=turf PAGE=$TS/bubble-push.js "PAGE_ARGS=only=crown,walls;hz=$hz" & done; done; slot; pg new hal MAP=halyard MODE=turf PAGE=$TS/bubble-push.js PAGE_ARGS=only=crown,walls & wait
for n in new-60 new-30 hal old-60 old-30; do f="$J/t/$n.log"; echo "== $n: $(grep -E '^RESULT|^WATCHDOG|HARNESS ERR|^console errors' "$f" | tr '\n' ' ') $(grep -c '^FAIL' "$f") FAIL"; grep -E '^(PASS|FAIL) (crown|walls)' "$f" | cut -c1-460; grep -qE '^RESULT' "$f" || tail -8 "$f" | cut -c1-300; done
cd "$RP"; rm -rf "$J"/m-*; echo "### done $(date +%H:%M)"
