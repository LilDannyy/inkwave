#!/bin/bash
# kind: tests
# timeout: 4
# [b5-bluestone] JOB-90 (the lead): the boss builder's gate (JOB-72's script) at the MERGED candidate 458cba1b (branch b5-caldera-final =
# the looks + the bubbles + the boss branch at e7aa2308), then block 5: what the boss branch changes outside the boss
# (pushOk on a step's lip: bubble-push, lava-audit 47 e, caldera-pocket) and the Mitts leap fix the boss branch lacked
# (mitts-flight; the squad's lava deaths by kit in the traced Boss matches above)
NAME="JOB-90 (merged candidate)"; H=458cba1b
set -u
J="$JOB_OUT"; RP="$PWD"; mkdir -p "$J/t"
R=tools/botlab/run.sh; TS=tools/botlab/tests; RT=tools/botlab/jobs/batch5/stages/caldera/review-tools; ND=$RT/node; BC=tools/botlab/jobs/stretch/boss-check.js
git cat-file -e "$H^{commit}" 2>/dev/null || git fetch -q origin b5-caldera-final
git cat-file -e "$H^{commit}" 2>/dev/null || { echo "### $H is not here after a fetch of b5-caldera-final: nothing run"; exit 1; }
L() { sysctl -n vm.loadavg | awk '{print $2}'; }
BLK() { echo; echo "======== $1   [load $(L)] $(date +%H:%M)"; }
X() { rm -rf "$2"; mkdir -p "$2"; git -C "$RP" archive "$1" | tar -x -C "$2"; ln -s "$RP/node_modules" "$2/node_modules"; }
slot() { while [ "$(jobs -rp | wc -l)" -ge 2 ]; do sleep 2; done; }
pg() { local n=$1; shift; env "$@" $R tools/botlab/page.cjs > "$J/t/$n.log" 2>&1; }
# np <name> <page> <map> [args]: the same page test in plain node (review-tools/node)
np() { local n=$1; shift; ROOT="$PWD" TMP_DIR="$J/t" node --import "./$ND/hook.mjs" "$ND/page.mjs" "$@" > "$J/t/$n.log" 2>&1; }
show() { for n in "$@"; do echo "== $n: $(grep -E '^RESULT|^WATCHDOG|HARNESS ERR|MAP MISMATCH|Error' "$J/t/$n.log" | head -3 | tr '\n' ' ') $(grep -E '^console errors' "$J/t/$n.log")"; done; }
ease() { for n in "$@"; do show $n; python3 $ND/sum.py -v < "$J/t/$n.log" | grep -v '^RESULT' | cut -c1-420; done; }
trace() { for n in "$@"; do show $n; python3 $ND/trsum.py < "$J/t/$n.log" | grep -vE '^RESULT|^PASS boss match' | grep -E '^FAIL|^   |over05s|drops|no squad' | cut -c1-420; done; }
echo "### $NAME load $(sysctl -n vm.loadavg) | b5-caldera-final $H (pinned) | $(date '+%F %H:%M')"
M="$J/m"; X $H "$M"; cd "$M" || exit 1
BLK "1. bosslava-trace"
N=""; for k in $(seq 1 20); do slot; pg tr-$k MAP=caldera MODE=boss PAGE=$TS/bosslava-trace.js WATCHDOG=2400000 & N="$N tr-$k"; done
for n in calamari-1 calamari-2 calamari-3 calamari-4 treehills-1 treehills-2 treehills-3 kelpline-1 kelpline-2 kelpline-3; do slot; pg tr-$n MAP=${n%-*} MODE=boss PAGE=$TS/bosslava-trace.js WATCHDOG=2400000 & N="$N tr-$n"; done; wait
show $N; for n in $N; do grep -qE '^RESULT ([0-9]+)/\1$' "$J/t/$n.log" || trace $n; done | grep -vE '^PASS' | cut -c1-330 > "$J/fails-trace.txt"
python3 - "$J" > "$J/totals.txt" 2>&1 <<'PY'
import sys,glob,json,collections
J=sys.argv[1]
for pre in ('tr-[0-9]*','tr-calamari*','tr-treehills*','tr-kelpline*'):
    c=collections.Counter(); mx=0; sp=[]; n=0
    for f in glob.glob(f'{J}/t/{pre}.log'):
        n+=1
        for l in open(f):
            if l[:4] not in('PASS','FAIL') or '  {' not in l: continue
            d=json.loads(l[l.index('  {')+2:]); t=l[5:]
            if t.startswith('no squad death'): c['lava deaths']+=len(d['lava'])
            elif t.startswith('the push in one'): c['moved']+=d['moved']; c['over the bound']+=d['n']; mx=max([mx]+[v['max'] for v in d['by'].values()])
            elif t.startswith('nobody stays'): c['spells over 0.5 s']+=d['over05s']; c['..with a frame not refused']+=d['withAFrameNotRefused']; c['..failing']+=len(d['open']); sp+=[(f.split('/')[-1][:-4],e['who'],e['t'],e['n'],e['max'],e['move'],'took',e['took'],'since',e['since'],e['at'],e['boss']) for e in d['others']+d['open']]
            elif t.startswith('inside the boss'): c['spells']+=d['spells']; c['over 0.2 s']+=d['over02s']
            elif t.startswith('no body sent'): c['to and fro']+=d['n']
            elif t.startswith('no body shaken'): c['shaken']+=d['n']; c['turned once']+=d['turnedOnce']
            elif t.startswith('no push leaves'): c['pressed']+=d['n']
            elif 'middle inside a solid' in t: c['inside by the push']+=d['n']; c['inside, own move']+=d['own']
            elif t.startswith('the push never'): c['bad']+=d['n']; c['seams']+=d['seams']
            elif t.startswith('drops'): c['drops']+=d['n']
    print('TOTALS',pre,n,'runs',{k:v for k,v in c.items()},'longest push',mx)
    for h in sp[:20]: print('   spell',*h)
PY
cat "$J/totals.txt"
BLK "2. match.cjs MODE=boss SECS=180 DIAG=1"
python3 $RT/match-lava.py tools/botlab/match.cjs   # (this archive's copy: who died in the lava, where, the last 100 frames)
for n in caldera-1 caldera-2 caldera-3 calamari-1 treehills-1 kelpline-1; do slot; env MAP=${n%-*} MODE=boss SECS=180 DIAG=1 $R tools/botlab/match.cjs > "$J/t/mb-$n.log" 2>&1 & done; wait
for n in caldera-1 caldera-2 caldera-3 calamari-1 treehills-1 kelpline-1; do f="$J/t/mb-$n.log"; echo "== mb-$n: $(grep -E '^== |^WATCHDOG|HARNESS|MAP MISMATCH' "$f" | tr '\n' ' ' | cut -c1-420)"; grep -E '^   (splats by cause|LAVA deaths|STUCK episodes|DIAG:|stuck )' "$f" | cut -c1-14000; grep -E '^CONSOLE' "$f" | cut -c1-200; done > "$J/matches.txt"; cat "$J/matches.txt"
BLK "3. boss-push"
P() { local n=$1 m=$2 a=$3; pg $n MAP=$m MODE=boss PAGE=$TS/boss-push.js "PAGE_ARGS=$a" WATCHDOG=5400000; }
slot; P push caldera only=east,south,shore,mid,ram,collar,hook,mac & slot; P prop caldera only=prop,seed=6303,from=0,n=400 &
slot; P ease-open-edge caldera "only=ease;site=open,edge" & slot; P ease-block caldera "only=ease;site=block" &
for m in calamari treehills kelpline; do slot; P ease-$m $m "only=hook,ease" & done; slot; P hold caldera "only=ease;hz=60;part=hold" & wait
pg cost MAP=caldera MODE=boss PAGE=$RT/push-cost.js WATCHDOG=2400000
E="push prop ease-open-edge ease-block ease-calamari ease-treehills ease-kelpline hold cost"; show $E
{ show $E; for n in ease-open-edge ease-block ease-calamari ease-treehills ease-kelpline; do echo "-- $n"; python3 $ND/sum.py -v -t < "$J/t/$n.log" | grep -A40 '^FAIL' | cut -c1-170; done; python3 $ND/hsum.py < "$J/t/hold.log" | grep hold | cut -c1-420; grep -E '^(PASS|FAIL) push' "$J/t/cost.log" | cut -c1-210; grep -hE '^(PASS|FAIL) prop' "$J/t/prop.log" | cut -c1-700; grep -hE '^FAIL' "$J/t/push.log" | cut -c1-2000; } > "$J/push.txt" 2>&1
BLK "4. probe-bosscamp x5, boss-check, lava-bots"
for k in 1 2 3 4 5; do slot; pg bc-$k MAP=caldera MODE=boss PAGE=$RT/probe-bosscamp.js WATCHDOG=2400000 & slot; pg chk-caldera-$k MAP=caldera MODE=boss PAGE=$BC WATCHDOG=2400000 & done
for m in calamari treehills kelpline; do for k in 1 2; do slot; pg chk-$m-$k MAP=$m MODE=boss PAGE=$BC WATCHDOG=2400000 & done; done
slot; pg lavabots MAP=caldera MODE=turf PAGE=$TS/lava-bots.js "PAGE_ARGS=only=edges,faces;hz=30" WATCHDOG=3600000 & wait
for n in bc-1 bc-2 bc-3 bc-4 bc-5 chk-caldera-1 chk-caldera-2 chk-caldera-3 chk-caldera-4 chk-caldera-5 chk-calamari-1 chk-calamari-2 chk-treehills-1 chk-treehills-2 chk-kelpline-1 chk-kelpline-2 lavabots; do show $n; grep -hE '^FAIL' "$J/t/$n.log" | cut -c1-200; done > "$J/rest.txt"; cat "$J/rest.txt"; grep -E '^(PASS|FAIL) the gate' "$J/t/lavabots.log" | cut -c1-250 | tee -a "$J/rest.txt"

BLK "5. outside the boss: pushOk's askers and the Mitts leap (merged tree only)"
slot; pg mittsflight MAP=caldera MODE=turf PAGE=$TS/mitts-flight.js PAGE_ARGS=hz=30 WATCHDOG=3600000 &
slot; pg pocket MAP=caldera MODE=turf PAGE=$TS/caldera-pocket.js WATCHDOG=2400000 &
for hz in 60 30; do slot; pg bpush-caldera-$hz MAP=caldera MODE=turf PAGE=$TS/bubble-push.js PAGE_ARGS=hz=$hz WATCHDOG=3600000 & done
slot; pg bpush-halyard-60 MAP=halyard MODE=turf PAGE=$TS/bubble-push.js PAGE_ARGS=hz=60 WATCHDOG=3600000 &
slot; pg audit47e MAP=caldera MODE=turf PAGE=$TS/lava-audit.js "PAGE_ARGS=rules=47;r47=e" WATCHDOG=5400000 & wait
for n in mittsflight pocket bpush-caldera-60 bpush-caldera-30 bpush-halyard-60 audit47e; do show $n; grep -hE '^FAIL' "$J/t/$n.log" | cut -c1-300; done
echo "-- the squad's lava deaths by kit, traced Boss matches on Highmark (block 1):"
grep -h '"kind": "lava"' "$J"/fails-trace.txt 2>/dev/null | cut -c1-200; grep -hc '"kind": "lava"' "$J"/fails-trace.txt 2>/dev/null
cd "$RP"; rm -rf "$M" "$J/old"
echo; echo "### done load $(sysctl -n vm.loadavg) | $(date +%H:%M)"
