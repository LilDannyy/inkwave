#!/bin/zsh
# whole Boss matches: deaths2 (lava deaths, leaps) and stuck, Mitts squads and special / blade squads
ND=/Users/danielosling/Desktop/1/st-b5-caldera-final/tools/botlab/jobs/batch5/stages/caldera/review-tools/node; cd ${0:h}
for s in 8101 8102 8103 8104 8105 8106; do SEED=$s WEAPON=mitts ./go.sh $ND/deaths2.mjs; done
for s in 8111 8112 8113; do SEED=$s WEAPON=blade ./go.sh $ND/deaths2.mjs; done
for sp in kraken jetpack zipcaster stamp booyah; do for s in 8121 8122; do SEED=$s SPECIAL=$sp ./go.sh $ND/deaths2.mjs; done; done
for s in 8101 8102 8103 8104 8105 8106; do SEED=$s ./go.sh $ND/stuck.mjs caldera; done
echo ALLDONE
