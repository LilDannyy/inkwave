#!/bin/bash
cd /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-integ/bubble-movers/verify
until [ "$(grep -l '^exit' runs/lip-before.log 2>/dev/null)" ]; do sleep 3; done
V=$PWD/vf.js; M=$PWD/mv.js
./n.sh head s.log $V caldera 'only=gap;n=12;seed=5'
grep -q RESULT runs/s.log || { echo smoke failed; exit 1; }
for t in head before; do ./n.sh $t gap-$t.log $V caldera 'only=gap;n=300;seed=4711'; ./n.sh $t gapany-$t.log $V caldera 'only=gap;dir=any;n=300;seed=4712'; done
cp tmp/mv-202-1000-60n.json tmp/dn.json
./n.sh head dbrain-head.log $V caldera 'only=dbrain;seed=9;from=dn.json'
for hz in 60 30 120; do ./n.sh head multi-$hz.log $V caldera "only=multi;n=250;seed=88$hz;hz=$hz"; done
./n.sh head jet30.log $M caldera 'only=jet;n=100;seed=9130;hz=30'
./n.sh head jet120.log $M caldera 'only=jet;n=60;seed=9120;hz=120'
for hz in 30 120; do ./n.sh head stale$hz.log $M caldera "only=stale;n=100;seed=77$hz;hz=$hz"; done
./n.sh head lipone.log $M caldera 'only=lipone;from=mv-606-4000-60.json'
./n.sh head lip30.log $M caldera 'only=lip;n=1500;seed=3131;hz=30'
F=$PWD/../fz.mjs
for s in 711 712; do for h in 30 120; do LEN=120 HZ=$h SEED=$s TOP=8 SP0=blower SP1=blower,slam,zipcaster,jetpack W0=twins,mitts W1=roller,twins SUB0=dash SUB1=dash ./n.sh head fz-$h-$s.log $F; done; done
SEED=508 TOP=6 TRACE=Blotch:157.3:158.1 SP0=blower SP1=blower W0=mitts W1=mitts ./n.sh head t508.log $F
echo DONE
