#!/bin/bash
S=/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-integ/bubble-movers; t=$1; export TOP=6
for s in $(seq $2 $3); do export SEED=$s
 SP0=blower SP1=blower SUB0=dash SUB1=dash W0=roller,blade,mitts,charger W1=brush,blade,mitts,charger $S/n.sh $t fz-A-$t-$s.log $S/fz.mjs
 SP0=blower SP1=blower W0=mitts W1=mitts $S/n.sh $t fz-B-$t-$s.log $S/fz.mjs
 SP0=blower SP1=slam,surf,crab,stamp W1=twins $S/n.sh $t fz-C-$t-$s.log $S/fz.mjs
 SP0=blower SP1=jetpack,zipcaster,kraken,zipcaster SUB1=dash $S/n.sh $t fz-D-$t-$s.log $S/fz.mjs
done
