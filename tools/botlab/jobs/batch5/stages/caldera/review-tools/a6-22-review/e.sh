cd /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-22-review; P=/Users/danielosling/Desktop/1/st-b5-caldera-crown/tools/botlab/jobs/batch5/stages/caldera/review-tools/a6-15/page-turf.mjs
until [ -f runs/doneD ]; do sleep 2; done
K="tgt=1;park=1;src=placed;n=120;hz=60;seed=8111;spread=3;rad=2"; H="how=stand,press,walk,slide,away,mix"
SEED=961 ./n.sh dhead tr-r4 $P /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-22-review/tr-rev-tgt.js caldera "$K;$H;key=placed/press/kid/120"
SEED=961 ./n.sh dhead tr-s34 $P /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-22-review/tr-rev-tgt.js caldera "$K;$H;key=placed/slide/kid/34"
SEED=961 ./n.sh dhead tr-s44 $P /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-22-review/tr-rev-tgt.js caldera "$K;$H;key=placed/slide/kid/44"
echo done > runs/doneE
