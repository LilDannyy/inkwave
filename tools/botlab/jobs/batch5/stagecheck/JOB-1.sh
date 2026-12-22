#!/bin/bash
# kind: tests
# Fixed-resolution comparison, one game at a time with fresh profiles.
set -eu
T=tools/botlab
for t in day dusk; do
 echo "== performance $t"
 W=1600 H=900 MAP=halyard WATCHDOG=900000 FRESH=1 PAGE_ARGS="$t" PAGE="$T/jobs/batch5/stagecheck/fixed.js" "$T/run.sh" "$T/page.cjs" > "$JOB_OUT/perf-$t.log" 2>&1
 grep -E '^(PASS perf|FAIL|HARNESS|WATCHDOG|RESULT |console errors:)' "$JOB_OUT/perf-$t.log" | tee "$JOB_OUT/perf-$t.txt"
done
