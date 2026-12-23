#!/bin/bash
cd /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-integ/bubble-movers/verify
until grep -q DONE q3.out; do sleep 3; done
for t in head before; do for hz in 120 60; do ./n.sh $t thru-$t-$hz.log $PWD/vj.js caldera "only=jet;n=1;hz=$hz;from=thru.json"; done; done
echo DONE
