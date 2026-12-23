# pp.sh <tree>: the paired sink page, the reviewer's six seeds each at 60, 30 and 120 Hz (its own trial numbers at its own rate)
cd /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-22; P=/Users/danielosling/Desktop/1/st-b5-caldera-crown/tools/botlab/jobs/batch5/stages/caldera/review-tools/a6-15/page-turf.mjs
t=$1; go() { SEED=$1 ./n.sh $t p-$2-$3-$t $P $PWD/sink-p.js caldera "$4;hz=$3;how=stand,press,walk;show=60"; }
R="spread=2.4;rad=1.8"; S="spread=3;rad=1.8"
go 631 s555 60 "park=1;src=placed;n=300;$S;seed=555"; go 613 s16180 60 "age=3;src=placed,blown;n=160;$R;seed=16180"
go 611 s31337 60 "park=1;src=placed;n=160;$R;seed=31337"; go 612 s27182 30 "park=1;nb=1;src=placed;n=160;$R;seed=27182"; go 614 s14142 120 "park=1;nb=1;src=placed;n=100;seed=14142"; go 632 s556 30 "park=1;src=placed;n=300;$S;seed=556"
for h in 30 120; do go 611 s31337 $h "park=1;src=placed;n=100;$R;seed=31337"; go 613 s16180 $h "age=3;src=placed,blown;n=60;$R;seed=16180"; go 631 s555 $h "park=1;src=placed;n=100;$S;seed=555"; done
for h in 60 120; do go 612 s27182 $h "park=1;nb=1;src=placed;n=100;$R;seed=27182"; go 632 s556 $h "park=1;src=placed;n=100;$S;seed=556"; done
for h in 60 30; do go 614 s14142 $h "park=1;nb=1;src=placed;n=100;seed=14142"; done
echo done > runs/doneP-$t
