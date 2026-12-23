# pair.sh MAP MODE SEED SUB WEAPON SPECIAL
. /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-integ/online-stages/env.sh; cd $S
v() { [ "$1" = - ] && echo "" || echo "$1"; }
k=$1-$2-$3-$4-$5-$6
for t in head before; do r=$S/t-rng; [ $t = before ] && r=$BEF; gate; TAG=rng$t MAP=$1 MODE=$2 SEED=$3 SUB=$(v $4) WEAPON=$(v $5) SPECIAL=$(v $6) OUTB=$S/bin/$k.$t TMP_DIR=$S ROOT=$r node --import $N/hook.mjs $S/mh.mjs 2>&1 | tail -6; done
python3 cmpb.py bin/$k.head bin/$k.before; rm -f bin/$k.head bin/$k.before
