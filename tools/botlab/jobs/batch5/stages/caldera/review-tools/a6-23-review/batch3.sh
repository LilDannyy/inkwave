#!/bin/bash
D=/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-23-review; W=/Users/danielosling/Desktop/1/st-b5-caldera-dash; R=/Users/danielosling/Desktop/1/st-b5-caldera-dash/tools/botlab/jobs/batch5/stages/caldera/review-tools; T=/Users/danielosling/Desktop/1/st-b5-caldera-dash/tools/botlab/tests
while pgrep -f 'caldera-a6-23-review/batch[12].sh' >/dev/null; do sleep 3; done
export MODE=boss
for s in 7401 7402 7403 7404 7405 7406 7407 7408 7409 7410; do SEED=$s SUB=dash $D/two.sh dm-$s $R/node/dashm.mjs; done
for s in 7421 7422 7423; do SEED=$s SUB=dash WEAPON=blade $D/two.sh dm-$s $R/node/dashm.mjs; done
echo dashm done
($D/run.sh $W page.mjs $T/boss-push.js caldera only=rolls > $D/log/bp-rolls.txt 2>&1) & $D/run.sh $W page.mjs $T/boss-push.js caldera "" > $D/log/bp-def.txt 2>&1 & wait
grep -hE '^(RESULT|FAIL)' $D/log/bp-rolls.txt $D/log/bp-def.txt | cut -c1-300
echo DONE
