#!/bin/bash
# kind: balance
# Two matches per stage and mode. Six matches per mode in total.
set -eu
T=tools/botlab
export WATCHDOG=900000
for i in 1 2; do
 for mode in turf zones tower bazookarp; do
  h=match
  case "$mode" in tower) h=tower-match;; bazookarp) h=karp-match;; esac
  for id in breakwater coral switchback; do
   name="$id-$mode-$i"
   echo "== $name"
   MAP="$id" MODE="$mode" DIAG=1 OUT="$JOB_OUT/$name.json" "$T/run.sh" "$T/$h.cjs" > "$JOB_OUT/$name.log" 2>&1
   grep -E 'STUCK episodes|console errors|CONSOLE|FRAME ERRORS|WATCHDOG|HARNESS|RESULT_JSON' "$JOB_OUT/$name.log" | cut -c1-430 >> "$JOB_OUT/$id.txt" || echo "MISSING $name" >> "$JOB_OUT/$id.txt"
   echo "$name" >> "$JOB_OUT/$id.txt"
  done
 done
done
