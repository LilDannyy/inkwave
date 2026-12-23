cd /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-20-review; J=/Users/danielosling/Desktop/1/st-b5-caldera-crown/tools/botlab/jobs/batch5/stages/caldera/review-tools; P=$J/a6-15/page-turf.mjs
until [ -f runs/doneB ]; do sleep 2; done
A="how=stand,press,walk;n=160;show=30;spread=2.4;rad=1.8"
SEED=611 ./n.sh trc2 tr2-race5 $P $PWD/my-sink-tr.js caldera "park=1;src=placed;$A;hz=60;seed=31337;trk=race5~,71.231;trn=30"
SEED=613 ./n.sh trc2 tr2-thru $P $PWD/my-sink-tr.js caldera "age=3;src=placed;$A;hz=60;seed=16180;trk=race1,73.553;trn=130;all=1"
SEED=631 ./n.sh head s-more60-head $P $PWD/my-sink.js caldera "park=1;src=placed;how=stand,press,walk;n=300;show=30;spread=3;rad=1.8;hz=60;seed=555"
SEED=632 ./n.sh head s-more30-head $P $PWD/my-sink.js caldera "park=1;src=placed;how=stand,press,walk;n=300;show=30;spread=3;rad=1.8;hz=30;seed=556"
echo done > runs/doneD
