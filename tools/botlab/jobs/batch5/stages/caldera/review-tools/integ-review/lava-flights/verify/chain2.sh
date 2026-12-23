while ! grep -q CHAINDONE chain1.txt; do sleep 3; done
q(){ ./run.sh "$@"; grep -E "^FAIL|^RESULT|^PASS|Error|^END" $2 | cut -c1-900; }
q head rim-head.log rim.js "seed=5"; q before rim-before.log rim.js "seed=5"
q head sd1.log dashlava.js "n=400;seed=501;hz=30"
q head sd2.log dashlava.js "n=400;seed=502;hz=120;air=1"
q head sd3.log dashlava.js "n=120;seed=503;hz=30;where=organ"
q head sd4.log dashlava.js "n=60;seed=504;hz=30;where=stone;air=1"
q head sd5.log dashlava.js "n=300;seed=505;hz=30;t0=70;span=20"
q head mr120.log mittsride.js "n=1000;only=prop;seed=21;hz=120"
echo CHAINDONE2
