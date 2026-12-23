#!/bin/zsh
# go.sh <script> [args] ; ROOT defaults to the head, ROOT=before for 512a944f
export HARN=/Users/danielosling/Desktop/1/st-b5-caldera-final SCR=/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-integ/boss-flights/verify
[ "$ROOT" = before ] && ROOT=/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-integ/before-512a
export ROOT=${ROOT:-$HARN} TMP_DIR=$SCR MODE=${MODE:-boss}; cd $SCR
ND=$HARN/tools/botlab/jobs/batch5/stages/caldera/review-tools/node
exec $SCR/guard.sh node --import $ND/hook.mjs "$@"
