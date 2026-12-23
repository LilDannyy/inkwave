# the search's way: dbg (away from the bubble first), dbgx (+x first), dbgw (the wall's way first)
cd /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-22; P=/Users/danielosling/Desktop/1/st-b5-caldera-crown/tools/botlab/jobs/batch5/stages/caldera/review-tools/a6-15/page-turf.mjs
t=$1
SEED=632 ./n.sh $t dir30-$t $P $PWD/my-sink.js caldera "park=1;src=placed;how=press,walk;n=400;show=40;spread=3;rad=1.8;hz=30;seed=901"
SEED=611 ./n.sh $t dir60-$t $P $PWD/my-sink.js caldera "park=1;src=placed;how=press,walk;n=400;show=40;spread=3;rad=1.8;hz=60;seed=902"
