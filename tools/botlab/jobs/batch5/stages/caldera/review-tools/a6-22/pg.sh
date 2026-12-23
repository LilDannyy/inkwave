cd /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-22; P=/Users/danielosling/Desktop/1/st-b5-caldera-crown/tools/botlab/jobs/batch5/stages/caldera/review-tools/a6-15/page-turf.mjs
until [ -f runs/doneF ]; do sleep 2; done
SEED=613 ./n.sh dbg tr-w28-dbg $P $PWD/sink-tr2.js caldera "age=3;src=placed;n=160;spread=2.4;rad=1.8;seed=16180;hz=60;how=stand,press,walk;show=60;key=placed/walk/kid/28"
SEED=632 ./n.sh dbg tr-r6-dbg $P $PWD/sink-tr2.js caldera "park=1;src=placed;n=100;spread=3;rad=1.8;seed=556;hz=60;how=stand,press,walk;show=60;key=placed/press/kid/59"
echo done > runs/doneG
