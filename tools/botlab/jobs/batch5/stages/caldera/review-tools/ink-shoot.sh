#!/bin/zsh
# The ink-loudest shots from the committed cameras (ink-cams.json): per camera and time, tangerine-cobalt and aqua-cherry at
# LOW and HIGH, each without and with ink (ink-pre.js) -> OUT/<time>/caldera-<time>-<cam><pal><LV>-{0,1}.png; then inkmetric.py.
#   OUT=/path tools/botlab/jobs/batch5/stages/caldera/review-tools/ink-shoot.sh   (from the repo root; BOTLAB_OUT, SLOTS as usual)
RT=tools/botlab/jobs/batch5/stages/caldera/review-tools
mkdir -p $OUT/day $OUT/dusk
for tm in day dusk; do
  SH=$(python3 - "$RT/ink-cams.json" <<'PY'
import json,sys
c=json.load(open(sys.argv[1]))['cams']; shots=[]; pre=[]
for k in c:
  for pal,p in (('tc','tangerine-cobalt'),('ac','aqua-cherry')):
    for lv in ('LOW','HIGH'):
      for ink in (0,1):
        shots.append({'name':f"{k['name']}{pal}{lv}-{ink}",'from':k['from'],'look':k['look'],'fov':k.get('fov',70)})
        pre.append({'pal':p,'lava':lv.lower(),'ink':bool(ink)})
print(json.dumps(shots)); print(json.dumps(pre))
PY
)
  SHOTS=$(echo "$SH" | sed -n 1p) PRE=$RT/ink-pre.js PRE_ARGS=$(echo "$SH" | sed -n 2p) MAP=caldera TIME=$tm W=1280 H=720 OUT=$OUT/$tm tools/botlab/run.sh tools/botlab/shoot.cjs > $OUT/shoot-$tm.log 2>&1
  python3 $RT/inkmetric.py $OUT/$tm > $OUT/metric-$tm.txt 2>&1
done
