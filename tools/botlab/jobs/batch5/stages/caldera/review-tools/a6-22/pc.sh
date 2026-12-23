# the walls, the lookout, the whole bubble-push, the hashes, the builder's pages: new tree (old where no log exists)
cd /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-22; J=/Users/danielosling/Desktop/1/st-b5-caldera-crown/tools/botlab/jobs/batch5/stages/caldera/review-tools; P=$J/a6-15/page-turf.mjs; T=/Users/danielosling/Desktop/1/st-b5-caldera-crown/tools/botlab/tests/bubble-push.js; F=$J/a6-19-review/my-fall.js; WL=$J/a6-15-review/my-wall.js
until [ -f runs/doneP-new ]; do sleep 2; done
SEED=702 ./n.sh new full-cal60 $P $T caldera "hz=60;seed=8081"
SEED=703 ./n.sh new full-cal30 $P $T caldera "hz=30;seed=8082"
SEED=704 ./n.sh new full-hal $P $T halyard "seed=8083"
SEED=705 ./n.sh new fall60 $P $F caldera "n=20;hz=60;seed=5551"
SEED=706 ./n.sh new fall30 $P $F caldera "n=20;hz=30;seed=5552"
SEED=707 ./n.sh new fall120 $P $F caldera "n=10;hz=120;seed=5553"
SEED=623 ./n.sh new wcal60 $P $WL caldera "n=30;hz=60;seed=909"; SEED=624 ./n.sh new whal60 $P $WL halyard "n=30;hz=60;seed=910"
SEED=625 ./n.sh new wcal30 $P $WL caldera "n=30;hz=30;seed=911"; SEED=626 ./n.sh new whal30 $P $WL halyard "n=30;hz=30;seed=912"
SEED=628 ./n.sh new wcal120 $P $WL caldera "n=16;hz=120;seed=913"; SEED=628 ./n.sh new whal120 $P $WL halyard "n=16;hz=120;seed=914"
SEED=621 ./n.sh new st60 $P $J/a6-20/sink2.js caldera "hz=60;seed=2024"; SEED=622 ./n.sh new st30 $P $J/a6-20/sink2.js caldera "hz=30;seed=2025"
echo done > runs/doneC
