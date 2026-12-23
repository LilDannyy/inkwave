cd /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-22-review; P=/Users/danielosling/Desktop/1/st-b5-caldera-crown/tools/botlab/jobs/batch5/stages/caldera/review-tools/a6-15/page-turf.mjs
until [ -f runs/doneA ]; do sleep 2; done
go() { for t in old head; do SEED=$1 ./n.sh $t k-$2-$t $P /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-22-review/rev-tgt.js caldera "tgt=1;$3;rad=2;show=60"; done; }
go 961 t60 "park=1;src=placed;how=stand,press,walk,slide,away,mix;n=120;hz=60;seed=8111;spread=3"
go 962 t30 "park=1;src=placed;how=stand,press,walk,slide,away,mix;n=120;hz=30;seed=8112;spread=3"
go 963 t120 "park=1;src=placed;how=stand,press,walk,slide,mix;n=60;hz=120;seed=8113;spread=3"
go 964 tb30 "src=blown;how=stand,press,walk,slide;n=80;hz=30;seed=8114;spread=3"
go 965 ta60 "age=3;src=placed;how=stand,press,walk,slide;n=100;hz=60;seed=8115;spread=4"
echo done > runs/doneC
