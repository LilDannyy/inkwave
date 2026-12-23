cd /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-22-review; P=/Users/danielosling/Desktop/1/st-b5-caldera-crown/tools/botlab/jobs/batch5/stages/caldera/review-tools/a6-15/page-turf.mjs
tr() { for t in dold dhead; do SEED=$1 ./n.sh $t tr-$2-$t $P /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-22-review/$3 caldera "$4;show=60"; done; }
until [ -f runs/doneB ]; do sleep 2; done
A="age=2;src=placed;n=80;hz=30;seed=4714;how=stand,press,walk,slide,away,mix;rad=2;spread=3"
tr 904 died27 tr-rev-sink.js "$A;key=placed/mix/squid/27"
tr 904 deep53 tr-rev-sink.js "$A;key=placed/walk/kid/53"
tr 903 long27 tr-rev-sink.js "src=blown,placed;n=40;hz=60;seed=4713;how=stand,press,walk,slide,away,mix;rad=2;spread=3;key=placed/slide/kid/27"
echo done > runs/doneD
