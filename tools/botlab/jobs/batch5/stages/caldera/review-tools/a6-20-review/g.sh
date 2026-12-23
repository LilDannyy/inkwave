cd /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-20-review; J=/Users/danielosling/Desktop/1/st-b5-caldera-crown/tools/botlab/jobs/batch5/stages/caldera/review-tools; P=$J/a6-15/page-turf.mjs
until [ -f runs/doneF ]; do sleep 2; done
B="park=1;src=placed;how=stand,press,walk;n=300;show=30;spread=3;rad=1.8;hz=30;seed=556"
SEED=632 ./n.sh trc2 tr3-race5 $P $PWD/my-sink-tr.js caldera "$B;how=stand;trk=race5,71.536;trn=150;all=1"
SEED=632 ./n.sh trc2 tr3-race1 $P $PWD/my-sink-tr.js caldera "$B;trk=race1~,71.299;trn=100;all=1"
SEED=632 ./n.sh fix s-more30-fix $P $PWD/my-sink.js caldera "$B"
SEED=632 ./n.sh before s-more30-before $P $PWD/my-sink.js caldera "$B"
echo done > runs/doneG
