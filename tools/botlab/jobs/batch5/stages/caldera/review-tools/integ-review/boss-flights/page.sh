#!/bin/zsh
# page.sh <page.js> <args>   (MODE, ROOT, SEED.. env)
H=/Users/danielosling/Desktop/1/st-b5-caldera-final; N=$H/tools/botlab/jobs/batch5/stages/caldera/review-tools/node
S=/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-integ/boss-flights; cd $S
export TMP_DIR=$S ROOT=${ROOT:-$H}
exec $S/guard.sh node --import $N/hook.mjs $N/page.mjs "$1" caldera "$2"
