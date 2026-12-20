#!/bin/bash
# kind: tests
# after: JOB-45
# timeout: 4
# [b5-bluestone] JOB-46 = the lead's BEHAVIOUR record at b5-caldera-art 7a271ff2 (pinned), part D: matches, DIAG=1, 180 s.
#   caldera: Turf War x3, Zones x3, Tower x3 (DUR=180), Bazookarp x1 (DUR=180), through TEMP COPIES of match.cjs /
#   tower-match.cjs / karp-match.cjs patched by lava-deaths-hook.cjs (every lava death listed); then a Turf War each on
#   Halyard and Bluestone (bots.js, match.js's soft push and the Mitts kit changed for every stage). Printed: lava deaths,
#   splats by cause, stuck %, stuck episodes over 5 s (DIAG: every one of 2 s or more, with its plan), ISSUELOG rows,
#   CONSOLE, turf %. 2 at a time (16 GB: see JOB-44).
set -u
J="$JOB_OUT"; RP="$PWD"; mkdir -p "$J/t"
R=tools/botlab/run.sh
cp "$RP/tools/botlab/jobs/batch5/bluestone/lava-deaths-hook.cjs" "$J/"
git cat-file -e '7a271ff2^{commit}' 2>/dev/null || git fetch -q origin b5-caldera-art
L() { sysctl -n vm.loadavg | awk '{print $2}'; }
TOP() { ps -Ao pcpu,comm -r | sed -n '2,5p' | awk '{c=$1; $1=""; n=split($0,a,"/"); printf "%s%% %s; ", c, a[n]}'; }
BLK() { echo; echo "======== $1   [1-min load before: $(L) | top CPU: $(TOP)] $(date +%H:%M)"; }
X() { rm -rf "$2"; mkdir -p "$2"; git -C "$RP" archive "$1" | tar -x -C "$2"; ln -s "$RP/node_modules" "$2/node_modules"; }
slot() { while [ "$(jobs -rp | wc -l)" -ge 2 ]; do sleep 2; done; }
echo "### BEHAVIOUR record part D (JOB-46) load $(sysctl -n vm.loadavg) | b5-caldera-art 7a271ff2 (pinned) | $(date '+%F %H:%M')"
M="$J/m-7a"; X 7a271ff2 "$M"; cd "$M" || exit 1
for t in match tower-match karp-match; do cp tools/botlab/$t.cjs tools/botlab/$t-lava.cjs && node "$J/lava-deaths-hook.cjs" tools/botlab/$t-lava.cjs || exit 1; done

BLK "D. matches, DIAG=1, 180 s, 2 at a time"
for k in 1 2 3; do slot; env MAP=caldera MODE=turf SECS=180 DIAG=1 $R tools/botlab/match-lava.cjs > "$J/t/c-turf-$k.log" 2>&1 & done
for k in 1 2 3; do slot; env MAP=caldera MODE=zones SECS=180 DIAG=1 $R tools/botlab/match-lava.cjs > "$J/t/c-zones-$k.log" 2>&1 & done
for k in 1 2 3; do slot; env MAP=caldera DUR=180 DIAG=1 $R tools/botlab/tower-match-lava.cjs > "$J/t/c-tower-$k.log" 2>&1 & done
slot; env MAP=caldera DUR=180 DIAG=1 $R tools/botlab/karp-match-lava.cjs > "$J/t/c-karp-1.log" 2>&1 &
slot; env MAP=halyard MODE=turf SECS=180 DIAG=1 $R tools/botlab/match.cjs > "$J/t/h-turf.log" 2>&1 &
slot; env MAP=bluestone MODE=turf SECS=180 DIAG=1 $R tools/botlab/match.cjs > "$J/t/b-turf.log" 2>&1 &
wait
for n in c-turf-1 c-turf-2 c-turf-3 c-zones-1 c-zones-2 c-zones-3 c-tower-1 c-tower-2 c-tower-3 c-karp-1 h-turf b-turf; do f="$J/t/$n.log"
  echo "== $n: $(grep -E '^== |^RESULT karp|^WATCHDOG|HARNESS|MAP MISMATCH' "$f" | tr '\n' ' ' | cut -c1-360)"
  grep -E '^   (stuck [0-9.]+%|splats by cause|LAVA deaths|STUCK episodes|DIAG:|stuck \{|side-stuck|carrier-stuck|wall climbs|STRANDED|FRAME ERR)' "$f" | cut -c1-700
  grep -E '^      plan ' "$f" | head -10 | cut -c1-360
  grep -E '^CONSOLE' -A6 "$f" | cut -c1-300; done

cd "$RP"; rm -rf "$M"
echo; echo "### done load $(sysctl -n vm.loadavg) | top CPU: $(TOP)| $(date +%H:%M)"
