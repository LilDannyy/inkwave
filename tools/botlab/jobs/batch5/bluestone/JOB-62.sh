#!/bin/bash
# kind: tests
# timeout: 3
# [b5-bluestone] JOB-62 (A6.6, part 1) = what JOB-61 left, at b5-caldera-eng3 9765f040 (pinned; the game's code is JOB-61's, only the
# tests changed): net-bubble-roll x3 (local relay only), bubble-push on halyard / caldera at 60 / 30 Hz again and at 60 Hz once on
# the other stages, lava-bots only=mitts x2 with every position write over 0.05 m traced to its writer, bubble-bots x3.
H=9765f040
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
BLK "1. online"
net() { local n=$1 t=$2; env WATCHDOG=1200000 CLIENTS=2 Q0=autopilot Q1=autopilot NET=$TS/$t.cjs $R tools/botlab/netpage.cjs > "$J/t/$n.log" 2>&1; show $n 1500 net; }
for k in 1 2 3; do net roll-$k net-bubble-roll; done
BLK "2. bubble-push"
for m in halyard caldera; do for hz in 60 30; do slot; pg bp-$m-$hz MAP=$m MODE=turf PAGE=$TS/bubble-push.js PAGE_ARGS=hz=$hz & done; done
O="tidewater kelpline saltpan crossmarket lockgate terraces nantai craters calamari spirhalite treehills bluestone aquarium cargo"
for m in $O; do slot; pg bp-$m-60 MAP=$m MODE=turf PAGE=$TS/bubble-push.js PAGE_ARGS=hz=60 & done; wait
for m in halyard caldera; do for hz in 60 30; do show bp-$m-$hz 200 bp; done; done; for m in $O; do show bp-$m-60 160 bp-others-$m; done
BLK "3. bots"
for k in 1 2; do slot; pg mitts-tr-$k MAP=caldera MODE=turf PAGE=$TS/lava-bots-tr.js "PAGE_ARGS=only=mitts;trials=20" & done
for k in 1 2 3; do slot; pg bb-$k MAP=halyard MODE=turf PAGE=$RT/bubble-bots.js "PAGE_ARGS=charge=3" & done; wait
for n in mitts-tr-1 mitts-tr-2 bb-1 bb-2 bb-3; do show $n 6000 bots; done
cd "$RP"; rm -rf "$M"; echo "### done $(date +%H:%M)"
