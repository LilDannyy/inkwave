#!/bin/bash
# kind: tests
# timeout: 8
# [b5-bluestone] JOB-49 (the lead's) = an INTERIM reading of Highmark fix round A6.4 at b5-caldera-boss2 c726edee (pinned with
# git archive; the builder is still running its own gate on the other Mac, the branch may move). Report only: nothing is fixed.
# A6.4: the boss's push eases a body out and never throws it metres in one frame (one way out of its three circles together,
# bounded per frame by what the boss came on + BOSS_PUSH_EASE x dt), the same code on every boss stage.
#   1. tests/boss-push.js on caldera: the old scenes + 'mac' + the new 'ease' (every line PASS), then 'prop' (400 seeded)
#   2. tests/boss-push.js only=hook,ease on calamari / treehills / kelpline
#   3. tests/bosslava-trace.js x30 and review-tools/bosslava.js x10 on caldera. GATE: 0 squad lava deaths, 0 bodies inside a
#      solid, 0 moves over the bound ("the push in one frame"), 0 to-and-fro pairs, 0 'bad' moves. Information: the largest
#      one-frame move, time inside the boss, drops
#   4. tests/bosslava-trace.js on calamari x2, treehills x1, kelpline x1 (the same lines; no lava there)
#   5. review-tools/probe-bosscamp.js x10 (7/7); boss-check caldera x5 (6/6), calamari / treehills / kelpline x2 each
#   6. match.cjs MODE=boss SECS=180 DIAG=1: caldera x3, calamari x1 (stuck over 5 s, console)
# 2 sims at a time (16 GB), WATCHDOG 40 min a run (60 for 'ease' and 'prop').
set -u
J="$JOB_OUT"; RP="$PWD"; mkdir -p "$J/t"
H=c726edee
R=tools/botlab/run.sh; TS=tools/botlab/tests; RT=tools/botlab/jobs/batch5/stages/caldera/review-tools; BC=tools/botlab/jobs/stretch/boss-check.js
git cat-file -e "$H^{commit}" 2>/dev/null || git fetch -q origin b5-caldera-boss2
git cat-file -e "$H^{commit}" 2>/dev/null || { echo "### $H is not here after a fetch of b5-caldera-boss2: nothing run"; exit 1; }
L() { sysctl -n vm.loadavg | awk '{print $2}'; }
BLK() { echo; echo "======== $1   [load $(L)] $(date +%H:%M)"; }
X() { rm -rf "$2"; mkdir -p "$2"; git -C "$RP" archive "$1" | tar -x -C "$2"; ln -s "$RP/node_modules" "$2/node_modules"; }
slot() { while [ "$(jobs -rp | wc -l)" -ge 2 ]; do sleep 2; done; }
pg() { local n=$1; shift; env "$@" $R tools/botlab/page.cjs > "$J/t/$n.log" 2>&1; }
res() { echo "$(grep -E '^RESULT|^WATCHDOG|HARNESS ERR|MAP MISMATCH' "$1" | tr '\n' ' ') $(grep -c '^FAIL' "$1") FAIL"; }
lines() { grep -E '^(PASS|FAIL) ' "$1" | grep -v 'information' | cut -c1-"${2:-420}" | sed 's/^/   /'; }
echo "### A6.4 interim (JOB-49) load $(sysctl -n vm.loadavg) | b5-caldera-boss2 $H (pinned) | $(date '+%F %H:%M')"
M="$J/m-a64"; X $H "$M"; cd "$M" || exit 1

cat > "$J/sum.cjs" <<'EOF'
// sum.cjs <dir> <name>...: one line per traced / plain bosslava log, every FAIL line, then the totals
const fs = require('fs'), d = process.argv[2], names = process.argv.slice(3);
const T = { n: 0, noRes: 0, traced: 0, lavaRuns: 0, lava: 0, insRuns: 0, ins: 0, badRuns: 0, bad: 0, farRuns: 0, far: 0, froRuns: 0, fro: 0, big: 0, drops: 0, frames: 0, moved: 0, held: 0, deepFrames: 0, over02s: 0, over05s: 0 };
const by = {}, over = {}, why = {}; let maxMove = [0, ''];
for (const nm of names) {
  const f = `${d}/${nm}.log`; if (!fs.existsSync(f)) { console.log(`== ${nm}: (no log)`); continue; }
  const L = fs.readFileSync(f, 'utf8').split('\n'); T.n++;
  const J = (re) => { const l = L.find((x) => re.test(x)); if (!l) return null; try { return JSON.parse(l.slice(l.indexOf('  {') + 2)); } catch (e) { return { parseError: 1 }; } };
  const r = (L.find((l) => /^RESULT|^WATCHDOG|HARNESS ERR|MAP MISMATCH/.test(l)) || '(no RESULT)').trim(); if (!/^RESULT/.test(r)) T.noRes++;
  const F = L.filter((l) => /^FAIL /.test(l));
  const lv = J(/^(PASS|FAIL) no squad death in the lava/), nl = lv && lv.lava ? lv.lava.length : null; if (nl) { T.lavaRuns++; T.lava += nl; }
  let s = `== ${nm}: ${r} ${F.length} FAIL | squad lava deaths ${nl} | simT ${lv ? lv.simT : '?'}`;
  const ins = J(/^(PASS|FAIL) no squad body.s middle inside a solid/), bad = J(/^(PASS|FAIL) the push never moves a body onto a spot refused/), far = J(/^(PASS|FAIL) the push in one frame/),
    fro = J(/^(PASS|FAIL) no body sent to and fro/), big = J(/^(PASS|FAIL) every one-frame move over 0\.5 m/), deep = J(/^(PASS|FAIL) inside the boss \(over/), dr = J(/^(PASS|FAIL) drops/);
  if (far) {
    T.traced++; T.frames += far.frames || 0; T.moved += far.moved || 0; T.held += far.held || 0;
    if (ins && ins.n) { T.insRuns++; T.ins += ins.n; } if (bad && bad.n) { T.badRuns++; T.bad += bad.n; } if (far.n) { T.farRuns++; T.far += far.n; } if (fro && fro.n) { T.froRuns++; T.fro += fro.n; }
    if (big) { T.big += big.n || 0; for (const [k, v] of Object.entries(big.why || {})) why[k] = (why[k] || 0) + (typeof v === 'number' ? v : (v && v.n) || 0); }
    if (deep) { T.deepFrames += deep.bodyFrames || 0; T.over02s += deep.over02s || 0; T.over05s += deep.over05s || 0; } if (dr) T.drops += dr.n || 0;
    for (const [k, v] of Object.entries(far.over || {})) over[k] = (over[k] || 0) + (v || 0);
    let mx = 0; for (const [m, v] of Object.entries(far.by || {})) { const b = by[m] || (by[m] = { n: 0, max: 0 }); b.n += v.n || 0; b.max = Math.max(b.max, v.max || 0); mx = Math.max(mx, v.max || 0); }
    if (mx > maxMove[0]) maxMove = [mx, nm];
    s += ` | inside a solid ${ins ? ins.n : '?'} | bad ${bad ? bad.n : 'n/a'} | over the bound ${far.n} | to and fro ${fro ? fro.n : '?'} | frames ${far.frames} moved ${far.moved} held ${far.held} | over ${JSON.stringify(far.over)} | largest ${mx} m | over 0.5 m ${big ? big.n : '?'} | deep in the boss: body-frames ${deep ? deep.bodyFrames : '?'}, spells over 0.2 s ${deep ? deep.over02s : '?'}, over 0.5 s ${deep ? deep.over05s : '?'} | drops ${dr ? dr.n : '?'}`;
  }
  console.log(s);
  for (const l of F) console.log('   ' + l.slice(0, 5000));
  if (nl) console.log('   LAVA: ' + JSON.stringify(lv.lava).slice(0, 6000));
  if (ins && ins.n) console.log('   INSIDE A SOLID: ' + JSON.stringify(ins.inside).slice(0, 4000));
  if (deep && (deep.over05s || 0) > 0) console.log('   longest spells inside the boss: ' + JSON.stringify(deep.longest).slice(0, 1500));
  if (dr && dr.n) console.log('   drops: ' + JSON.stringify((dr.drops || []).map((x) => ({ who: x.who, kit: x.kit, t: x.t, at: x.at, floor: x.floor }))).slice(0, 1500));
}
console.log(`\n== TOTAL ${T.n} runs (${T.noRes} with no RESULT), ${T.traced} traced | runs with a squad lava death ${T.lavaRuns} (deaths ${T.lava}) | inside a solid: ${T.insRuns} runs (${T.ins}) | bad moves: ${T.badRuns} runs (${T.bad}) | over the bound: ${T.farRuns} runs (${T.far}) | to and fro: ${T.froRuns} runs (${T.fro})`);
console.log(`== the push, ${T.traced} traced runs: frames ${T.frames}, moved ${T.moved}, held ${T.held} | moves over ${JSON.stringify(over)} | over 0.5 m ${T.big} by ${JSON.stringify(why)} | largest one-frame move ${maxMove[0]} m (${maxMove[1]})`);
console.log(`== deep in the boss (over 0.3 m): body-frames ${T.deepFrames}, spells over 0.2 s ${T.over02s}, over 0.5 s ${T.over05s} | drops ${T.drops}`);
console.log('== longest by the boss\'s move: ' + Object.entries(by).sort((a, b) => b[1].max - a[1].max).map(([m, v]) => `${m} ${v.max} (n ${v.n})`).join(', '));
EOF

# ---------------------------------------------------------------- 1. boss-push on caldera
BLK "1. boss-push on caldera: old scenes + mac + ease; prop (400 seeded), side by side"
pg push MAP=caldera MODE=boss PAGE=$TS/boss-push.js PAGE_ARGS=only=east,south,shore,mid,ram,collar,hook,mac,ease WATCHDOG=3600000 &
pg prop MAP=caldera MODE=boss PAGE=$TS/boss-push.js PAGE_ARGS=only=prop,seed=6303,from=0,n=400 WATCHDOG=3600000 &
wait
for n in push prop; do echo "== $n: $(res "$J/t/$n.log")"; lines "$J/t/$n.log" 700; done
grep -E '^(PASS|FAIL) .*ease' "$J/t/push.log" | cut -c1-2500 | sed 's/^/   ease> /'

# ---------------------------------------------------------------- 2. boss-push hook + ease on the other boss stages
BLK "2. boss-push only=hook,ease on calamari / treehills / kelpline"
for s in calamari treehills kelpline; do slot; pg push-$s MAP=$s MODE=boss PAGE=$TS/boss-push.js PAGE_ARGS=only=hook,ease WATCHDOG=3600000 & done; wait
for s in calamari treehills kelpline; do echo "== push-$s: $(res "$J/t/push-$s.log")"; lines "$J/t/push-$s.log" 700; done

# ---------------------------------------------------------------- 3. bosslava: 30 traced + 10 plain on caldera
BLK "3. bosslava-trace x30 + bosslava x10 on caldera, 2 at a time"
for k in $(seq 1 30); do
  slot; pg tr-$k MAP=caldera MODE=boss PAGE=$TS/bosslava-trace.js WATCHDOG=2400000 &
  if [ $((k % 3)) -eq 0 ]; then slot; pg bl-$((k / 3)) MAP=caldera MODE=boss PAGE=$RT/bosslava.js WATCHDOG=2400000 & fi
done; wait
node "$J/sum.cjs" "$J/t" $(for k in $(seq 1 30); do echo tr-$k; done) $(for k in $(seq 1 10); do echo bl-$k; done)

# ---------------------------------------------------------------- 4. the trace on the other boss stages
BLK "4. bosslava-trace on calamari x2, treehills x1, kelpline x1"
for n in calamari-1 calamari-2 treehills-1 kelpline-1; do slot; pg trx-$n MAP=${n%-*} MODE=boss PAGE=$TS/bosslava-trace.js WATCHDOG=2400000 & done; wait
node "$J/sum.cjs" "$J/t" trx-calamari-1 trx-calamari-2 trx-treehills-1 trx-kelpline-1

# ---------------------------------------------------------------- 5. the boss still roams: probe-bosscamp, boss-check
BLK "5. probe-bosscamp x10 (caldera); boss-check caldera x5, calamari / treehills / kelpline x2 each"
for k in $(seq 1 10); do slot; pg bc-$k MAP=caldera MODE=boss PAGE=$RT/probe-bosscamp.js WATCHDOG=2400000 & done
for k in 1 2 3 4 5; do slot; pg chk-caldera-$k MAP=caldera MODE=boss PAGE=$BC WATCHDOG=2400000 & done
for s in calamari treehills kelpline; do for k in 1 2; do slot; pg chk-$s-$k MAP=$s MODE=boss PAGE=$BC WATCHDOG=2400000 & done; done; wait
for k in $(seq 1 10); do f="$J/t/bc-$k.log"; echo "== bc-$k: $(res "$f")"; grep -E '^FAIL' "$f" | cut -c1-400 | sed 's/^/   /'; done
echo "== probe-bosscamp all-pass: $(p=0; t=0; for k in $(seq 1 10); do t=$((t+1)); grep -qE '^RESULT 7/7' "$J/t/bc-$k.log" && p=$((p+1)); done; echo "$p of $t 7/7")"
for s in caldera calamari treehills kelpline; do for f in "$J"/t/chk-$s-*.log; do echo "== $(basename "$f" .log): $(res "$f")"; grep -E '^FAIL' "$f" | sed -E 's/"trail":\[[^]]*\]/"trail":[..]/' | cut -c1-300 | sed 's/^/   /'; done; done
echo "== boss-check results: $(for s in caldera calamari treehills kelpline; do printf '%s: %s; ' $s "$(for f in "$J"/t/chk-$s-*.log; do grep -oE '^RESULT [0-9]+/[0-9]+' "$f" | cut -c8-; done | tr '\n' ' ')"; done)"
echo "   (at 7a271ff2, JOB-43: caldera 6/6; calamari 6/6, treehills 4/6, kelpline 5/6 are those stages' own standing lines)"

# ---------------------------------------------------------------- 6. boss matches, DIAG=1
BLK "6. match.cjs MODE=boss SECS=180 DIAG=1: caldera x3, calamari x1"
for k in 1 2 3; do slot; env MAP=caldera MODE=boss SECS=180 DIAG=1 $R tools/botlab/match.cjs > "$J/t/mb-caldera-$k.log" 2>&1 & done
slot; env MAP=calamari MODE=boss SECS=180 DIAG=1 $R tools/botlab/match.cjs > "$J/t/mb-calamari.log" 2>&1 &
wait
for n in mb-caldera-1 mb-caldera-2 mb-caldera-3 mb-calamari; do f="$J/t/$n.log"
  echo "== $n: $(grep -E '^== |^WATCHDOG|HARNESS|MAP MISMATCH' "$f" | tr '\n' ' ' | cut -c1-300)"
  grep -E '^   (splats by cause|LAVA deaths|STUCK episodes|DIAG:|stuck |wall climbs|STRANDED|FRAME ERR)' "$f" | cut -c1-700
  grep -E '^      plan ' "$f" | head -12 | cut -c1-400
  grep -E '^CONSOLE' -A6 "$f" | cut -c1-300; done

cd "$RP"; rm -rf "$M"
echo; echo "### done load $(sysctl -n vm.loadavg) | $(date +%H:%M)   (logs kept in $J/t)"
