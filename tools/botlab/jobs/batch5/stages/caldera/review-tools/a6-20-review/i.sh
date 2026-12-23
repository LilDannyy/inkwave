cd /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-20-review; J=/Users/danielosling/Desktop/1/st-b5-caldera-crown/tools/botlab/jobs/batch5/stages/caldera/review-tools; P=$J/a6-15/page-turf.mjs
SEED=632 ./n.sh fix2 s-more30-fix2 $P $PWD/my-sink.js caldera "park=1;src=placed;how=stand,press,walk;n=300;show=30;spread=3;rad=1.8;hz=30;seed=556"
SEED=611 ./n.sh fix2 s-park60-fix2 $P $PWD/my-sink.js caldera "park=1;src=placed;how=stand,press,walk;n=160;show=30;spread=2.4;rad=1.8;hz=60;seed=31337"
SEED=702 ./n.sh fix2 fix2-full60 $P /Users/danielosling/Desktop/1/st-b5-caldera-crown/tools/botlab/tests/bubble-push.js caldera "hz=60;seed=8081"
