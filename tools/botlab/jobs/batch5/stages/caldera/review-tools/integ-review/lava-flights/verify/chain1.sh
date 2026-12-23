q(){ ./run.sh "$@"; grep -E "^FAIL|^RESULT|^PASS dashes|Error|^END" $2 | cut -c1-260; }
D="n=400;brain=1;t0=36;span=3;where=shore"
for s in 32 33; do for t in head before; do q $t dry$s-$t.log dashlava.js "$D;esc=1;seed=$s"; done; done
for t in head before; do q $t dry77-$t.log dashlava.js "$D;esc=1;seed=77"; q $t ctl77-$t.log dashlava.js "$D;seed=77"; done
q head esc77-nobrain.log dashlava.js "n=400;t0=36;span=3;where=shore;esc=1;seed=77"
SEED=3 q head f8v-head-3.log f8v.js ""; SEED=3 q before f8v-before-3.log f8v.js ""
for s in 11 12; do for t in head before; do SEED=$s q $t f8v-$t-$s.log f8v.js ""; done; done
for s in 911 912 913 914; do SEED=$s q head escv-$s.log @$PWD/escv.mjs; done
echo CHAINDONE
