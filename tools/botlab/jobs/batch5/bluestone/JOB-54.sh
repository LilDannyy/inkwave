#!/bin/bash
# kind: tests
# timeout: 4
# [b5-bluestone] JOB-54 (Highmark A6.5, the boss's push): the gate, part 2, Electron: bosslava-trace caldera x20, calamari x4, treehills x3, kelpline x3; Boss matches with DIAG=1; and 60 seeded node matches a stage
NAME="JOB-54 (A6.5)"; H=40a2aec2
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
BLK "1. bosslava-trace, Electron"
N=""; for k in $(seq 1 20); do slot; pg tr-$k MAP=caldera MODE=boss PAGE=$TS/bosslava-trace.js WATCHDOG=2400000 & N="$N tr-$k"; done
for n in calamari-1 calamari-2 calamari-3 calamari-4 treehills-1 treehills-2 treehills-3 kelpline-1 kelpline-2 kelpline-3; do slot; pg tr-$n MAP=${n%-*} MODE=boss PAGE=$TS/bosslava-trace.js WATCHDOG=2400000 & N="$N tr-$n"; done; wait
show $N
BLK "2. match.cjs MODE=boss SECS=180 DIAG=1"
for n in caldera-1 caldera-2 caldera-3 calamari-1 treehills-1 kelpline-1; do slot; env MAP=${n%-*} MODE=boss SECS=180 DIAG=1 $R tools/botlab/match.cjs > "$J/t/mb-$n.log" 2>&1 & done; wait
{ for n in caldera-1 caldera-2 caldera-3 calamari-1 treehills-1 kelpline-1; do f="$J/t/mb-$n.log"; echo "== mb-$n: $(grep -E '^== |^WATCHDOG|HARNESS|MAP MISMATCH' "$f" | tr '\n' ' ' | cut -c1-240)"; grep -E '^   (splats by cause|LAVA deaths|STUCK episodes|DIAG:|stuck )' "$f" | cut -c1-330; grep -E '^CONSOLE' "$f" | cut -c1-200; done; } > "$J/matches.txt"; cat "$J/matches.txt"
BLK "3. plain node, seeded"
M2=""; for m in caldera calamari treehills kelpline; do for k in $(seq 201 260); do slot; SEED=$k np n-$m-$k $TS/bosslava-trace.js $m & M2="$M2 n-$m-$k"; done; done; wait
{ for m in tr- n-caldera n-calamari n-treehills n-kelpline; do T=$(ls "$J/t" | grep "^$m" | wc -l); echo "SUMMARY $m: $(grep -lE '^RESULT ([0-9]+)/\1$' "$J"/t/$m*.log | wc -l) of $T with every line passed; squad lava deaths in $(grep -lE '^FAIL no squad death' "$J"/t/$m*.log | wc -l)"; done
  python3 - "$J" <<'PY'
import sys,glob,json,re,collections
J=sys.argv[1]
for pre in ('tr-[0-9]*','tr-c*','tr-t*','tr-k*','n-caldera*','n-calamari*','n-treehills*','n-kelpline*'):
    c=collections.Counter(); mx=0; held=[]; n=0
    for f in glob.glob(f'{J}/t/{pre}.log'):
        n+=1
        for l in open(f):
            if l[:4] not in('PASS','FAIL') or '  {' not in l: continue
            d=json.loads(l[l.index('  {')+2:]); t=l[5:]
            if t.startswith('the push in one'): c['moved']+=d['moved']; c['over the bound']+=d['n']; mx=max([mx]+[v['max'] for v in d['by'].values()])
            elif t.startswith('nobody stays'):
                c['spells over 0.5 s']+=d['over05s']; c['..with a frame not refused']+=d['withAFrameNotRefused']; c['..FAILING']+=len(d['open']); held+=[(f.split('/')[-1][:-4],e['who'],e['t'],e['n'],e['max'],e['move'],e['took'],e['since'],e['at'],e['boss']) for e in d['others']+d['open']]
            elif t.startswith('inside the boss'): c['spells']+=d['spells']; c['over 0.2 s']+=d['over02s']
            elif t.startswith('no body sent'): c['to and fro']+=d['n']
            elif t.startswith('no body shaken'): c['shaken']+=d['n']; c['turned once']+=d['turnedOnce']
            elif t.startswith('no push leaves'): c['pressed']+=d['n']
            elif 'middle inside a solid' in t: c['inside by the push']+=d['n']; c['inside, own move']+=d['own']
            elif t.startswith('the push never'): c['bad']+=d['n']; c['seams']+=d['seams']
            elif t.startswith('drops'): c['drops']+=d['n']
    print('TOTALS',pre,n,'runs',dict(c),'longest push',mx)
    for h in held[:14]: print('   spell',*h)
PY
} > "$J/totals.txt" 2>&1; cat "$J/totals.txt" | head -60
for n in $N $M2; do grep -qE '^RESULT ([0-9]+)/\1$' "$J/t/$n.log" || trace $n; done | grep -vE '^PASS' | cut -c1-330 > "$J/all"
split -l 145 "$J/all" "$J/fails-"; rm "$J/all"; for f in "$J"/fails-*; do mv "$f" "$f.txt"; done

cd "$RP"; rm -rf "$M" "$J/old"
echo; echo "### done load $(sysctl -n vm.loadavg) | $(date +%H:%M)"
