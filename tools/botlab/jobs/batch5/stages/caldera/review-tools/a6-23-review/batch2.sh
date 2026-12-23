#!/bin/bash
D=/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-23-review; W=/Users/danielosling/Desktop/1/st-b5-caldera-dash; R=/Users/danielosling/Desktop/1/st-b5-caldera-dash/tools/botlab/jobs/batch5/stages/caldera/review-tools; T=/Users/danielosling/Desktop/1/st-b5-caldera-dash/tools/botlab/tests
while pgrep -f caldera-a6-23-review/batch1.sh >/dev/null; do sleep 3; done
export MODE=boss
$D/two.sh newrow page.mjs $T/sub-dash.js caldera boss; echo "newrow before/after"; grep -hE '^(RESULT|FAIL)' $D/log/newrow-b.txt $D/log/newrow-a.txt | cut -c1-700
for mo in stand walk turn charge; do MO=$mo FORCE=1 SEED2=881 NP=10 $D/two.sh ring-$mo $D/h/ring.mjs; for x in b a; do echo "== $x $(date +%T)"; grep -E '^(SUM|LAVA)' $D/log/ring-$mo-$x.txt; tail -1 $D/log/ring-$mo-$x.txt | cut -c1-200; done; done
MO=stand KIND=a SEED2=882 NP=8 $D/two.sh ring-air $D/h/ring.mjs; for x in b a; do echo "== $x"; grep -E '^(SUM|LAVA)' $D/log/ring-air-$x.txt; done
echo DONE
