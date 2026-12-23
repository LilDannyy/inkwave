cd /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-20-review; J=/Users/danielosling/Desktop/1/st-b5-caldera-crown/tools/botlab/jobs/batch5/stages/caldera/review-tools; P=$J/a6-15/page-turf.mjs
until [ -f runs/doneD ]; do sleep 2; done
for t in before head fix; do for h in 60 30; do SEED=641 ./n.sh $t lip$h-$t $P $PWD/my-lip.js caldera "hz=$h"; done; done
SEED=705 ./n.sh before fall60-before $P $J/a6-19-review/my-fall.js caldera "n=20;hz=60;seed=5551"
SEED=631 ./n.sh before s-more60-before $P $PWD/my-sink.js caldera "park=1;src=placed;how=stand,press,walk;n=300;show=30;spread=3;rad=1.8;hz=60;seed=555"
echo done > runs/doneE
