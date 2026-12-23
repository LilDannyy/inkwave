. /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-integ/online-stages/env.sh; cd $S
v() { [ "$1" = - ] && echo "" || echo "$1"; }
for t in head before; do r=$S/t-rng; [ $t = before ] && r=$BEF; gate; TAG=$t MAP=$1 MODE=$2 SEED=$3 SUB=$(v $4) WEAPON=$(v $5) SPECIAL=$(v $6) WHO="$7" F0=$8 F1=$9 TMP_DIR=$S ROOT=$r node --import $N/hook.mjs $S/trace.mjs; done
