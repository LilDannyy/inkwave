#!/bin/zsh
# The ink-loudest shots from the committed cameras (ink-cams.json): per camera and time, tangerine-cobalt and aqua-cherry at
# LOW and HIGH, each without and with ink (ink-pre.js) -> OUT/<time>/caldera-<time>-<cam><pal><LV>-{0,1}.png; then inkmetric.py.
#   OUT=/path tools/botlab/jobs/batch5/stages/caldera/review-tools/ink-shoot.sh   (from the repo root; BOTLAB_OUT, SLOTS as usual)
RT=tools/botlab/jobs/batch5/stages/caldera/review-tools
mkdir -p $OUT/day $OUT/dusk
# (A6.9: the lead's swap rule, ruling 12, before EACH of the two runs: swap used <= 9500 MB and pressure level 1, else look again every 2 min)
swap_ok() { local u=$(sysctl -n vm.swapusage | sed -E 's/.*used = ([0-9.]+)M.*/\1/' | cut -d. -f1); [[ $u -le 9500 && $(sysctl -n kern.memorystatus_vm_pressure_level) == 1 ]]; }
for tm in day dusk; do
  n=0; until swap_ok; do n=$((n+1)); [[ $n -gt 20 ]] && { echo "SWAP RULE: gave up after 40 min" > $OUT/shoot-$tm.log; exit 4; }; sleep 120; done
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
