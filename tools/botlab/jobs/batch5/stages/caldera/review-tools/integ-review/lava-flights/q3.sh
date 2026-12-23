while ! grep -q CHAIN2 q2.txt; do sleep 5; done
m(){ for t in head before; do SEED=$2 ./run.sh $t m-$1-$2-$t.log "$3"; grep -E "^DEATH|^END|Error" m-$1-$2-$t.log | cut -c1-420; done; }
for s in 901 902 903 904 905 906; do MODE=turf SUB=dash m tdash $s @dashm.mjs; MODE=turf WEAPON=mitts m tmitts $s @deaths2.mjs; MODE=turf SPECIAL=jetpack m tjet $s @deaths2.mjs; MODE=turf SPECIAL=zipcaster m tzip $s @deaths2.mjs; MODE=turf SPECIAL=blower SUB=dash m tblow $s @dashm.mjs; [ $s -lt 904 ] && { MODE=boss SUB=dash m bdash $s @dashm.mjs; MODE=boss WEAPON=mitts m bmitts $s @deaths2.mjs; }; done
echo CHAIN3
