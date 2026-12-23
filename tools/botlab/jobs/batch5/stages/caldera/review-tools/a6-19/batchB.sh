cd /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-19; P=/Users/danielosling/Desktop/1/st-b5-caldera-crown/tools/botlab/jobs/batch5/stages/caldera/review-tools/a6-15/page-turf.mjs
SEED=92 ./n.sh after full-hal $P /Users/danielosling/Desktop/1/st-b5-caldera-crown/tools/botlab/tests/bubble-push.js halyard ""
for h in 60 30; do SEED=21 ./n.sh after a-pl$h $P /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-19/fall.js caldera "n=80;seed=77001;only=placed;ph=fall;fall=67;hz=$h"; done
for r in before after; do SEED=21 ./n.sh $r $r-pl120 $P /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-19/fall.js caldera "n=20;seed=77001;ph=fall;fall=67;hz=120"; done
for r in before after; do for s in 17 23; do for m in caldera halyard; do SEED=$s MAPID=$m ./n.sh $r hash-$r-$m-$s /Users/danielosling/Desktop/1/st-b5-caldera-crown/tools/botlab/jobs/batch5/stages/caldera/review-tools/a6-15/hash.mjs; done; done; done
SEED=32 ./n.sh after whal60 $P /Users/danielosling/Desktop/1/st-b5-caldera-crown/tools/botlab/jobs/batch5/stages/caldera/review-tools/a6-15-review/my-wall.js halyard "n=60;hz=60;seed=77"
SEED=34 ./n.sh after whal30 $P /Users/danielosling/Desktop/1/st-b5-caldera-crown/tools/botlab/jobs/batch5/stages/caldera/review-tools/a6-15-review/my-wall.js halyard "n=60;hz=30;seed=5005"
echo doneB
