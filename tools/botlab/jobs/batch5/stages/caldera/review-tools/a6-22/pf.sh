cd /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-22; P=/Users/danielosling/Desktop/1/st-b5-caldera-crown/tools/botlab/jobs/batch5/stages/caldera/review-tools/a6-15/page-turf.mjs
until [ -f runs/doneE ]; do sleep 2; done
for t in olddbg dbg; do SEED=613 ./n.sh $t tr-thru-$t $P $PWD/sink-tr2.js caldera "age=3;src=placed,blown;n=60;spread=2.4;rad=1.8;seed=16180;hz=30;how=stand,press,walk;show=60;key=blown/press/squid/5"; done
echo done > runs/doneF
