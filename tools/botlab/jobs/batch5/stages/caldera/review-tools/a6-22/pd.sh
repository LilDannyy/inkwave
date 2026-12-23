# lane 2 after pp.sh old: hashes, the builder's twelve ordered runs of A6.20 on the new file with counters
cd /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-22; J=/Users/danielosling/Desktop/1/st-b5-caldera-crown/tools/botlab/jobs/batch5/stages/caldera/review-tools; P=$J/a6-15/page-turf.mjs
until [ -f runs/doneP-old ]; do sleep 2; done
for s in 17 23; do for m in caldera halyard; do SEED=$s MAPID=$m ./n.sh new hash-new-$m-$s $J/a6-15/hash.mjs; done; done
A="src=placed;how=stand,press;n=300;show=40"
for s in 5077 74 1201; do for h in 30 60; do SEED=401 ./n.sh dbg p2-park$h-$s $P $PWD/park-dg.js caldera "park=1;$A;hz=$h;seed=$s"; done; done
for s in 5078 1202 75; do for h in 60 30; do SEED=402 ./n.sh dbg p2-age$h-$s $P $PWD/age-dg.js caldera "age=4;$A;hz=$h;seed=$s"; done; done
SEED=628 ./n.sh old wcal120-old $P $J/a6-15-review/my-wall.js caldera "n=16;hz=120;seed=913"
echo done > runs/doneD
