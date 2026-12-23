cd /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-20-review; J=/Users/danielosling/Desktop/1/st-b5-caldera-crown/tools/botlab/jobs/batch5/stages/caldera/review-tools; P=$J/a6-15/page-turf.mjs; WL=$J/a6-15-review/my-wall.js
until [ -f runs/doneA ]; do sleep 2; done
A="how=stand,press,walk;n=160;show=30;spread=2.4;rad=1.8"
SEED=611 ./n.sh trc tr-race5 $P $PWD/my-sink-tr.js caldera "park=1;src=placed;$A;hz=60;seed=31337;trk=race5~,71.231;trn=110"
SEED=611 ./n.sh trc tr-race1 $P $PWD/my-sink-tr.js caldera "park=1;src=placed;$A;hz=60;seed=31337;trk=race1,71.34;trn=110"
for t in head before; do SEED=621 ./n.sh $t st60-$t $P $J/a6-20/sink2.js caldera "hz=60;seed=2024"; SEED=622 ./n.sh $t st30-$t $P $J/a6-20/sink2.js caldera "hz=30;seed=2025"; done
for t in head before; do SEED=623 ./n.sh $t wcal60-$t $P $WL caldera "n=30;hz=60;seed=909"; SEED=624 ./n.sh $t whal60-$t $P $WL halyard "n=30;hz=60;seed=910"; done
for t in head before; do SEED=625 ./n.sh $t wcal30-$t $P $WL caldera "n=30;hz=30;seed=911"; SEED=626 ./n.sh $t whal30-$t $P $WL halyard "n=30;hz=30;seed=912"; done
SEED=627 ./n.sh head wcal120-head $P $WL caldera "n=16;hz=120;seed=913"; SEED=628 ./n.sh head whal120-head $P $WL halyard "n=16;hz=120;seed=914"
echo done > runs/doneC
