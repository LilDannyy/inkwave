#!/bin/bash
D=/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-23-review; R=/Users/danielosling/Desktop/1/st-b5-caldera-dash/tools/botlab/jobs/batch5/stages/caldera/review-tools
while pgrep -f 'caldera-a6-23-review/batch[123].sh' >/dev/null; do sleep 3; done
s() { echo "== $1 b"; grep -hE '^(SUM|LAVA)' $D/log/$1-b.txt; echo "== $1 a"; grep -hE '^(SUM|LAVA)' $D/log/$1-a.txt; }
P='[[-2.4,-19.2,0.35],[2.1,-16.4,1.9],[-3.9,1.1,0.9],[2.6,0.4,5.7],[4.1,17.5,0.1],[5,3,1.83],[-8.25,-20.5,1.57],[0.5,-15,3.1]]'
for mo in stand walk turn charge; do MO=$mo POSES="$P" SP=12 $D/two.sh named-$mo $D/h/ring.mjs; s named-$mo; done
for mo in stand walk turn charge; do MO=$mo SEED2=9917 NP=25 CL=100 $D/two.sh wide-$mo $D/h/ring.mjs; s wide-$mo; done
MO=walk KIND=a SEED2=9918 NP=20 CL=60 $D/two.sh wide-air $D/h/ring.mjs; s wide-air
SEED=5 $D/two.sh cost1 $D/h/cost.mjs; grep -h COST $D/log/cost1-b.txt $D/log/cost1-a.txt
echo DONE
