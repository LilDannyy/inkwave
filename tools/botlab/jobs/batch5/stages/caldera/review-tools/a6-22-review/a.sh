cd /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-22-review; P=/Users/danielosling/Desktop/1/st-b5-caldera-crown/tools/botlab/jobs/batch5/stages/caldera/review-tools/a6-15/page-turf.mjs
go() { for t in old head; do SEED=$1 ./n.sh $t k-$2-$t $P /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-22-review/rev-sink.js caldera "$3;how=stand,press,walk,slide,away,mix;rad=2;spread=3;show=60"; done; }
go 901 park60 "park=1;src=placed;n=80;hz=60;seed=4711"
go 902 park30 "park=1;src=placed;n=100;hz=30;seed=4712"
go 903 fresh60 "src=blown,placed;n=40;hz=60;seed=4713"
go 904 age30 "age=2;src=placed;n=80;hz=30;seed=4714"
go 905 park120 "park=1;src=placed;n=50;hz=120;seed=4715"
go 906 fresh120 "src=blown;n=30;hz=120;seed=4716"
go 907 one60 "park=1;nb=1;src=placed;n=80;hz=60;seed=4717"
echo done > runs/doneA
