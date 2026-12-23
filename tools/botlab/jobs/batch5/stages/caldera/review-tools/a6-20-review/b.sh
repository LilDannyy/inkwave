cd /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-20-review; J=/Users/danielosling/Desktop/1/st-b5-caldera-crown/tools/botlab/jobs/batch5/stages/caldera/review-tools; P=$J/a6-15/page-turf.mjs; T=/Users/danielosling/Desktop/1/st-b5-caldera-crown/tools/botlab/tests/bubble-push.js; F=$J/a6-19-review/my-fall.js
SEED=701 ./n.sh before stone-old $P $T caldera "only=stone"
SEED=701 ./n.sh head stone-new $P $T caldera "only=stone"
SEED=702 ./n.sh head full-cal60 $P $T caldera "hz=60;seed=8081"
SEED=703 ./n.sh head full-cal30 $P $T caldera "hz=30;seed=8082"
SEED=704 ./n.sh head full-hal $P $T halyard "seed=8083"
for m in caldera halyard; do for r in d87 head; do SEED=41 MAPID=$m ./n.sh $r hash-$r-$m-41 $J/a6-15/hash.mjs; done; done
SEED=705 ./n.sh head fall60 $P $F caldera "n=20;hz=60;seed=5551"
SEED=706 ./n.sh head fall30 $P $F caldera "n=20;hz=30;seed=5552"
SEED=707 ./n.sh head fall120 $P $F caldera "n=10;hz=120;seed=5553"
echo done > runs/doneB
