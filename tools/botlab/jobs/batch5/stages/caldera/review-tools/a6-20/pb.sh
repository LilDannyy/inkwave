cd /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-20; P=/Users/danielosling/Desktop/1/st-b5-caldera-crown/tools/botlab/jobs/batch5/stages/caldera/review-tools/a6-15/page-turf.mjs; F=/Users/danielosling/Desktop/1/st-b5-caldera-crown/tools/botlab/jobs/batch5/stages/caldera/review-tools/a6-19-review/my-fall.js
A="src=placed;how=stand,press;n=300;show=40"
SEED=401 ./n.sh new r-park60-74 $P /Users/danielosling/Desktop/1/st-b5-caldera-crown/tools/botlab/jobs/batch5/stages/caldera/review-tools/a6-19-review/my-park.js caldera "park=1;$A;hz=60;seed=74"
SEED=402 ./n.sh new r-age60-75 $P /Users/danielosling/Desktop/1/st-b5-caldera-crown/tools/botlab/jobs/batch5/stages/caldera/review-tools/a6-19-review/my-age.js caldera "age=4;$A;hz=60;seed=75"
SEED=301 ./n.sh new fall60 $P $F caldera "n=26;hz=60;seed=8123"
SEED=302 ./n.sh new fall30 $P $F caldera "n=26;hz=30;seed=4417"
SEED=303 ./n.sh new fall120 $P $F caldera "n=14;hz=120;seed=9901"
for s in 74 1201 5077; do for h in 60 30; do [ $s$h = 7460 ] || SEED=401 ./n.sh dbg p-park$h-$s $P /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-20/park-dg.js caldera "park=1;$A;hz=$h;seed=$s"; done; done
for s in 75 1202 5078; do for h in 60 30; do [ $s$h = 7560 ] || SEED=402 ./n.sh dbg p-age$h-$s $P /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-20/age-dg.js caldera "age=4;$A;hz=$h;seed=$s"; done; done
SEED=401 ./n.sh dbg p-park120-74 $P /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-20/park-dg.js caldera "park=1;src=placed;how=stand,press;n=150;show=40;hz=120;seed=74"
echo done > runs/doneB
