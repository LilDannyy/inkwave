#!/bin/bash
# kind: tests
# timeout: 2
# [b5-bluestone] JOB-65 (A6.6, part 2): the Mitts flight check asked once a leap and only where there is lava, at b5-caldera-eng3 2c66e445
# against 1b44a718 (before): its cost on three stages, the seeded leaps, lava-bots mitts at 30 and 60 Hz; the two new tests (lookout-claim,
# mitts-special) at the head and with their rules undone in a scratch copy (they must FAIL there).
H=2c66e445; B=1b44a718
set -u
J="$JOB_OUT"; RP="$PWD"; mkdir -p "$J/t"
R=tools/botlab/run.sh; TS=tools/botlab/tests; RT=tools/botlab/jobs/batch5/stages/caldera/review-tools
for c in $H $B; do git cat-file -e "$c^{commit}" 2>/dev/null || git fetch -q origin b5-caldera-eng3; git cat-file -e "$c^{commit}" 2>/dev/null || { echo "### $c is not here after a fetch: nothing run"; exit 1; }; done
L() { sysctl -n vm.loadavg | awk '{print $2}'; }
BLK() { echo; echo "======== $1   [load $(L)] $(date +%H:%M)"; }
X() { rm -rf "$2"; mkdir -p "$2"; git -C "$RP" archive "$1" | tar -x -C "$2"; ln -s "$RP/node_modules" "$2/node_modules"; }
slot() { while [ "$(jobs -rp | wc -l)" -ge 2 ]; do sleep 2; done; }
pg() { local n=$1; shift; env WATCHDOG=3000000 "$@" $R tools/botlab/page.cjs > "$J/t/$n.log" 2>&1; }
res() { echo "$(grep -E '^RESULT|^WATCHDOG|HARNESS ERR|MAP MISMATCH' "$1" | tr '\n' ' ') $(grep -c '^FAIL' "$1") FAIL"; }
show() { local f="$J/t/$1.log"; echo "== $1: $(res "$f")"; grep -E '^FAIL ' "$f" | cut -c1-700; grep -E '^console errors' "$f" | grep -v none
  { echo "== $1: $(res "$f")"; grep -E '^(PASS|FAIL) ' "$f" | cut -c1-"${2:-420}"; grep -E '^console errors' "$f"; grep -qE '^RESULT' "$f" || tail -8 "$f" | cut -c1-400; } >> "$J/${3:-all}.txt"; }
echo "### $(basename "$0") load $(sysctl -n vm.loadavg) | b5-caldera-eng3 $H (pinned) | $(date '+%F %H:%M')"
cat > "$J/cost.cjs" <<'EOC'
// cost.cjs <tree>: count and time every botFlightOk in that tree's mitts.js; write tests/lava-bots-cost.js = lava-bots.js with the sums as one more line
const fs = require('fs'), t = process.argv[2] + '/', f = t + 'src/game/kits/mitts.js'; let s = fs.readFileSync(f, 'utf8');
const one = (a, b) => { if (s.split(a).length !== 2) { console.log('PATCH FAILED ' + a); process.exit(1); } s = s.replace(a, () => b); };
one('function botFlightOk(a, k, c, count = true) {', `function botFlightOk(a, k, c, count = true) { const A = (globalThis.__ask ||= { ms: [], plan: 0, rel: 0, crouch: 0, frames: new Set() }), q0 = performance.now(); const r = botFlightOkI(a, k, c, count); A.ms.push(performance.now() - q0); if (count) A.plan++; else A.rel++; return r; }
function botFlightOkI(a, k, c, count = true) {`);
one('  k.botWant = c; k.botKind = kind;\n', "  k.botWant = c; k.botKind = kind; (globalThis.__ask ||= { ms: [], plan: 0, rel: 0, crouch: 0 }).crouch++;\n");
fs.writeFileSync(f, s);
let p = fs.readFileSync(t + 'tools/botlab/tests/lava-bots.js', 'utf8').trim().replace(/;$/, '');
const i = p.indexOf('(async () => {'); if (i < 0) { console.log('PATCH FAILED page'); process.exit(1); }
fs.writeFileSync(t + 'tools/botlab/tests/lava-bots-cost.js', p.slice(0, i) + `(async () => { globalThis.__ask = { ms: [], plan: 0, rel: 0, crouch: 0 }; const { MITTS } = await import('./src/game/kits/mitts.js'), t0 = MITTS.botStats.taken; const out = await ` + p.slice(i) + `;
const A = globalThis.__ask, S = A.ms.slice().sort((a, b) => a - b), q = (k) => +(S[Math.min(S.length - 1, Math.floor(S.length * k))] ?? 0).toFixed(3), taken = MITTS.botStats.taken - t0, sum = S.reduce((x, y) => x + y, 0);
out.push({ name: 'COST', ok: true, info: { asks: S.length, plan: A.plan, release: A.rel, crouches: A.crouch, taken, asksPerLeap: +(S.length / Math.max(1, taken)).toFixed(2), releasePerCrouch: +(A.rel / Math.max(1, A.crouch)).toFixed(2), msMedian: q(0.5), msP95: q(0.95), msMax: q(1), msPerCrouch: +(sum / Math.max(1, A.crouch)).toFixed(2), iso: !!globalThis.crossOriginIsolated } }); return out; })()`);
EOC
for v in new:$H old:$B cnew:$H cold:$B noA:$H noB:$H noG:$H; do X ${v#*:} "$J/m-${v%:*}"; done
node "$J/cost.cjs" "$J/m-cnew" || exit 1; node "$J/cost.cjs" "$J/m-cold" || exit 1
# the mutants: noA the claim's release rules (role, tower out 2 s, the ban) undone; noB "a new claim only with the tower in reach" undone;
# noG the special gate undone
node -e '
const fs=require("fs"),J=process.argv[1];const cut=(f,a,b,n)=>{let s=fs.readFileSync(f,"utf8");const i=s.indexOf(a),j=s.indexOf(b,i);if(i<0||j<0||s.indexOf(a,i+1)>=0){console.log("MUTANT FAILED "+n);process.exit(1)}s=s.slice(0,i)+s.slice(j);fs.writeFileSync(f,s);console.log("== mutant "+n+": "+(j-i)+" characters out")};
cut(J+"/m-noA/src/game/lava.js","      if (cur && cur._look === T.L && this.m.tower) {","      if (!active) { if (cur) this._lookRelease(cur);","noA");
cut(J+"/m-noB/src/game/lava.js","        if (!this._lookUse(b, T, 0)) continue;","        if (this._foot(a).kind) continue;","noB");
cut(J+"/m-noG/src/game/botSpecials.js","  const k = SM && SM.h.wet.length && a.weaponRunner?.kit;","  if (!BODY_SPECIALS[id] || !SM","noG");' "$J" || exit 1
at() { local t=$1; shift; ( cd "$J/m-$t" && pg "$@" ); }
sho() { local f="$J/t/$1.log"; echo "== $1: $(res "$f")"; grep -E '^(PASS|FAIL) ' "$f" | cut -c1-"${2:-900}"; grep -E '^console errors' "$f" | grep -v none; grep -qE '^RESULT' "$f" || tail -5 "$f" | cut -c1-400; }
BLK "the new tests"
slot; at new look60 MAP=caldera MODE=tower PAGE=$TS/lookout-claim.js & slot; at new look30 MAP=caldera MODE=tower PAGE=$TS/lookout-claim.js PAGE_ARGS=hz=30 &
slot; at new gate60 MAP=caldera MODE=turf PAGE=$TS/mitts-special.js & slot; at new gate30 MAP=caldera MODE=turf PAGE=$TS/mitts-special.js PAGE_ARGS=hz=30 &
slot; at new gmatch MAP=caldera MODE=turf PAGE=$TS/mitts-special.js "PAGE_ARGS=only=match;hz=60" &
slot; at noA look-noA MAP=caldera MODE=tower PAGE=$TS/lookout-claim.js PAGE_ARGS=reps=1 & slot; at noB look-noB MAP=caldera MODE=tower PAGE=$TS/lookout-claim.js "PAGE_ARGS=only=D;reps=1" &
slot; at noG gate-noG MAP=caldera MODE=turf PAGE=$TS/mitts-special.js & wait
{ for n in look60 look30 gate60 gate30 gmatch; do sho $n 2600; done; } > "$J/a-new.txt"; { for n in look-noA look-noB gate-noG; do sho $n 1500; done; } > "$J/b-undone.txt"
BLK "the cost (lava-bots only=mitts, 8 trials; one at a time)"
for s in caldera bluestone halyard; do for v in cold cnew; do at $v cost-$s-$v MAP=$s MODE=turf PAGE=$TS/lava-bots-cost.js "PAGE_ARGS=only=mitts;trials=8"; done; done
for s in caldera bluestone halyard; do for v in cold cnew; do f="$J/t/cost-$s-$v.log"; echo "== cost $s $v: $(res "$f") $(grep COST "$f" | cut -c1-500)"; grep -E 'yardstick|leaps taken and' "$f" | cut -c1-700; done; done > "$J/c-cost.txt"
BLK "seeded leaps, lava-bots"
for v in old new; do slot; at $v fl7-$v MAP=caldera MODE=turf PAGE=$TS/mitts-flight.js & slot; at $v fl11-$v MAP=caldera MODE=turf PAGE=$TS/mitts-flight.js "PAGE_ARGS=only=prop;seed=11;n=4000" & done
slot; at new fl60-new MAP=caldera MODE=turf PAGE=$TS/mitts-flight.js "PAGE_ARGS=hz=60" & slot; at old fl60-old MAP=caldera MODE=turf PAGE=$TS/mitts-flight.js "PAGE_ARGS=hz=60" &
slot; at new lb30 MAP=caldera MODE=turf PAGE=$TS/lava-bots.js "PAGE_ARGS=only=mitts;trials=20" & slot; at new lb60 MAP=caldera MODE=turf PAGE=$TS/lava-bots.js "PAGE_ARGS=only=mitts;trials=20;hz=60" & wait
{ for n in fl7-old fl7-new fl11-old fl11-new fl60-old fl60-new; do sho $n 520; done; } > "$J/d-seeded.txt"; { for n in lb30 lb60; do sho $n 420; done; } > "$J/e-lavabots.txt"
for f in a-new b-undone c-cost d-seeded e-lavabots; do grep '^== ' "$J/$f.txt" | cut -c1-600; done
cd "$RP"; rm -rf "$J"/m-*; echo "### done $(date +%H:%M)"
