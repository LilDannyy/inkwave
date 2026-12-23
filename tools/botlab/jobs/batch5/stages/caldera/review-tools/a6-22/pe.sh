# lane 1 after pc.sh: the crown rows (rise, HIGH, fall) with the counters; the one deeper trial traced on both trees; row 7
cd /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-22; J=/Users/danielosling/Desktop/1/st-b5-caldera-crown/tools/botlab/jobs/batch5/stages/caldera/review-tools; P=$J/a6-15/page-turf.mjs
until [ -f runs/doneC ]; do sleep 2; done
python3 - <<'Q'
s=open('/Users/danielosling/Desktop/1/st-b5-caldera-crown/tools/botlab/tests/bubble-push.js').read()
i=s.rindex('return out;'); open('crown-cnt.js','w').write(s[:i]+"R('asd', true, globalThis.__asd); "+s[i:])
Q
SEED=702 ./n.sh dbg crown-cnt $P $PWD/crown-cnt.js caldera "only=crown;hz=60,30"
python3 mkold.py
for t in olddbg dbg; do SEED=613 ./n.sh $t tr-deep-$t $P $PWD/sink-tr2.js caldera "age=3;src=placed;n=160;spread=2.4;rad=1.8;seed=16180;hz=60;how=stand,press,walk;show=60;key=placed/walk/kid/41"; done
echo done > runs/doneE
