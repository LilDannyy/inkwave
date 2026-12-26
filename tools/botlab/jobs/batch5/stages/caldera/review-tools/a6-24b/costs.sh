#!/bin/zsh
# costs.sh: every cost run three times, each alone (MAXN=1: no other run of ours), → log/c-<seed>-<hz>-<n>
cd ${0:A:h}; export N=300 KIND=mitts MO=stand,walk,turn SCRIPT=./kinds.mjs MAXN=1 LIST=1
for i in 1 2 3; do for q in "21 60" "9361 60" "9362 60" "21 30" "21 120"; do w=(${=q}); SEED=$w[1] HZ=$w[2] ./run.sh head cost.mjs > /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-24b/log/c-$w[1]-$w[2]-$i 2>&1; done; done
for q in "9361 60" "21 30"; do w=(${=q}); for t in before mid; do SEED=$w[1] HZ=$w[2] ./run.sh $t cost.mjs > /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-24b/log/c-$w[1]-$w[2]-$t 2>&1; done; done
SEED=9361 ./run.sh head leapcost.mjs > /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-24b/log/c-leapcost 2>&1
echo COSTDONE
