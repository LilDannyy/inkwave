cd /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-integ/online-stages; . ./env.sh
export TMP_DIR=$S/verify
for c in "boss 1 1 2" "boss 2 2 1" "boss 4 4 1" "turf 4 4 1"; do set -- $c; for t in head before; do gate; echo "# $c"; TAG=$t SCENE=$1 IN=$2 ASK=$3 SEED=$4 ROOT=$S/tt-$t node --import $N/hook.mjs cost-worst.mjs 2>&1 | tail -1; done; done
for s in 31 32 33; do for t in "$HEAD" "$BEF"; do gate; SEED=$s ROOT=$t node --import $N/hook.mjs multi.mjs 2>&1 | tail -1; done; done
echo DONE1
