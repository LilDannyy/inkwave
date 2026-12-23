cd /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-20; P=/Users/danielosling/Desktop/1/st-b5-caldera-crown/tools/botlab/jobs/batch5/stages/caldera/review-tools/a6-15/page-turf.mjs; T=/Users/danielosling/Desktop/1/st-b5-caldera-crown/tools/botlab/tests/bubble-push.js; WL=/Users/danielosling/Desktop/1/st-b5-caldera-crown/tools/botlab/jobs/batch5/stages/caldera/review-tools/a6-15-review/my-wall.js
SEED=304 ./n.sh new full-cal60 $P $T caldera "hz=60;seed=331"
SEED=91 ./n.sh new full-cal30 $P $T caldera "hz=30"
SEED=306 ./n.sh new full-hal $P $T halyard "seed=57"
SEED=31 ./n.sh new wcal60 $P $WL caldera "n=60;hz=60;seed=411"
SEED=33 ./n.sh new wcal30 $P $WL caldera "n=60;hz=30;seed=9001"
SEED=33 ./n.sh new wcal120 $P $WL caldera "n=30;hz=120;seed=81"
SEED=32 ./n.sh new whal60 $P $WL halyard "n=60;hz=60;seed=77"
SEED=34 ./n.sh new whal30 $P $WL halyard "n=60;hz=30;seed=5005"
SEED=35 ./n.sh new whal120 $P $WL halyard "n=30;hz=120;seed=6023"
for s in 17 23; do for m in caldera halyard; do for r in old new; do SEED=$s MAPID=$m ./n.sh $r hash-$r-$m-$s /Users/danielosling/Desktop/1/st-b5-caldera-crown/tools/botlab/jobs/batch5/stages/caldera/review-tools/a6-15/hash.mjs; done; done; done
echo done > runs/doneA
