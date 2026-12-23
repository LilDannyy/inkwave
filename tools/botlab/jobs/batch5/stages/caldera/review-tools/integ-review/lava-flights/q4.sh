q(){ ./run.sh "$@"; grep -E "^FAIL|^RESULT|^PASS dashes|^PASS property|Error" $2 | cut -c1-600; }
q head ds.log dashlava.js "n=250;seed=41;where=stone"; q head do.log dashlava.js "n=250;seed=42;where=organ"; q head dso.log dashlava.js "n=250;seed=43;where=stone;air=1"; q head d30.log dashlava.js "n=500;seed=44;hz=30;air=1"; q head d120.log dashlava.js "n=300;seed=45;hz=120"
q head mr60.log mittsride.js "n=1500;only=prop;seed=9;hz=60"
q head rbp.log retbub.js "n=300;press=1;seed=91;hz=30"
m(){ for t in head before; do SEED=$2 ./run.sh $t m-$1-$2-$t.log "$3"; grep -E "^DEATH|Error" m-$1-$2-$t.log | cut -c1-420; done; }
for s in 902 903 904 905; do MODE=turf SUB=dash m tdash $s @dashm.mjs; MODE=turf WEAPON=mitts m tmitts $s @deaths2.mjs; MODE=turf SPECIAL=jetpack m tjet $s @deaths2.mjs; MODE=turf SPECIAL=zipcaster m tzip $s @deaths2.mjs; MODE=turf SPECIAL=blower WEAPON=mitts m tblow $s @deaths2.mjs; [ $s -lt 905 ] && { MODE=boss SUB=dash m bdash $s @dashm.mjs; MODE=boss WEAPON=mitts m bmitts $s @deaths2.mjs; }; done
echo CHAIN4
