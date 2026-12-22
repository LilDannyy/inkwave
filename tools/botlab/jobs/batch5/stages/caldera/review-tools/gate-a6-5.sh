#!/bin/bash
# kind: tests
# timeout: 6
# [b5-bluestone] JOB-NN (Highmark A6.5, the boss's push): THE GATE at the final code head, Electron (as JOB-57), then seeded matches and shaken spots in plain node
NAME="JOB-NN (A6.5)"; H=c1db6967
set -u
J="$JOB_OUT"; RP="$PWD"; mkdir -p "$J/t"
R=tools/botlab/run.sh; TS=tools/botlab/tests; RT=tools/botlab/jobs/batch5/stages/caldera/review-tools; ND=$RT/node; BC=tools/botlab/jobs/stretch/boss-check.js
git cat-file -e "$H^{commit}" 2>/dev/null || git fetch -q origin b5-caldera-boss2
git cat-file -e "$H^{commit}" 2>/dev/null || { echo "### $H is not here after a fetch of b5-caldera-boss2: nothing run"; exit 1; }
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
echo "### $NAME load $(sysctl -n vm.loadavg) | b5-caldera-boss2 $H (pinned) | $(date '+%F %H:%M')"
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
for n in caldera-1 caldera-2 caldera-3 calamari-1 treehills-1 kelpline-1; do slot; env MAP=${n%-*} MODE=boss SECS=180 DIAG=1 $R tools/botlab/match.cjs > "$J/t/mb-$n.log" 2>&1 & done; wait
for n in caldera-1 caldera-2 caldera-3 calamari-1 treehills-1 kelpline-1; do f="$J/t/mb-$n.log"; echo "== mb-$n: $(grep -E '^== |^WATCHDOG|HARNESS|MAP MISMATCH' "$f" | tr '\n' ' ' | cut -c1-140)"; grep -E '^   (splats by cause|LAVA deaths|STUCK episodes|DIAG:|stuck )' "$f" | cut -c1-250; grep -E '^CONSOLE' "$f" | cut -c1-200; done > "$J/matches.txt"; cat "$J/matches.txt"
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
for k in 3 4 5 6 7 8 9 10; do slot; pg chk-kelpline-$k MAP=kelpline MODE=boss PAGE=$BC WATCHDOG=2400000 & done
for m in calamari treehills kelpline; do for k in 1 2; do slot; pg chk-$m-$k MAP=$m MODE=boss PAGE=$BC WATCHDOG=2400000 & done; done
slot; pg lavabots MAP=caldera MODE=turf PAGE=$TS/lava-bots.js "PAGE_ARGS=only=edges,faces;hz=30" WATCHDOG=3600000 & wait
for n in bc-1 bc-2 bc-3 bc-4 bc-5 chk-caldera-1 chk-caldera-2 chk-caldera-3 chk-caldera-4 chk-caldera-5 chk-calamari-1 chk-calamari-2 chk-treehills-1 chk-treehills-2 chk-kelpline-1 chk-kelpline-2 chk-kelpline-3 chk-kelpline-4 chk-kelpline-5 chk-kelpline-6 chk-kelpline-7 chk-kelpline-8 chk-kelpline-9 chk-kelpline-10 lavabots; do show $n; grep -hE '^FAIL' "$J/t/$n.log" | cut -c1-200; done > "$J/rest.txt"; cat "$J/rest.txt"; grep -E '^(PASS|FAIL) the gate' "$J/t/lavabots.log" | cut -c1-250 | tee -a "$J/rest.txt"

BLK "5. plain node: seeded traces 301-340, ease at shaken spots jit 11-14, squids launched up a face"
N=""; for m in kelpline calamari treehills caldera; do for k in $(seq 301 340); do slot; SEED=$k np n-$m-$k $TS/bosslava-trace.js $m & N="$N n-$m-$k"; done; done
for k in 11 12 13 14; do for m in treehills calamari kelpline caldera; do slot; np j-$m-$k $TS/boss-push.js $m "only=ease;jit=$k" & done; done
for m in calamari treehills; do for k in 1 2 3 4 5 6 7 8; do slot; ( SEED=$k ROOT="$PWD" node --import "./$ND/hook.mjs" "$ND/launch.mjs" $m > "$J/t/l-$m-$k.log" 2>&1 ) & done; done; wait
{ for m in kelpline calamari treehills caldera; do echo "SUMMARY $m: $(grep -lE '^RESULT ([0-9]+)/\1$' "$J"/t/n-$m*.log | wc -l) of 40 with every line passed; squad lava deaths in $(grep -lE '^FAIL no squad death' "$J"/t/n-$m*.log | wc -l)"; done
for n in $N; do grep -qE '^RESULT ([0-9]+)/\1$' "$J/t/$n.log" || trace $n; done | grep -vE '^PASS' | cut -c1-500 | head -120; } > "$J/node-matches.txt" 2>&1
{ for m in treehills calamari kelpline caldera; do echo "SHAKEN $m: $(cat "$J"/t/j-$m-*.log | grep -c '^FAIL') ease lines fail, $(cat "$J"/t/j-$m-*.log | grep -c '^PASS ease (') pass"; done
for f in "$J"/t/j-*.log; do grep -q '^FAIL' "$f" && { echo "-- $(basename $f)"; python3 $ND/sum.py -v -t < "$f" | grep -A34 '^FAIL' | cut -c1-140 | head -40; }; done; } > "$J/node-shaken.txt" 2>&1
for f in "$J"/t/l-*.log; do head -n 6 "$f"; done | cut -c1-800 | head -40 > "$J/launch.txt"

cd "$RP"; rm -rf "$M" "$J/old"
echo; echo "### done load $(sysctl -n vm.loadavg) | $(date +%H:%M)"
