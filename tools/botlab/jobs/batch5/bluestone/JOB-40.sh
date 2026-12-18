#!/bin/bash
# kind: tests
# timeout: 4
# [b5-bluestone] JOB-40 = the lead's JOB-39b (written by the Mac mini helper). Report only: nothing is fixed.
#   A. The test fix at new-stages 986bc9ed (net-karp-steps part=lag, 'lag 1': B fires until the host's meter has passed
#      -150, 2 s at most): part=lag x3 with the header's URLQ (netlag 150, jitter 60), x1 with no URLQ. Per run: RESULT,
#      'lag 1's {host, guest}, and every PASS / FAIL line (to see whether a later step moves).
#   B. Highmark's bot escapes on b5-caldera-art pinned at 0c036e48 (the builder's 7681f489 + the lead's notes; has 99b6e713)
#      1. lava-bots.js x5 (MAP=caldera MODE=turf, only=ledges,stones,edges,shelf,swim, WATCHDOG 2400000), ONE at a time,
#         nothing else from this job running: RESULT; every lava death (trial, who, weapon, brain mode, where, speed); the
#         swim check's fastest swim within 1 m of the lava and its trials over 8 m/s
#      2. lava-bots.js x3 more, each started at the same moment as one Turf War match on Halyard (match.cjs, SECS=180):
#         the same detail, plus the 1-min load every 30 s through the run and the match's own end
#      2x. (an extra, not asked) lava-bots.js x1 alone at PAGE_ARGS hz=15: lava-bots and match.cjs step sim time at a fixed
#         rate (30 Hz / 60 Hz), so machine load slows them but leaves each frame's dt as it is; hz=15 makes every sim frame
#         66.7 ms long
#      3. lava.js x3 (MAP=caldera MODE=turf, its header; WATCHDOG 1800000 against the header's 900000), one at a time:
#         RESULT and every FAIL line in full
#   The 1-minute load before each block and each run (and the top CPU users, Codex / ChatGPT among them).
set -u
J="$JOB_OUT"; RP="$PWD"; mkdir -p "$J/t" "$J/net"
R=tools/botlab/run.sh; TS=tools/botlab/tests; W2='autopilot&wipmodes'
cp "$RP/tools/botlab/jobs/batch5/bluestone/lava-bots-sum.cjs" "$J/lava-bots-sum.cjs"
git cat-file -e '986bc9ed^{commit}' 2>/dev/null || git fetch -q origin new-stages
git cat-file -e '0c036e48^{commit}' 2>/dev/null || git fetch -q origin b5-caldera-art
L() { sysctl -n vm.loadavg | awk '{print $2}'; }
TOP() { ps -Ao pcpu,comm -r | sed -n '2,5p' | awk '{c=$1; $1=""; n=split($0,a,"/"); printf "%s%% %s; ", c, a[n]}'; }
CG() { ps -Ao pcpu,comm | grep -iE 'codex|chatgpt' | grep -v grep | sort -rn | head -2 | awk '{c=$1; $1=""; n=split($0,a,"/"); printf "%s%% %s; ", c, a[n]}'; }
BLK() { echo; echo "======== $1   [1-min load before: $(L) | top CPU: $(TOP)| Codex/ChatGPT: $(CG)]"; }
res() { echo "$(grep -E '^RESULT|^WATCHDOG|HARNESS ERR' "$1" | tr '\n' ' ') $(grep -c '^FAIL' "$1") FAIL"; }
X() { rm -rf "$2"; mkdir -p "$2"; git -C "$RP" archive "$1" | tar -x -C "$2"; ln -s "$RP/node_modules" "$2/node_modules"; }   # a pinned tree
LAG1() { grep -E "^(PASS|FAIL) lag 1\." "$1" | head -1 | sed -E 's/^(PASS|FAIL) lag 1\..*  (\{.*)$/\1 \2/' | cut -c1-120; }
LBARGS='only=ledges,stones,edges,shelf,swim'
LB() { local n=$1 a=$2 lb=$(L) t0=$(date +%s); env MAP=caldera MODE=turf PAGE=$TS/lava-bots.js PAGE_ARGS="$a" WATCHDOG=2400000 $R tools/botlab/page.cjs > "$J/t/$n.log" 2>&1
  echo "== $n (load before $lb, wall $(( $(date +%s) - t0 )) s, PAGE_ARGS $a)"; node "$J/lava-bots-sum.cjs" "$J/t/$n.log"; }
echo "### JOB-39b (JOB-40) load $(sysctl -n vm.loadavg) | new-stages 986bc9ed, b5-caldera-art 0c036e48 (pinned)"

# ---------------------------------------------------------------- A. the test fix at 986bc9ed
BLK "A. net-karp-steps part=lag at new-stages 986bc9ed: x3 with URLQ netlag=150&netjitter=60, x1 with no URLQ"
M="$J/m-ns"; X 986bc9ed "$M"; cd "$M" || exit 1
for k in 1 2 3 4; do lb=$(L)
  if [ $k -le 3 ]; then n=lag-$k; env WATCHDOG=900000 CLIENTS=2 Q0=$W2 Q1=$W2 URLQ='netlag=150&netjitter=60' NET_ARGS='part=lag' NET=$TS/net-karp.cjs $R tools/botlab/netpage.cjs > "$J/net/$n.log" 2>&1
  else n=nolag-1; env WATCHDOG=900000 CLIENTS=2 Q0=$W2 Q1=$W2 NET_ARGS='part=lag' NET=$TS/net-karp.cjs $R tools/botlab/netpage.cjs > "$J/net/$n.log" 2>&1; fi
  echo "== $n (load before $lb): $(res "$J/net/$n.log") | lag 1: $(LAG1 "$J/net/$n.log")"
  grep -E '^(PASS|FAIL) ' "$J/net/$n.log" | cut -c1-260 | sed 's/^/   /'
done
cd "$RP"; rm -rf "$M"

# ---------------------------------------------------------------- B. Highmark at 0c036e48
M="$J/m-hm"; X 0c036e48 "$M"; cd "$M" || exit 1
BLK "B1. lava-bots.js x5 at 0c036e48, one at a time ($LBARGS, WATCHDOG 2400000)"
for k in 1 2 3 4 5; do LB lb-$k "$LBARGS"; done

BLK "B2. lava-bots.js x3 at 0c036e48, each beside one Turf War match on Halyard (match.cjs SECS=180) started at the same moment"
for k in 1 2 3; do lb=$(L); t0=$(date +%s)
  ( while :; do echo "$(( $(date +%s) - t0 )) $(L)"; sleep 30; done ) > "$J/t/load-$k.txt" 2>/dev/null & SP=$!
  ( env MAP=halyard MODE=turf SECS=180 $R tools/botlab/match.cjs > "$J/t/hal-$k.log" 2>&1; echo "$(( $(date +%s) - t0 ))" > "$J/t/hal-$k.end" ) & MP=$!
  LB lbload-$k "$LBARGS"
  wait $MP; kill $SP 2>/dev/null; wait $SP 2>/dev/null
  echo "   load before $lb | Halyard match ended at +$(cat "$J/t/hal-$k.end" 2>/dev/null || echo '?') s: $(grep -E '^RESULT_JSON' "$J/t/hal-$k.log" | cut -c1-90) | $(grep -E '^CONSOLE|STUCK episodes' "$J/t/hal-$k.log" | tr '\n' ' ' | cut -c1-120)"
  echo "   1-min load every 30 s (s since start: load): $(awk '{printf "%s:%s ", $1, $2}' "$J/t/load-$k.txt")"
  echo "   load max $(awk 'BEGIN{m=0}{if($2>m)m=$2}END{print m}' "$J/t/load-$k.txt"), mean $(awk '{s+=$2;n++}END{if(n)printf "%.2f", s/n}' "$J/t/load-$k.txt")"
done

BLK "B2x. (extra, not asked) lava-bots.js x1 alone at hz=15: every sim frame 66.7 ms"
LB lbhz15-1 "$LBARGS;hz=15"

BLK "B3. lava.js x3 at 0c036e48 (MAP=caldera MODE=turf, WATCHDOG 1800000), one at a time"
for k in 1 2 3; do lb=$(L); t0=$(date +%s)
  env MAP=caldera MODE=turf PAGE=$TS/lava.js WATCHDOG=1800000 $R tools/botlab/page.cjs > "$J/t/lava-$k.log" 2>&1
  echo "== lava-$k (load before $lb, wall $(( $(date +%s) - t0 )) s): $(res "$J/t/lava-$k.log")"
  grep -E '^FAIL ' "$J/t/lava-$k.log" | sed 's/^/   /'
done

cd "$RP"; rm -rf "$M"
echo; echo "### done load $(sysctl -n vm.loadavg) | top CPU: $(TOP)| Codex/ChatGPT: $(CG)"
