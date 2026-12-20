#!/bin/bash
# kind: tests
# timeout: 5
# [b5-bluestone] JOB-43 = the lead's BEHAVIOUR record at b5-caldera-art 7a271ff2 (fix round A5; engine 12e85dbb, net-lava
# test 6ae04a5c), part A: Boss Battle. Pinned with git archive (the branch moves). Report only: nothing is fixed.
#   A1. review-tools/bosslava.js (MAP=caldera MODE=boss, page.cjs) x10: squad lava deaths per run, each with its trail
#   A2. tests/boss-push.js x3 (8/8), tests/boss-wedge.js x2 (2/2)
#   A3. review-tools/probe-bosscamp.js x40: passes, worst idle, worst "neither", longest south-end spell
#   A4. boss-check (jobs/stretch/boss-check.js) caldera x10; calamari / treehills / kelpline x3 each
#   A5. match.cjs MODE=boss SECS=180 DIAG=1 x5 on caldera (a temp copy with the lava-death hook), x1 each on calamari /
#       treehills / kelpline: splats by cause, stuck episodes over 5 s, console
# 3 at a time (SLOTS=3). JOB-44 (B), JOB-45 (C, alone) and JOB-46 (D) follow.
set -u
J="$JOB_OUT"; RP="$PWD"; mkdir -p "$J/t"
R=tools/botlab/run.sh; TS=tools/botlab/tests; RT=tools/botlab/jobs/batch5/stages/caldera/review-tools; BC=tools/botlab/jobs/stretch/boss-check.js
cp "$RP/tools/botlab/jobs/batch5/bluestone/lava-deaths-hook.cjs" "$J/"
git cat-file -e '7a271ff2^{commit}' 2>/dev/null || git fetch -q origin b5-caldera-art
L() { sysctl -n vm.loadavg | awk '{print $2}'; }
TOP() { ps -Ao pcpu,comm -r | sed -n '2,5p' | awk '{c=$1; $1=""; n=split($0,a,"/"); printf "%s%% %s; ", c, a[n]}'; }
BLK() { echo; echo "======== $1   [1-min load before: $(L) | top CPU: $(TOP)] $(date +%H:%M)"; }
res() { echo "$(grep -E '^RESULT|^WATCHDOG|HARNESS ERR|MAP MISMATCH' "$1" | tr '\n' ' ') $(grep -c '^FAIL' "$1") FAIL"; }
X() { rm -rf "$2"; mkdir -p "$2"; git -C "$RP" archive "$1" | tar -x -C "$2"; ln -s "$RP/node_modules" "$2/node_modules"; }
slot() { while [ "$(jobs -rp | wc -l)" -ge 3 ]; do sleep 2; done; }
pg() { local n=$1; shift; env "$@" $R tools/botlab/page.cjs > "$J/t/$n.log" 2>&1; }
echo "### BEHAVIOUR record part A (JOB-43) load $(sysctl -n vm.loadavg) | b5-caldera-art 7a271ff2 (pinned) | $(date '+%F %H:%M')"
M="$J/m-7a"; X 7a271ff2 "$M"; cd "$M" || exit 1
cp tools/botlab/match.cjs tools/botlab/match-lava.cjs && node "$J/lava-deaths-hook.cjs" tools/botlab/match-lava.cjs || exit 1

# ---------------------------------------------------------------- A1. bosslava x10
BLK "A1. bosslava.js x10 (MAP=caldera MODE=boss), 3 at a time"
for k in $(seq 1 10); do slot; pg bl-$k MAP=caldera MODE=boss PAGE=$RT/bosslava.js WATCHDOG=1200000 & done; wait
for k in $(seq 1 10); do f="$J/t/bl-$k.log"; echo "== bl-$k: $(res "$f")"
  grep -E '^(PASS|FAIL) no squad death in the lava' "$f" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const l=s.trim();if(!l){console.log("   (no lava line)");return}const j=JSON.parse(l.slice(l.indexOf("  {")+2));const by={};for(const c of j.causes||[])by[c]=(by[c]||0)+1;console.log(`   squad lava deaths ${(j.lava||[]).length} | all squad deaths ${j.deaths} by cause ${JSON.stringify(by)} | lava y ${j.lavaY} | sim ${j.simT} s`);for(const d of j.lava||[]){const {trail,...x}=d;console.log("   LAVA DEATH "+JSON.stringify(x).slice(0,900));if(trail)console.log("      trail "+JSON.stringify(trail.slice(-30)).slice(0,3000))}})'
  grep -E '^FAIL' "$f" | grep -v 'no squad death in the lava' | cut -c1-400 | sed 's/^/   /'; done

# ---------------------------------------------------------------- A2. boss-push x3, boss-wedge x2
BLK "A2. boss-push.js x3, boss-wedge.js x2 (caldera, boss)"
for k in 1 2 3; do slot; pg push-$k MAP=caldera MODE=boss PAGE=$TS/boss-push.js WATCHDOG=1200000 & done
for k in 1 2; do slot; pg wedge-$k MAP=caldera MODE=boss PAGE=$TS/boss-wedge.js WATCHDOG=1200000 & done; wait
for n in push-1 push-2 push-3 wedge-1 wedge-2; do f="$J/t/$n.log"; echo "== $n: $(res "$f")"; grep -E '^(PASS|FAIL) ' "$f" | grep -v '(information)' | cut -c1-330 | sed 's/^/   /'; done

# ---------------------------------------------------------------- A3. probe-bosscamp x40
BLK "A3. probe-bosscamp.js x40 (caldera, boss), 3 at a time"
for k in $(seq 1 40); do slot; pg bc-$k MAP=caldera MODE=boss PAGE=$RT/probe-bosscamp.js WATCHDOG=1200000 & done; wait
for k in $(seq 1 40); do f="$J/t/bc-$k.log"; node -e '
const L = require("fs").readFileSync(process.argv[1], "utf8").split("\n"), n = process.argv[2];
const r = (L.find((l) => /^RESULT|^WATCHDOG|HARNESS ERR/.test(l)) || "(no RESULT)").trim(), F = L.filter((l) => /^FAIL /.test(l));
const g = (re) => { const l = L.find((x) => re.test(x)); if (!l) return {}; try { return JSON.parse(l.slice(l.indexOf("  {") + 2)); } catch (e) { return {}; } };
const id = g(/never stands idle 10 s/), so = g(/no camp at the causeway/), ne = g(/no spell at one spot/), ro = g(/it roams/), mv = g(/it plays its moves/);
console.log(`== ${n}: ${r} ${F.length} FAIL | idle max ${id.maxIdle_s} s at ${JSON.stringify(id.idleAt || null).slice(0, 120)} | neither max ${ne.maxNeither_s} s at ${JSON.stringify(ne.neitherAt || null).slice(0, 100)} | south end ${so.southEnd_s} s (neither ${so.southEndNeither_s} s) | longest spell ${so.longestSpell_s} s at ${JSON.stringify(so.at)} | halves ${JSON.stringify(so.halves_s)} camps ${so.camps} backOuts ${so.backOuts} | walked ${ro.dist_m} m, cells ${ro.cells4m} | moves ${Object.keys(mv.played || {}).length}, stuns ${mv.stuns}, hp ${mv.hp}, dead ${mv.dead}`);
for (const l of F) console.log("   " + l.slice(0, 300));' "$f" bc-$k; done
node -e '
const fs = require("fs"), d = process.argv[1]; let pass = 0, n = 0, wi = [0, ""], wn = [0, ""], ws = [0, ""], wsp = [0, ""];
for (let k = 1; k <= 40; k++) { const f = d + "/bc-" + k + ".log"; if (!fs.existsSync(f)) continue; const L = fs.readFileSync(f, "utf8").split("\n"); n++;
  const r = L.find((l) => /^RESULT/.test(l)) || ""; const m = /RESULT (\d+)\/(\d+)/.exec(r); if (m && m[1] === m[2]) pass++;
  const g = (re) => { const l = L.find((x) => re.test(x)); if (!l) return {}; try { return JSON.parse(l.slice(l.indexOf("  {") + 2)); } catch (e) { return {}; } };
  const id = g(/never stands idle 10 s/), so = g(/no camp at the causeway/), ne = g(/no spell at one spot/);
  if ((id.maxIdle_s || 0) > wi[0]) wi = [id.maxIdle_s, "bc-" + k]; if ((ne.maxNeither_s || 0) > wn[0]) wn = [ne.maxNeither_s, "bc-" + k];
  if ((so.southEnd_s || 0) > ws[0]) ws = [so.southEnd_s, "bc-" + k + " (neither " + so.southEndNeither_s + " s)"]; if ((so.longestSpell_s || 0) > wsp[0]) wsp = [so.longestSpell_s, "bc-" + k]; }
console.log(`== probe-bosscamp: ${pass} of ${n} all-pass | worst idle ${wi[0]} s (${wi[1]}) | worst neither ${wn[0]} s (${wn[1]}) | longest south-end spell ${ws[0]} s (${ws[1]}) | longest spell anywhere ${wsp[0]} s (${wsp[1]})`);' "$J/t"

# ---------------------------------------------------------------- A4. boss-check
BLK "A4. boss-check caldera x10; calamari / treehills / kelpline x3 each, 3 at a time"
for k in $(seq 1 10); do slot; pg chk-caldera-$k MAP=caldera MODE=boss PAGE=$BC WATCHDOG=1200000 & done
for s in calamari treehills kelpline; do for k in 1 2 3; do slot; pg chk-$s-$k MAP=$s MODE=boss PAGE=$BC WATCHDOG=1200000 & done; done; wait
for s in caldera calamari treehills kelpline; do for f in "$J"/t/chk-$s-*.log; do n=$(basename "$f" .log); node -e '
const L = require("fs").readFileSync(process.argv[1], "utf8").split("\n"), n = process.argv[2];
const r = (L.find((l) => /^RESULT|^WATCHDOG|HARNESS ERR|MAP MISMATCH/.test(l)) || "(no RESULT)").trim(), F = L.filter((l) => /^FAIL /.test(l));
const g = (re) => { const l = L.find((x) => re.test(x)); if (!l) return {}; try { return JSON.parse(l.slice(l.indexOf("  {") + 2)); } catch (e) { return {}; } };
const ro = g(/it roams/), id = g(/never stands idle/), sp = g(/seconds on each half/), hg = g(/home ground/), mv = g(/plays its moves/);
console.log(`== ${n}: ${r} ${F.length} FAIL | home ${hg.area_m2} m2 | walked ${ro.dist_m} m, cells ${ro.cells4m} | idle max ${id.maxIdle_s} s | halves ${JSON.stringify(sp.halves_s)} longest spell ${sp.longestSpell_s} s at ${JSON.stringify(sp.at)} camps ${sp.camps} backOuts ${sp.backOuts} | moves ${Object.keys(mv.played || {}).length}, stuns ${mv.stuns}`);
for (const l of F) console.log("   " + l.replace(/"trail":\[[^\]]*(\][^\]]*)*\]/, "\"trail\":[..]").slice(0, 260));' "$f" "$n"; done; done
echo "== boss-check all-pass counts: $(for s in caldera calamari treehills kelpline; do p=0; t=0; for f in "$J"/t/chk-$s-*.log; do t=$((t+1)); grep -qE '^RESULT 6/6' "$f" && p=$((p+1)); done; printf '%s %s of %s 6/6 (results: %s); ' $s $p $t "$(for f in "$J"/t/chk-$s-*.log; do grep -oE '^RESULT [0-9]+/[0-9]+' "$f" | cut -c8-; done | tr '\n' ' ')"; done)"

# ---------------------------------------------------------------- A5. boss matches, DIAG=1
BLK "A5. match.cjs MODE=boss SECS=180 DIAG=1: x5 caldera (lava-death hook copy), x1 calamari / treehills / kelpline, 3 at a time"
for k in 1 2 3 4 5; do slot; env MAP=caldera MODE=boss SECS=180 DIAG=1 $R tools/botlab/match-lava.cjs > "$J/t/mb-caldera-$k.log" 2>&1 & done
for s in calamari treehills kelpline; do slot; env MAP=$s MODE=boss SECS=180 DIAG=1 $R tools/botlab/match.cjs > "$J/t/mb-$s.log" 2>&1 & done; wait
for n in mb-caldera-1 mb-caldera-2 mb-caldera-3 mb-caldera-4 mb-caldera-5 mb-calamari mb-treehills mb-kelpline; do f="$J/t/$n.log"
  echo "== $n: $(grep -E '^== |^WATCHDOG|HARNESS|MAP MISMATCH' "$f" | tr '\n' ' ' | cut -c1-300)"
  grep -E '^   (splats by cause|LAVA deaths|STUCK episodes|DIAG:|stuck |wall climbs|STRANDED|FRAME ERR)' "$f" | cut -c1-700
  grep -E '^      plan ' "$f" | head -12 | cut -c1-400
  grep -E '^CONSOLE' -A6 "$f" | cut -c1-300; done

cd "$RP"; rm -rf "$M"
echo; echo "### done load $(sysctl -n vm.loadavg) | top CPU: $(TOP)| $(date +%H:%M)"
