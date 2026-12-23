cd /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-19; P=/Users/danielosling/Desktop/1/st-b5-caldera-crown/tools/botlab/jobs/batch5/stages/caldera/review-tools/a6-15/page-turf.mjs
SEED=91 ./n.sh after full-cal60 $P /Users/danielosling/Desktop/1/st-b5-caldera-crown/tools/botlab/tests/bubble-push.js caldera "hz=60"
SEED=91 ./n.sh after full-cal30 $P /Users/danielosling/Desktop/1/st-b5-caldera-crown/tools/botlab/tests/bubble-push.js caldera "hz=30"
SEED=21 ./n.sh after a-keep60 $P /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-19/fall.js caldera "n=14;hz=60;seed=2101;only=blown"
SEED=31 ./n.sh after wcal60 $P /Users/danielosling/Desktop/1/st-b5-caldera-crown/tools/botlab/jobs/batch5/stages/caldera/review-tools/a6-15-review/my-wall.js caldera "n=60;hz=60;seed=411"
SEED=33 ./n.sh after wcal30 $P /Users/danielosling/Desktop/1/st-b5-caldera-crown/tools/botlab/jobs/batch5/stages/caldera/review-tools/a6-15-review/my-wall.js caldera "n=60;hz=30;seed=9001"
SEED=33 ./n.sh after wcal120 $P /Users/danielosling/Desktop/1/st-b5-caldera-crown/tools/botlab/jobs/batch5/stages/caldera/review-tools/a6-15-review/my-wall.js caldera "n=30;hz=120;seed=81"
echo doneA
