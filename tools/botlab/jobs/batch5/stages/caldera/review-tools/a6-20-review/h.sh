cd /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-20-review; J=/Users/danielosling/Desktop/1/st-b5-caldera-crown/tools/botlab/jobs/batch5/stages/caldera/review-tools; P=$J/a6-15/page-turf.mjs
SEED=1 ./n.sh head pocket $P $PWD/my-pocket.js caldera "hz=30"
SEED=628 ./n.sh before wcal120-before $P $J/a6-15-review/my-wall.js caldera "n=16;hz=120;seed=913"
