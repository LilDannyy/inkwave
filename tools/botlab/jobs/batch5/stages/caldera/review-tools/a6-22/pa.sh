# lane 1: the reviewer's my-sink.js, its six seeds as it ran them (new; the old tree's logs are the reviewer's s-*-head), then each seed at the two other rates on dbg (the new file + counters)
cd /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-22; P=/Users/danielosling/Desktop/1/st-b5-caldera-crown/tools/botlab/jobs/batch5/stages/caldera/review-tools/a6-15/page-turf.mjs
W="how=stand,press,walk;show=60;rad=1.8"
go() { SEED=$1 ./n.sh $2 $3 $P $PWD/my-sink.js caldera "$4;$W"; }
go 611 new s-park60-new "park=1;src=placed;n=160;spread=2.4;hz=60;seed=31337"
go 612 new s-one30-new "park=1;nb=1;src=placed;n=160;spread=2.4;hz=30;seed=27182"
go 613 new s-age60-new "age=3;src=placed,blown;n=160;spread=2.4;hz=60;seed=16180"
go 614 new s-one120-new "park=1;nb=1;src=placed;n=100;hz=120;seed=14142"
go 631 new s-more60-new "park=1;src=placed;n=300;spread=3;hz=60;seed=555"
go 632 new s-more30-new "park=1;src=placed;n=300;spread=3;hz=30;seed=556"
echo done > runs/doneA
