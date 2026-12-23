while ! grep -q CHAIN1 pages.txt; do sleep 5; done
q(){ ./run.sh "$@"; grep -E "^FAIL|^RESULT|Error" $2 | cut -c1-900; }
q head g.log grid.js
q head dl-g.log dashlava.js "n=500;seed=11"
q head dl-esc.log dashlava.js "n=500;seed=12;esc=1"
q head dl-air.log dashlava.js "n=500;seed=13;air=1"
q head dl-airesc.log dashlava.js "n=500;seed=14;air=1;esc=1"
q head mr.log mittsride.js "n=1500;only=prop"
q head rb1.log retbub.js "n=250"
q head rb0.log retbub.js "n=250;bub=0"
q head cr.log cross.js "n=400"
for h in 30 60 120; do q head fz$h.log fuzzhz.js "n=250;seed=$h;hz=$h"; done
echo CHAIN2
