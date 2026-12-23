cd /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-20-review; J=/Users/danielosling/Desktop/1/st-b5-caldera-crown/tools/botlab/jobs/batch5/stages/caldera/review-tools; P=$J/a6-15/page-turf.mjs
until [ -f runs/doneC ]; do sleep 2; done
for t in d87 before head; do ./n.sh $t cost-$t /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-20/cost-old.mjs; ./n.sh $t costa-$t $J/a6-20/cost-aside.mjs; done
SEED=702 ./n.sh fix fix-full60 $P /Users/danielosling/Desktop/1/st-b5-caldera-crown/tools/botlab/tests/bubble-push.js caldera "hz=60;seed=8081"
SEED=611 ./n.sh fix s-park60-fix $P $PWD/my-sink.js caldera "park=1;src=placed;how=stand,press,walk;n=160;show=30;spread=2.4;rad=1.8;hz=60;seed=31337"
echo done > runs/doneF
