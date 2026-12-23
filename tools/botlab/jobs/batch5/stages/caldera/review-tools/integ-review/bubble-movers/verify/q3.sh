#!/bin/bash
cd /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-integ/bubble-movers/verify
until grep -q DONE q2.out; do sleep 3; done
V=$PWD/vf.js
for t in head before; do for s in 808 4711; do ./n.sh $t gap2-$t-$s.log $V caldera "only=gap;n=400;seed=$s"; done; ./n.sh $t gapany2-$t.log $V caldera 'only=gap;dir=any;n=400;seed=4712'; done
for hz in 60 30 120; do ./n.sh head multi-$hz.log $V caldera "only=multi;n=200;seed=88$hz;hz=$hz"; done
./n.sh before multi-b30.log $V caldera "only=multi;n=200;seed=8830;hz=30"
echo DONE
