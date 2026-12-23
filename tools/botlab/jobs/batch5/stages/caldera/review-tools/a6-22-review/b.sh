cd /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-22-review; P=/Users/danielosling/Desktop/1/st-b5-caldera-crown/tools/botlab/jobs/batch5/stages/caldera/review-tools/a6-15/page-turf.mjs; T=/Users/danielosling/Desktop/1/st-b5-caldera-crown/tools/botlab/tests/bubble-push.js; WL=/Users/danielosling/Desktop/1/st-b5-caldera-crown/tools/botlab/jobs/batch5/stages/caldera/review-tools/a6-15-review/my-wall.js; F=/Users/danielosling/Desktop/1/st-b5-caldera-crown/tools/botlab/jobs/batch5/stages/caldera/review-tools/a6-19-review/my-fall.js
SEED=921 ./n.sh old stone-old $P $T caldera "only=stone"
SEED=922 ./n.sh head full-cal60 $P $T caldera "hz=60;seed=6101"
for t in old head; do SEED=931 ./n.sh $t wcal60-$t $P $WL caldera "n=24;hz=60;seed=6201"; SEED=932 ./n.sh $t whal30-$t $P $WL halyard "n=24;hz=30;seed=6202"; done
for m in caldera halyard; do for r in d87 head; do SEED=67 MAPID=$m ./n.sh $r hash-$r-$m /Users/danielosling/Desktop/1/st-b5-caldera-crown/tools/botlab/jobs/batch5/stages/caldera/review-tools/a6-15/hash.mjs; done; done
SEED=923 ./n.sh head full-cal30 $P $T caldera "hz=30;seed=6102"
SEED=924 ./n.sh head full-hal $P $T halyard "seed=6103"
for t in old head; do SEED=933 ./n.sh $t wcal120-$t $P $WL caldera "n=10;hz=120;seed=6203"; SEED=934 ./n.sh $t whal60-$t $P $WL halyard "n=20;hz=60;seed=6204"; SEED=935 ./n.sh $t wcal30-$t $P $WL caldera "n=20;hz=30;seed=6205"; SEED=936 ./n.sh $t whal120-$t $P $WL halyard "n=10;hz=120;seed=6206"; done
for t in old head; do for h in 60 30 120; do SEED=941 ./n.sh $t fall$h-$t $P $F caldera "n=10;hz=$h;seed=63$h"; done; SEED=942 ./n.sh $t rise$t $P $F caldera "n=12;hz=60;seed=6401;t0=28;t1=40"; done
for t in old head; do for h in 60 30 120; do SEED=951 ./n.sh $t st$h-$t $P /Users/danielosling/Desktop/1/st-b5-caldera-crown/tools/botlab/jobs/batch5/stages/caldera/review-tools/a6-20/sink2.js caldera "hz=$h;seed=71$h"; done; done
echo done > runs/doneB
