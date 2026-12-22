#!/bin/bash
# kind: tests
# timeout: 6
# [b5-bluestone] JOB-48 (written by the lead: the helper session was offline) = an INTERIM reading of Highmark fix round A6.3
# at b5-caldera-boss2 2d595598 (game code 61d637fb; pinned with git archive). Report only: nothing is fixed.
#   1. tests/boss-push.js once, the old scenes and 'mac' (expect 9/9; 'mac': 0 of 96 pairs inside the Pour Floor's block)
#   2. review-tools/bosslava.js x20 (plain) and tests/bosslava-trace.js x20 (traced), MAP=caldera MODE=boss:
#      squad lava deaths per run (gate 0), 'inside' events (gate 0), one-frame push moves over 0.5 m / 1 m, the ten largest
# 2 sims at a time (16 GB), WATCHDOG 40 min a run.
set -u
J="$JOB_OUT"; RP="$PWD"; mkdir -p "$J/t"
R=tools/botlab/run.sh; TS=tools/botlab/tests; RT=tools/botlab/jobs/batch5/stages/caldera/review-tools
git cat-file -e '2d595598^{commit}' 2>/dev/null || git fetch -q origin b5-caldera-boss2
L() { sysctl -n vm.loadavg | awk '{print $2}'; }
X() { rm -rf "$2"; mkdir -p "$2"; git -C "$RP" archive "$1" | tar -x -C "$2"; ln -s "$RP/node_modules" "$2/node_modules"; }
slot() { while [ "$(jobs -rp | wc -l)" -ge 2 ]; do sleep 2; done; }
pg() { local n=$1; shift; env "$@" $R tools/botlab/page.cjs > "$J/t/$n.log" 2>&1; }
res() { echo "$(grep -E '^RESULT|^WATCHDOG|HARNESS ERR|MAP MISMATCH' "$1" | tr '\n' ' ') $(grep -c '^FAIL' "$1") FAIL"; }
echo "### A6.3 interim (JOB-48) load $(sysctl -n vm.loadavg) | b5-caldera-boss2 2d595598 (pinned) | $(date '+%F %H:%M')"
M="$J/m-2d"; X 2d595598 "$M"; cd "$M" || exit 1

echo; echo "======== 1. boss-push: old scenes + mac, once   [load $(L)] $(date +%H:%M)"
pg push MAP=caldera MODE=boss PAGE=$TS/boss-push.js PAGE_ARGS=only=east,south,shore,mid,ram,collar,hook,mac WATCHDOG=2400000
echo "== push: $(res "$J/t/push.log")"; grep -E '^(PASS|FAIL) ' "$J/t/push.log" | grep -v '(information)' | cut -c1-420 | sed 's/^/   /'

echo; echo "======== 2. bosslava x20 plain + x20 traced, 2 at a time   [load $(L)] $(date +%H:%M)"
for k in $(seq 1 20); do
  slot; pg bl-$k MAP=caldera MODE=boss PAGE=$RT/bosslava.js WATCHDOG=2400000 &
  slot; pg tr-$k MAP=caldera MODE=boss PAGE=$TS/bosslava-trace.js WATCHDOG=2400000 &
done; wait

cat > "$J/sum.cjs" <<'EOF'
const fs = require('fs'), d = process.argv[2];
const J = (L, re) => { const l = L.find((x) => re.test(x)); if (!l) return null; try { return JSON.parse(l.slice(l.indexOf('  {') + 2)); } catch (e) { return { parseError: 1 }; } };
let n = 0, noRes = 0, lavaRuns = 0, lavaDeaths = 0, insideRuns = 0, insideN = 0, o05 = 0, o1 = 0, w05 = 0, w1 = 0, drops = 0, traced = 0, refused = 0, calls = 0;
const big = [], by = {};
for (const p of ['bl', 'tr']) for (let k = 1; k <= 20; k++) {
  const f = `${d}/${p}-${k}.log`; if (!fs.existsSync(f)) { console.log(`== ${p}-${k}: (no log)`); continue; }
  const L = fs.readFileSync(f, 'utf8').split('\n'); n++;
  const r = (L.find((l) => /^RESULT|^WATCHDOG|HARNESS ERR/.test(l)) || '(no RESULT)').trim(); if (!/^RESULT/.test(r)) noRes++;
  const F = L.filter((l) => /^FAIL /.test(l));
  const lv = J(L, /^(PASS|FAIL) no squad death in the lava/), nl = lv && lv.lava ? lv.lava.length : null;
  if (nl) { lavaRuns++; lavaDeaths += nl; }
  const extra = [];
  let s = `== ${p}-${k}: ${r} ${F.length} FAIL | squad lava deaths ${nl} | squad downs ${lv && lv.deaths ? lv.deaths.length : '?'} | simT ${lv ? lv.simT : '?'}`;
  if (p === 'tr') {
    const ins = J(L, /^(PASS|FAIL) no squad body.s middle inside a solid/), pu = J(L, /^(PASS|FAIL) the push in one frame/), wf = J(L, /^(PASS|FAIL) the push over a whole frame/), dr = J(L, /^(PASS|FAIL) drops/);
    if (pu && pu.over) { traced++; calls += pu.calls || 0; refused += pu.refused || 0; o05 += pu.over['0.5'] || 0; o1 += pu.over['1'] || 0;
      for (const [m, v] of Object.entries(pu.by || {})) { const b = by[m] || (by[m] = { n: 0, max: 0 }); b.n += v.n || 0; b.max = Math.max(b.max, v.max || 0); }
      for (const b of pu.big || []) big.push(Object.assign({ run: `tr-${k}` }, b)); }
    if (wf && wf.over) { w05 += wf.over['0.5'] || 0; w1 += wf.over['1'] || 0; }
    if (ins && ins.n) { insideRuns++; insideN += ins.n; }
    if (dr) drops += dr.n || 0;
    s += ` | inside ${ins ? ins.n : '?'} | push calls ${pu ? pu.calls : '?'} refused ${pu ? pu.refused : '?'} over0.5 ${pu && pu.over ? pu.over['0.5'] : '?'} over1 ${pu && pu.over ? pu.over['1'] : '?'} | whole frame over0.5 ${wf && wf.over ? wf.over['0.5'] : '?'} over1 ${wf && wf.over ? wf.over['1'] : '?'} | drops ${dr ? dr.n : '?'}`;
    if (ins && ins.n) extra.push('   INSIDE: ' + JSON.stringify(ins.inside).slice(0, 4000));
    if (dr && dr.n) extra.push('   drops: ' + JSON.stringify((dr.drops || []).map((x) => ({ who: x.who, kit: x.kit, t: x.t, at: x.at, floor: x.floor }))).slice(0, 1200));
  }
  console.log(s); for (const e of extra) console.log(e);
  for (const l of F) console.log('   ' + l.slice(0, 6000));
  if (nl) console.log('   LAVA: ' + JSON.stringify(lv.lava).slice(0, 6000));
}
console.log(`\n== bosslava: ${n} runs (${noRes} with no RESULT) | runs with a squad lava death ${lavaRuns} (deaths ${lavaDeaths}) | traced runs ${traced}: runs with an 'inside' event ${insideRuns} (events ${insideN}), drops ${drops}`);
console.log(`== the push in one frame, ${traced} traced runs: calls ${calls}, refused ${refused}; per body circle over 0.5 m ${o05}, over 1 m ${o1}; whole frame over 0.5 m ${w05}, over 1 m ${w1}`);
console.log('== longest by the boss\'s move: ' + Object.entries(by).sort((a, b) => b[1].max - a[1].max).map(([m, v]) => `${m} ${v.max} (n ${v.n})`).join(', '));
big.sort((a, b) => (b.len || 0) - (a.len || 0));
console.log('== the ten largest one-frame moves:'); for (const b of big.slice(0, 10)) console.log('   ' + JSON.stringify(b).slice(0, 700));
EOF
node "$J/sum.cjs" "$J/t"
cd "$RP"; rm -rf "$M"
echo; echo "### done load $(sysctl -n vm.loadavg) | $(date +%H:%M)   (logs kept in $J/t)"
