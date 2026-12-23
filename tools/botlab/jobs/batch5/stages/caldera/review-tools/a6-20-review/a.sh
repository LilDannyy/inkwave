cd /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-20-review; P=/Users/danielosling/Desktop/1/st-b5-caldera-crown/tools/botlab/jobs/batch5/stages/caldera/review-tools/a6-15/page-turf.mjs
A="how=stand,press,walk;n=160;show=30;spread=2.4;rad=1.8"
for t in head before; do SEED=611 ./n.sh $t s-park60-$t $P $PWD/my-sink.js caldera "park=1;src=placed;$A;hz=60;seed=31337"; done
for t in head before; do SEED=612 ./n.sh $t s-one30-$t $P $PWD/my-sink.js caldera "park=1;nb=1;src=placed;$A;hz=30;seed=27182"; done
for t in head before; do SEED=613 ./n.sh $t s-age60-$t $P $PWD/my-sink.js caldera "age=3;src=placed,blown;$A;hz=60;seed=16180"; done
for t in head before; do SEED=614 ./n.sh $t s-one120-$t $P $PWD/my-sink.js caldera "park=1;nb=1;src=placed;how=stand,press,walk;n=100;show=30;hz=120;seed=14142"; done
echo done > runs/doneA
