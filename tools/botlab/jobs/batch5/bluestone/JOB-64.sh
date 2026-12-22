#!/bin/bash
# kind: tests
# timeout: 2
# [b5-bluestone] JOB-64 (A6.6, part 1) = the last two lines, at b5-caldera-eng3 266ffa03 (the game's code is JOB-61's): net-bubble-roll x4
# (local relay only), and lava-bots only=mitts x3 with the writers of each "thrown" body in full (JOB-62's lines were cut short).
H=266ffa03
set -u
J="$JOB_OUT"; RP="$PWD"; mkdir -p "$J/t"
R=tools/botlab/run.sh; TS=tools/botlab/tests; RT=tools/botlab/jobs/batch5/stages/caldera/review-tools
for c in $H 50cc16b3; do git cat-file -e "$c^{commit}" 2>/dev/null || git fetch -q origin b5-caldera-eng3; git cat-file -e "$c^{commit}" 2>/dev/null || { echo "### $c is not here after a fetch: nothing run"; exit 1; }; done
L() { sysctl -n vm.loadavg | awk '{print $2}'; }
BLK() { echo; echo "======== $1   [load $(L)] $(date +%H:%M)"; }
X() { rm -rf "$2"; mkdir -p "$2"; git -C "$RP" archive "$1" | tar -x -C "$2"; ln -s "$RP/node_modules" "$2/node_modules"; }
slot() { while [ "$(jobs -rp | wc -l)" -ge 2 ]; do sleep 2; done; }
pg() { local n=$1; shift; env WATCHDOG=3000000 "$@" $R tools/botlab/page.cjs > "$J/t/$n.log" 2>&1; }
res() { echo "$(grep -E '^RESULT|^WATCHDOG|HARNESS ERR|MAP MISMATCH' "$1" | tr '\n' ' ') $(grep -c '^FAIL' "$1") FAIL"; }
show() { local f="$J/t/$1.log"; echo "== $1: $(res "$f")"; grep -E '^FAIL ' "$f" | cut -c1-700; grep -E '^console errors' "$f" | grep -v none
  { echo "== $1: $(res "$f")"; grep -E '^(PASS|FAIL) ' "$f" | cut -c1-"${2:-420}"; grep -E '^console errors' "$f"; grep -qE '^RESULT' "$f" || tail -8 "$f" | cut -c1-400; } >> "$J/${3:-all}.txt"; }
echo "### $(basename "$0") load $(sysctl -n vm.loadavg) | b5-caldera-eng3 $H (pinned) | $(date '+%F %H:%M')"
M="$J/m-new"; X $H "$M"; cd "$M" || exit 1
cat > "$J/trace.cjs" <<'EOT'
// lava-bots.js with every position write over 0.05 m in x or z kept with its caller for the frame it happens in (wr on each "thrown" line)
const fs = require('fs'); let s = fs.readFileSync(process.argv[2], 'utf8');
const pre = `dbg.freeze();
  { const T = new Map(); window.__wr = (b) => (T.get(b) || []).filter((q) => q.t > __G.time - 0.034).map((q) => [q.k, q.d, q.f]);
    for (const a of g.match.actors) { const p = a.pos, v = { x: p.x, z: p.z }; T.set(a, []);
      for (const k of ['x', 'z']) Object.defineProperty(p, k, { configurable: true, enumerable: true, get: () => v[k], set: (n) => { const d = n - v[k]; v[k] = n; if (Math.abs(d) > 0.05) { const L = T.get(a); if (L.length > 60) L.splice(0, 30); L.push({ t: __G.time, k, d: +d.toFixed(2), f: String(new Error().stack).split('\\n').slice(2, 7).map((l) => l.trim().replace(/^at /, '').replace(/\\(?app:.*\\//, '(')).filter((l) => !/three/.test(l)).slice(0, 3).join(' < ') }); if (/bubbleHold/.test(L[L.length - 1].f)) window.__bubW = (window.__bubW || 0) + 1; } } }); } }`;
if (s.split('dbg.freeze();').length < 2 || s.split('jumps.push({ t:').length !== 2) { console.log('PATCH FAILED'); process.exit(1); }
s = s.replace('dbg.freeze();', () => pre).replace('jumps.push({ t:', 'jumps.push({ wr: window.__wr(b), t:').replace("{ n: jumps.length, list:", "{ n: jumps.length, bubbleWrites: window.__bubW || 0, list:");
fs.writeFileSync(process.argv[3], s);
EOT
node "$J/trace.cjs" $TS/lava-bots.js $TS/lava-bots-tr.js || exit 1
for k in 1 2 3 4; do env WATCHDOG=1200000 CLIENTS=2 Q0=autopilot Q1=autopilot NET=$TS/net-bubble-roll.cjs $R tools/botlab/netpage.cjs > "$J/t/roll-$k.log" 2>&1; show roll-$k 1500 net; done
for k in 1 2 3; do slot; pg mitts-tr-$k MAP=caldera MODE=turf PAGE=$TS/lava-bots-tr.js "PAGE_ARGS=only=mitts;trials=20" & done; wait
for k in 1 2 3; do echo "== mitts-tr-$k: $(res "$J/t/mitts-tr-$k.log")"; grep '^FAIL' "$J/t/mitts-tr-$k.log" | cut -c1-900; done
node -e '
const fs=require("fs"),d=process.argv[1];let o="";for(const k of [1,2,3]){const L=fs.readFileSync(d+"/t/mitts-tr-"+k+".log","utf8").split("\n");for(const l of L){if(/^PASS mitts: 0 lava|^PASS the gate|^console/.test(l))o+=l.slice(0,200)+"\n";if(!/a body thrown/.test(l))continue;const j=JSON.parse(l.slice(l.indexOf("  {")+2));o+=`== run ${k}: thrown ${j.n}, writes by bubbleHold ${j.bubbleWrites}\n`;for(const q of j.list){o+=`  ${q.t} ${q.who} ${q.from} -> ${q.to} m ${q.m} v ${q.v} near ${JSON.stringify(q.near)} ${q.kit} sp ${q.sp}\n`;for(const w of q.wr)o+=`     ${w[0]} ${w[1]} ${w[2].slice(0,150)}\n`}}}fs.writeFileSync(d+"/thrown.txt",o)' "$J"
cd "$RP"; rm -rf "$M"; echo "### done $(date +%H:%M)"
