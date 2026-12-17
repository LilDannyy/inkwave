#!/bin/bash
# kind: tests
# [b5-bluestone] JOB-37 (the lead's, written by the Mac mini helper): baselines at new-stages 8e78f191 (pinned) for the
# builders' before / after on this machine, the two PUBLIC BETA stages. No fixes expected.
#   Bluestone: eras-jump 'frames' x10 alone (eras-frames.cjs: per run the worst frame of each jump, every frame >= 100 ms);
#     net-eras x3 and the lagged run (the Iron Bridge cells that differ); one Turf War 3:00 (the ERAS lines); one match
#     each of zones, tower and bazookarp (stuck episodes, where); a bazookarp load's console lines at EVERY level (a copy of
#     karp-match.cjs with its warn/error filter lifted: the missing bake is a console.debug) and stage-audit bazookarp
#   Highmark: lava.js x6 (F8c and F10 counted); lava-match.js for turf 3:00, zones 5:00, tower 5:00, bazookarp 5:00
set -u
J="$JOB_OUT"; M="$J/m"; mkdir -p "$M" "$J/t"
git archive 8e78f191 | tar -x -C "$M"; ln -s "$PWD/node_modules" "$M/node_modules"
cp tools/botlab/jobs/batch5/bluestone/eras-frames.cjs "$J/eras-frames.cjs"
R=tools/botlab/run.sh
cd "$M" || exit 1
L() { sysctl -n vm.loadavg; }
echo "### JOB-37 baselines on new-stages $(git -C "$OLDPWD" rev-parse --short 8e78f191) (pinned) load $(L)"
pg() { local n=$1; shift; env "$@" WATCHDOG=900000 $R tools/botlab/page.cjs > "$J/t/$n.log" 2>&1; }
res() { echo "$(grep -E '^RESULT|^WATCHDOG|HARNESS ERR' "$J/t/$1.log" | tr '\n' ' ') $(grep -c '^FAIL' "$J/t/$1.log") FAIL"; }
echo "======== BLUESTONE"
# eras-jump frames x10, one at a time
for k in 1 2 3 4 5 6 7 8 9 10; do pg frames-$k MAP=bluestone PAGE=tools/botlab/tests/eras-jump.js PAGE_ARGS='only=frames'; echo "   frames-$k load $(L)"; done
echo "== eras-jump frames x10 (main [ms, J+s, phase, programs, eraUpd, heapMB] | bravo / sunset [ms, J+s, eraUpd, render, rest, prog, tex, geo])"
node "$J/eras-frames.cjs" "$J"/t/frames-{1,2,3,4,5,6,7,8,9,10}.log
grep -h '^FAIL' "$J"/t/frames-*.log | cut -c1-160 | sort | uniq -c
# net-eras x3, then the lagged run
for k in 1 2 3; do CLIENTS=2 URLQ=wipstages WIPSTAGES=1 NET=tools/botlab/tests/net-eras.cjs WATCHDOG=1200000 $R tools/botlab/netpage.cjs > "$J/t/net-$k.log" 2>&1; done
CLIENTS=2 URLQ='wipstages&netlag=150&netjitter=50' WIPSTAGES=1 NET=tools/botlab/tests/net-eras.cjs NET_ARGS='only=turf' WATCHDOG=1200000 $R tools/botlab/netpage.cjs > "$J/t/net-lag.log" 2>&1
for n in net-1 net-2 net-3 net-lag; do echo "== $n: $(res $n) | Iron Bridge $(grep -E 'Iron Bridge' "$J/t/$n.log" | grep -oE '"cells":[0-9]+,"inked":[0-9]+,"differ":[0-9]+' | tr '\n' ' ')"; grep -E '^FAIL' "$J/t/$n.log" | cut -c1-400 | head -4; done
# the matches (side by side, sim time)
MAP=bluestone MODE=turf SECS=180 $R tools/botlab/match.cjs > "$J/t/b-turf.log" 2>&1 &
MAP=bluestone MODE=zones $R tools/botlab/match.cjs > "$J/t/b-zones.log" 2>&1 &
MAP=bluestone $R tools/botlab/tower-match.cjs > "$J/t/b-tower.log" 2>&1 &
wait
MAP=bluestone $R tools/botlab/karp-match.cjs > "$J/t/b-karp.log" 2>&1 &
cp tools/botlab/karp-match.cjs "$J/karp-console.cjs"
perl -pi -e 's/\/error\|warn\/i\.test\(String\(e\.level\)\)/true/; s/uniq\.slice\(0, 20\)/uniq.slice(0, 60)/' "$J/karp-console.cjs"
cp "$J/karp-console.cjs" tools/botlab/karp-console.cjs
MAP=bluestone DUR=30 OTMAX=5 $R tools/botlab/karp-console.cjs > "$J/t/b-karp-console.log" 2>&1 &
pg b-audit-karp MAP=bluestone MODE=bazookarp PAGE=tools/botlab/tests/stage-audit.js &
wait
for n in b-turf b-zones b-tower b-karp; do f="$J/t/$n.log"
  echo "== $n: $(grep -E '^RESULT|^WATCHDOG|HARNESS|MAP MISMATCH' "$f" | grep -v RESULT_JSON | tr '\n' ' ' | cut -c1-240)"
  grep -E '^   (ERAS|stuck |STUCK|carrier-stuck|side-stuck)' "$f" | cut -c1-420; grep -E '^CONSOLE' "$f"; done
echo "== bazookarp load on bluestone, console lines at every level (30 s match): $(grep -E '^CONSOLE' "$J/t/b-karp-console.log")"; grep -A60 '^CONSOLE' "$J/t/b-karp-console.log" | tail -n +2 | cut -c1-300
echo "== stage-audit bluestone bazookarp: $(res b-audit-karp)"; grep -E '^(PASS|FAIL) lightmap' "$J/t/b-audit-karp.log" | cut -c1-200
echo "======== HIGHMARK"
pg lavajs-1 MAP=caldera PAGE=tools/botlab/tests/lava.js & pg lavajs-2 MAP=caldera PAGE=tools/botlab/tests/lava.js & pg lavajs-3 MAP=caldera PAGE=tools/botlab/tests/lava.js & wait
pg lavajs-4 MAP=caldera PAGE=tools/botlab/tests/lava.js & pg lavajs-5 MAP=caldera PAGE=tools/botlab/tests/lava.js & pg lavajs-6 MAP=caldera PAGE=tools/botlab/tests/lava.js & wait
for k in 1 2 3 4 5 6; do echo "== lavajs-$k: $(res lavajs-$k)"; grep -E '^FAIL' "$J/t/lavajs-$k.log" | cut -c1-300; done
echo "== lava.js x6: F8c failed in $(grep -l '^FAIL F8c' "$J"/t/lavajs-*.log | wc -l | tr -d ' ') of 6, F10 in $(grep -l '^FAIL F10' "$J"/t/lavajs-*.log | wc -l | tr -d ' ') of 6"
pg c-turf MAP=caldera MODE=turf PAGE=tools/botlab/tests/lava-match.js PAGE_ARGS='mode=turf;secs=180' & pg c-zones MAP=caldera MODE=zones PAGE=tools/botlab/tests/lava-match.js PAGE_ARGS='mode=zones' & wait
pg c-tower MAP=caldera MODE=tower PAGE=tools/botlab/tests/lava-match.js PAGE_ARGS='mode=tower;secs=300' & pg c-karp MAP=caldera MODE=bazookarp PAGE=tools/botlab/tests/lava-match.js PAGE_ARGS='mode=bazookarp;secs=300' & wait
for n in c-turf c-zones c-tower c-karp; do echo "== $n: $(res $n)"; grep -E '^(PASS|FAIL) ((turf|zones|tower|bazookarp) [0-9]+:|no bot drowned|no falls|stuck|the match)' "$J/t/$n.log" | cut -c1-600; grep -E '^FAIL' "$J/t/$n.log" | grep -vE 'lava splats|no bot drowned|no falls|stuck|the match' | cut -c1-200; done
cd "$OLDPWD"; rm -r "$M"
echo "### done load $(L)"
