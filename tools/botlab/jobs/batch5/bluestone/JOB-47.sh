#!/bin/bash
# kind: tests
# after: JOB-46
# timeout: 4
# [b5-bluestone] JOB-47 = the lead's BEHAVIOUR record at b5-caldera-art 7a271ff2 (pinned), A2's boss-wedge again: in JOB-43 both
# boss-wedge runs hit the 20-minute watchdog I gave them (load 55-105: my own extra runs beside the runner's three were swapping;
# a harness timeout, no result). Here x2 side by side, nothing else of ours running, WATCHDOG 90 min.
set -u
J="$JOB_OUT"; RP="$PWD"; mkdir -p "$J/t"
R=tools/botlab/run.sh; TS=tools/botlab/tests
git cat-file -e '7a271ff2^{commit}' 2>/dev/null || git fetch -q origin b5-caldera-art
L() { sysctl -n vm.loadavg | awk '{print $2}'; }
X() { rm -rf "$2"; mkdir -p "$2"; git -C "$RP" archive "$1" | tar -x -C "$2"; ln -s "$RP/node_modules" "$2/node_modules"; }
echo "### BEHAVIOUR record A2 again: boss-wedge x2 (JOB-47) load $(sysctl -n vm.loadavg) | b5-caldera-art 7a271ff2 (pinned) | $(date '+%F %H:%M')"
M="$J/m-7a"; X 7a271ff2 "$M"; cd "$M" || exit 1
for k in 1 2; do ( t0=$(date +%s); lb=$(L); env MAP=caldera MODE=boss PAGE=$TS/boss-wedge.js WATCHDOG=5400000 $R tools/botlab/page.cjs > "$J/t/wedge-$k.log" 2>&1
  echo "load before $lb, wall $(( $(date +%s) - t0 )) s" > "$J/t/wedge-$k.wall" ) & done; wait
for k in 1 2; do f="$J/t/wedge-$k.log"; echo "== wedge-$k ($(cat "$J/t/wedge-$k.wall")): $(grep -E '^RESULT|^WATCHDOG|HARNESS ERR' "$f" | tr '\n' ' ') $(grep -c '^FAIL' "$f") FAIL"
  grep -E '^(PASS|FAIL) ' "$f" | cut -c1-700 | sed 's/^/   /'; done
cd "$RP"; rm -rf "$M"
echo; echo "### done load $(sysctl -n vm.loadavg) | $(date +%H:%M)"
