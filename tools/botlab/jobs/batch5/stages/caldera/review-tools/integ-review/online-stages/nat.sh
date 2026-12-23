. /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-integ/online-stages/env.sh; cd $S
one() { gate; TAG=$1 MAP=caldera MODE=$2 SEED=$3 SUB=$4 WEAPON=$5 SPECIAL=$6 TMP_DIR=$S ROOT=$S/tt-$1 node --import $N/hook.mjs cost-nat.mjs 2>&1 | grep -A6 NAT; }
for k in 1 2 3; do for t in head before; do one $t boss 11 dash twins ""; one $t turf 11 dash "" blower; done; done
for s in 12 13; do for t in head before; do one $t boss $s dash twins ""; done; done
for t in head before; do one $t boss 11 "" "" ""; done; echo ALLDONE
