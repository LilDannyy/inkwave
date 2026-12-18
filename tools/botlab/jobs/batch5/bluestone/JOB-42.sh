#!/bin/bash
# kind: tests
# after: JOB-41
# timeout: 6
# [b5-bluestone] JOB-42 = the lead's JOB-39 part 2 (summary JOB-39c), second half, at b5-caldera-art ce090442 (pinned):
#   B. a match per mode on caldera (Turf War 3:00, Zones, Tower, Bazookarp, Boss 3:00) through TEMP COPIES of the match
#      tools patched by lava-deaths-hook.cjs (every lava death: brain mode, _lavaEsc, special, where, the lava's phase);
#      then one Turf War each on Halyard, Bluestone and Gulper Aquarium (the shared bots.js): STUCK, CONSOLE
#   C. cost against Halyard: GPU method C (gpu-sustained.js 'Cdone' via gshoot.cjs; caldera's lava held LOW / HIGH by a
#      PRE wrapper), 3 rounds, day and dusk; perf6 FRESH=1 x3 day / dusk; first-frames-cold x3 and menu-start x4 (C3 is
#      dropped, and says so, if the job is past 4 h by then)
#   D. check-maps (all, and caldera in its five modes), stage-audit x5 modes, caldera-art.js x5 modes, probe-props2,
#      probe-cover2, beta-content (caldera), stage-mods (testbox), world-build (halyard as its header, and caldera)
#   A2. the specials repro: lava-bots 'shelfsp' (temp copy via lava-bots-rule.cjs), 20 trials per special, Kraken first,
#      every special in SPECIAL_ORDER, the shelf scenario's blade kit
#   A5. probe-bosscamp x10 (MAP=caldera MODE=boss), 3 at a time
set -u
J="$JOB_OUT"; RP="$PWD"; T0=$(date +%s); mkdir -p "$J/t" "$J/g" "$J/runs" "$J/ms"
R=tools/botlab/run.sh; TS=tools/botlab/tests; RT=tools/botlab/jobs/batch5/stages/caldera/review-tools
for f in lava-bots-rule.cjs lava-bots-sum.cjs lava-deaths-hook.cjs; do cp "$RP/tools/botlab/jobs/batch5/bluestone/$f" "$J/$f"; done
git cat-file -e 'ce090442^{commit}' 2>/dev/null || git fetch -q origin b5-caldera-art
L() { sysctl -n vm.loadavg | awk '{print $2}'; }
TOP() { ps -Ao pcpu,comm -r | sed -n '2,5p' | awk '{c=$1; $1=""; n=split($0,a,"/"); printf "%s%% %s; ", c, a[n]}'; }
CG() { ps -Ao pcpu,comm | grep -iE 'codex|chatgpt' | grep -v grep | sort -rn | head -2 | awk '{c=$1; $1=""; n=split($0,a,"/"); printf "%s%% %s; ", c, a[n]}'; }
BLK() { echo; echo "======== $1   [1-min load before: $(L) | top CPU: $(TOP)| Codex/ChatGPT: $(CG)] $(date +%H:%M)"; }
res() { echo "$(grep -E '^RESULT|^WATCHDOG|HARNESS ERR' "$1" | tr '\n' ' ') $(grep -c '^FAIL' "$1") FAIL"; }
X() { rm -rf "$2"; mkdir -p "$2"; git -C "$RP" archive "$1" | tar -x -C "$2"; ln -s "$RP/node_modules" "$2/node_modules"; }   # a pinned tree
pg() { local n=$1; shift; env "$@" WATCHDOG=900000 $R tools/botlab/page.cjs > "$J/t/$n.log" 2>&1; }
echo "### JOB-39c part 2 (JOB-42) load $(sysctl -n vm.loadavg) | b5-caldera-art ce090442 (pinned) | $(date '+%F %H:%M')"
M="$J/m-hm"; X ce090442 "$M"; cd "$M" || exit 1
for t in match tower-match karp-match; do cp tools/botlab/$t.cjs tools/botlab/$t-lava.cjs && node "$J/lava-deaths-hook.cjs" tools/botlab/$t-lava.cjs || exit 1; done
cp $TS/lava-bots.js $TS/lava-bots-rule.js && node "$J/lava-bots-rule.cjs" $TS/lava-bots-rule.js || exit 1

# ---------------------------------------------------------------- B. matches
BLK "B1. a match per mode on caldera (temp copies with the lava-death hook), 3 at a time"
MAP=caldera MODE=turf SECS=180 $R tools/botlab/match-lava.cjs > "$J/t/c-turf.log" 2>&1 &
MAP=caldera MODE=zones $R tools/botlab/match-lava.cjs > "$J/t/c-zones.log" 2>&1 &
MAP=caldera $R tools/botlab/tower-match-lava.cjs > "$J/t/c-tower.log" 2>&1 &
wait
MAP=caldera $R tools/botlab/karp-match-lava.cjs > "$J/t/c-karp.log" 2>&1 &
MAP=caldera MODE=boss SECS=180 $R tools/botlab/match-lava.cjs > "$J/t/c-boss.log" 2>&1 &
wait
MS() { for n in "$@"; do f="$J/t/$n.log"
  echo "== $n: $(grep -E '^== |^WATCHDOG|HARNESS|MAP MISMATCH' "$f" | tr '\n' ' ' | cut -c1-300)"
  grep -E '^   (splats by cause|LAVA deaths)' "$f" | cut -c1-2500
  grep -E '^   (stuck |STUCK|carrier-stuck|side-stuck)' "$f" | cut -c1-400
  echo "   $(grep -E '^RESULT_JSON' "$f" | grep -oE '"simT":[0-9.]+|"stuckPct":[0-9.]+|"stuckHoldPct":[0-9.]+|"cov":\[[^]]*\]|"splats":[0-9]+' | tr '\n' ' ')"
  grep -E '^CONSOLE' -A6 "$f" | cut -c1-300; done; }
MS c-turf c-zones c-tower c-karp c-boss
BLK "B2. one Turf War (3:00) each on Halyard, Bluestone and Gulper Aquarium (bots.js is shared), at the same time"
MAP=halyard MODE=turf SECS=180 $R tools/botlab/match.cjs > "$J/t/h-turf.log" 2>&1 &
MAP=bluestone MODE=turf SECS=180 $R tools/botlab/match.cjs > "$J/t/b-turf.log" 2>&1 &
MAP=aquarium MODE=turf SECS=180 $R tools/botlab/match.cjs > "$J/t/a-turf.log" 2>&1 &
wait
MS h-turf b-turf a-turf

# ---------------------------------------------------------------- C1. GPU method C
BLK "C1. GPU method C (Cdone), Halyard and caldera LOW / HIGH alternated, day and dusk, 3 rounds"
PS=tools/botlab/jobs/batch5/bluestone/gpu-sustained.js; GH=tools/botlab/jobs/batch5/bluestone/gshoot.cjs
{ echo "(async () => { const __m = /lava=(low|high)/.exec(String(window.__preArgs || '')), __L = window.__inkwave.match && window.__inkwave.match.lava; if (__m && __L) __L.hold(__m[1]); const __r = await "
  cat "$PS"; echo "; return Object.assign({ lavaHeld: __m ? __m[1] : null, lavaY: __L ? +__L.y.toFixed(2) : null }, __r); })()"; } > "$J/gpu-lava.js"
one() { local map=$1 lv=$2 T=$3 r=$4 f="$J/g/$1-$2-$3-r$4.log"; local PA=""; [ "$lv" != "-" ] && PA="lava=$lv"
  env BOTLAB_OUT="$J/bo" SLOTS=1 MAP=$map TIME=$T MODE=turf SHOTS='[]' OUT="$J/g" PRE="$J/gpu-lava.js" PRE_ARGS="$PA" WATCHDOG=600000 $R "$GH" > "$f" 2>&1
  echo "== sus $map $lv $T r$r: $(grep -E '^PRE ' "$f" | grep -oE '"lavaHeld":("[a-z]+"|null),"lavaY":[-0-9.null]+|"Cissue":[0-9.]+,"Cdone":[0-9.]+' | tr '\n' ' ') $(grep -E 'WATCHDOG|PRE ERROR' "$f" | head -1 | cut -c1-160) load $(L)"; }
for r in 1 2 3; do for T in day dusk; do one halyard - $T $r; one caldera low $T $r; one caldera high $T $r; done; done > "$J/sus.txt"
cat "$J/sus.txt"
node -e '
const L = require("fs").readFileSync(process.argv[1], "utf8").split("\n"), R = {};
for (const l of L) { const m = /^== sus (\S+) (\S+) (\S+) r(\d+): .*"Cdone":([\d.]+)/.exec(l); if (!m) continue;
  const who = m[1] === "halyard" ? "halyard" : "caldera " + m[2]; ((R[m[3]] = R[m[3]] || {})[who] = R[m[3]][who] || {})[m[4]] = +m[5]; }
const med = (a) => { const s = a.filter((x) => Number.isFinite(x)).sort((x, y) => x - y), n = s.length; return !n ? NaN : n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
console.log("method C: GPU ms per frame (Cdone) per round (x ratio to Halyard in the same round) | median ms, median ratio, worst round   [gate <= 1.2x]");
for (const T of ["day", "dusk"]) { const h = (R[T] || {}).halyard || {};
  for (const who of ["halyard", "caldera low", "caldera high"]) { const a = (R[T] || {})[who] || {}, rat = [1, 2, 3].map((r) => a[r] / h[r]);
    const cells = [1, 2, 3].map((r) => a[r] == null ? "  -  " : `${a[r].toFixed(2)}` + (who === "halyard" ? "" : ` (x${(a[r] / h[r]).toFixed(2)})`));
    console.log(`  ${T.padEnd(4)} ${who.padEnd(12)} r1 ${cells[0].padEnd(14)} r2 ${cells[1].padEnd(14)} r3 ${cells[2].padEnd(14)} | median ${med([1, 2, 3].map((r) => a[r])).toFixed(2)}` + (who === "halyard" ? "" : ` x${med(rat).toFixed(2)}, worst round x${Math.max(...rat.filter(Number.isFinite)).toFixed(2)}`)); } }
' "$J/sus.txt" | tee "$J/gate-c.txt"

# ---------------------------------------------------------------- C2. perf6
BLK "C2. perf6 (FRESH=1), caldera (lava LOW at the start) and Halyard alternated, x3 day and x3 dusk"
P=tools/botlab/jobs/batch5/stages/aquarium/tools/perf6.js
for T in day dusk; do for r in 1 2 3; do for map in caldera halyard; do
  env FRESH=1 BOTLAB_OUT="$J/bo" SLOTS=1 MAP=$map TIME=$T MODE=turf SHOTS='[]' OUT="$J/runs" PRE="$P" $R tools/botlab/shoot.cjs > "$J/runs/$map-$T-$r.log" 2>&1
  echo "   perf6 $map $T r$r: $(grep -cE '^PRE \{' "$J/runs/$map-$T-$r.log") PRE line $(grep -E 'WATCHDOG|PRE ERROR' "$J/runs/$map-$T-$r.log" | head -1 | cut -c1-120) load $(L)"
done; done; done
node -e '
const fs = require("fs"), d = process.argv[1] + "/runs", R = {};
for (const f of fs.readdirSync(d).filter((f) => f.endsWith(".log"))) { const [map, T] = f.slice(0, -4).split("-"); const m = /^PRE (\{.*\})\s*$/m.exec(fs.readFileSync(d + "/" + f, "utf8")); if (!m) continue; (R[T + "|" + map] = R[T + "|" + map] || []).push(JSON.parse(m[1])); }
const med = (a) => { const s = [...a].sort((x, y) => x - y), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
console.log("perf6 medians of 3 runs (fresh profile each); caldera / Halyard (runs found: " + Object.entries(R).map(([k, v]) => k + " " + v.length).join(", ") + ")");
for (const T of ["day", "dusk"]) { const a = R[T + "|caldera"] || [], h = R[T + "|halyard"] || [];
  const r = (k, lab) => `${lab} ${med(a.map((x) => x[k])).toFixed(k === "ms" ? 2 : 0)} / ${med(h.map((x) => x[k])).toFixed(k === "ms" ? 2 : 0)} x${(med(a.map((x) => x[k])) / med(h.map((x) => x[k]))).toFixed(2)}`;
  console.log(`  ${T.padEnd(4)}: ${r("calls", "calls")} | ${r("tris", "tris")} | ${r("ms", "cpuRender ms")}`); }
' "$J" | tee "$J/perf.txt"

# ---------------------------------------------------------------- C3. cold load, menu start
if [ $(( $(date +%s) - T0 )) -gt 14400 ]; then BLK "C3. DROPPED: the job is past 4 h ($(( ($(date +%s) - T0) / 60 )) min) — first-frames-cold and menu-start not run"
else
BLK "C3a. first-frames-cold.sh STAGES=caldera,halyard x3"
for k in 1 2 3; do echo "   ffcold-$k load before $(L)"; STAGES=caldera,halyard BOTLAB_OUT="$J/bo-ff" SLOTS=1 bash tools/botlab/first-frames-cold.sh > "$J/ffcold-$k.txt" 2>&1
  echo "== ffcold-$k: $(grep -E '^RESULT' "$J/ffcold-$k.txt" | tail -1)"; grep -E '^== |^FAIL' "$J/ffcold-$k.txt" | cut -c1-330; done
node -e '
const fs = require("fs"), R = {};
for (const f of process.argv.slice(1)) for (const l of fs.readFileSync(f, "utf8").split("\n")) {
  const m = /^== (\w+) .*: load (\d+) ms .*worst intro ([\d.]+) ms @(\d+) \| worst play ([\d.]+) ms @(\d+) .*worst gap between frames ([\d.]+) ms @(\d+) \(over 100: (\d+)\)/.exec(l); if (!m) continue;
  (R[m[1]] = R[m[1]] || []).push({ load: +m[2], intro: [+m[3], +m[4]], play: [+m[5], +m[6]], gap: [+m[7], +m[8]], gaps: +m[9] }); }
const med = (a) => { const s = [...a].sort((x, y) => x - y), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
const worst = (a, k) => a.map((x) => x[k]).sort((p, q) => q[0] - p[0])[0];
for (const [s, a] of Object.entries(R)) console.log(`cold load ${s}: loadMs ${a.map((x) => x.load).join(" / ")} median ${med(a.map((x) => x.load))} | worst intro ${worst(a, "intro")[0]} ms @${worst(a, "intro")[1]} | worst play ${worst(a, "play")[0]} ms @${worst(a, "play")[1]} | worst gap ${worst(a, "gap")[0]} ms @${worst(a, "gap")[1]} | gaps over 100 ms ${a.map((x) => x.gaps).join(" / ")}`);
' "$J"/ffcold-{1,2,3}.txt | tee "$J/ffcold.txt"
BLK "C3b. menu-start.cjs (--disable-gpu-shader-disk-cache, DIAG=1), caldera and Halyard alternated x4"
for k in 1 2 3 4; do for map in caldera halyard; do
  echo "   menu-$map-$k load before $(L)"
  env BOTLAB_OUT="$J/bo-ms" SLOTS=1 MAP=$map DIAG=1 $R --disable-gpu-shader-disk-cache tools/botlab/jobs/batch5/bluestone/menu-start.cjs > "$J/ms/$map-$k.log" 2>&1
done; done
node -e '
const fs = require("fs"), d = process.argv[1] + "/ms";
for (const k of [1, 2, 3, 4]) for (const map of ["caldera", "halyard"]) { const f = `${d}/${map}-${k}.log`; if (!fs.existsSync(f)) continue; const t = fs.readFileSync(f, "utf8");
  const lift = (t.match(/^LIFT .*/m) || ["no LIFT line" + (/^WATCHDOG/m.test(t) ? " (WATCHDOG)" : "")])[0];
  console.log(`== menu ${map} ${k}: ${lift.replace(/ the fade lifts on \w+ after a time-of-day change:/, ":")} | ${(t.match(/^RESULT .*/m) || [""])[0].slice(0, 110)}`);
  for (const l of t.split("\n").filter((x) => x.startsWith("MENU-START "))) { let o; try { o = JSON.parse(l.slice(l.indexOf("{"))); } catch (e) { continue; }
    const over = (o.slowAfter || []).map((x) => `${x.ms} ms @${x.at} s`), lw = (o.liftWorst || []).filter((x) => x[0] > 100).map((x) => `${x[0]} ms @${x[3]} s`);
    console.log(`   -> ${o.to}: gpuDrainMs ${o.gpuDrainMs} | lift worst ${JSON.stringify((o.liftWorst || [])[0] || null)} (over 100: ${o.liftOver100}${lw.length ? ": " + lw.join(", ") : ""}) | after the lift over 100 ms: ${over.length ? over.join(", ") : "none"}`); }
  const ce = (t.match(/^CONSOLE ERRORS .*/m) || [""])[0]; if (ce) console.log("   " + ce.slice(0, 300)); }
' "$J" | tee "$J/menu.txt"
fi

# ---------------------------------------------------------------- D. the stage's own checks
BLK "D. check-maps, stage-audit x5, caldera-art x5, probe-props2, probe-cover2, beta-content, stage-mods, world-build"
node build/check-maps.mjs > "$J/cm-all.txt" 2>&1; echo "== check-maps (all stages), exit $?: every stage line not 'ok' and its issues:"
grep -vE ' ok$' "$J/cm-all.txt" | grep -vE '^   (eras|ACCEPTED)' | cut -c1-200 | sed 's/^/   /'
node build/check-maps.mjs caldera caldera.zones caldera.tower caldera.bazookarp caldera.boss > "$J/cm-caldera.txt" 2>&1; echo "== check-maps caldera in its five modes, exit $?:"; cut -c1-200 "$J/cm-caldera.txt" | sed 's/^/   /'
pg audit-turf MAP=caldera MODE=turf PAGE=$TS/stage-audit.js & pg audit-zones MAP=caldera MODE=zones PAGE=$TS/stage-audit.js & pg audit-tower MAP=caldera MODE=tower PAGE=$TS/stage-audit.js & wait
pg audit-bazookarp MAP=caldera MODE=bazookarp PAGE=$TS/stage-audit.js & pg audit-boss MAP=caldera MODE=boss PAGE=$TS/stage-audit.js & wait
for m in turf zones tower bazookarp boss; do f="$J/t/audit-$m.log"; echo "== stage-audit caldera $m: $(res "$f") | $(grep -E '^(PASS|FAIL) lightmap applied' "$f" | cut -c1-220)"; grep -E '^FAIL' "$f" | grep -v 'lightmap applied' | cut -c1-300 | head -4; done
pg art-turf MAP=caldera MODE=turf PAGE=$TS/caldera-art.js & pg art-zones MAP=caldera MODE=zones PAGE=$TS/caldera-art.js & pg art-tower MAP=caldera MODE=tower PAGE=$TS/caldera-art.js & wait
pg art-bazookarp MAP=caldera MODE=bazookarp PAGE=$TS/caldera-art.js & pg art-boss MAP=caldera MODE=boss PAGE=$TS/caldera-art.js & wait
for m in turf zones tower bazookarp boss; do f="$J/t/art-$m.log"; echo "== caldera-art $m: $(res "$f")"; grep -E '^FAIL' "$f" | cut -c1-400 | head -8; done
pg props2 MAP=caldera MODE=turf PAGE=$RT/probe-props2.js & pg cover2 MAP=caldera MODE=turf PAGE=$RT/probe-cover2.js & pg beta-content MAP=caldera PAGE=$TS/beta-content.js & wait
pg stage-mods MAP=testbox PAGE=$TS/stage-mods.js & pg world-build MAP=halyard PAGE=$TS/world-build.js & pg world-build-caldera MAP=caldera PAGE=$TS/world-build.js & wait
for n in props2 cover2; do f="$J/t/$n.log"; echo "== probe-$n (turf): $(res "$f")"; grep -E '^(PASS|FAIL) ' "$f" | cut -c1-700 | sed 's/^/   /'; done
f="$J/t/beta-content.log"; echo "== beta-content (caldera): $(res "$f") | beta = $(grep -E '^(PASS|FAIL) config:' "$f" | grep -oE '"beta":\[[^]]*\]' | head -1)"; grep -E '^FAIL' "$f" | cut -c1-300 | head -4
for n in stage-mods world-build world-build-caldera; do f="$J/t/$n.log"; echo "== $n: $(res "$f")"; grep -E '^FAIL' "$f" | cut -c1-300 | head -4; done

# ---------------------------------------------------------------- A2. the specials repro
BLK "A2. specials repro: lava-bots 'shelfsp' (temp copy), 20 trials per special, Kraken first, blade kit"
lb=$(L); t1=$(date +%s)
env MAP=caldera MODE=turf PAGE=$TS/lava-bots-rule.js PAGE_ARGS='only=shelfsp;trials=20' WATCHDOG=7200000 $R tools/botlab/page.cjs > "$J/t/shelfsp.log" 2>&1
echo "== shelfsp (load before $lb, wall $(( $(date +%s) - t1 )) s)"; node "$J/lava-bots-sum.cjs" "$J/t/shelfsp.log"

# ---------------------------------------------------------------- A5. probe-bosscamp x10
BLK "A5. probe-bosscamp x10 (MAP=caldera MODE=boss), 3 at a time"
for k in $(seq 1 10); do pg bc-$k MAP=caldera MODE=boss PAGE=$RT/probe-bosscamp.js & [ $((k % 3)) = 0 ] && wait; done; wait
node -e '
const fs = require("fs"), d = process.argv[1]; let wi = null, ws = null, wl = null;
const js = (l) => { const i = l.indexOf("  {"); return i < 0 ? {} : JSON.parse(l.slice(i + 2)); };
for (let k = 1; k <= 10; k++) { const f = `${d}/bc-${k}.log`; if (!fs.existsSync(f)) { console.log(`bc-${k}: no log`); continue; }
  const L = fs.readFileSync(f, "utf8").split("\n"), res = (L.find((l) => /^RESULT|^WATCHDOG|HARNESS ERR/.test(l)) || "(no RESULT)");
  const idle = L.find((l) => l.includes("never stands idle 10 s")), camp = L.find((l) => /causeway.s south end/.test(l));
  const I = idle ? js(idle) : {}, C = camp ? js(camp) : {}; const fails = L.filter((l) => l.startsWith("FAIL")).map((l) => l.slice(5, 70));
  console.log(`bc-${k}: ${res} | longest idle ${I.maxIdle_s ?? "?"} s${I.idleAt ? " @" + JSON.stringify(I.idleAt.pos) + " t" + I.idleAt.t : ""} | south end ${C.southEnd_s ?? "?"} s | longest spell ${C.longestSpell_s ?? "?"} s @${JSON.stringify(C.at ?? null)}${fails.length ? " | FAIL: " + fails.join("; ") : ""}`);
  if (I.maxIdle_s != null && (!wi || I.maxIdle_s > wi[0])) wi = [I.maxIdle_s, k]; if (C.southEnd_s != null && (!ws || C.southEnd_s > ws[0])) ws = [C.southEnd_s, k]; if (C.longestSpell_s != null && (!wl || C.longestSpell_s > wl[0])) wl = [C.longestSpell_s, k, C.at]; }
console.log(`worst of 10: longest idle ${wi && wi[0]} s (bc-${wi && wi[1]}) | south end ${ws && ws[0]} s (bc-${ws && ws[1]}) | longest spell ${wl && wl[0]} s (bc-${wl && wl[1]} @${JSON.stringify(wl && wl[2])})`);
' "$J/t"
echo "probe-bosscamp RESULTs: $(grep -hE '^RESULT' "$J"/t/bc-*.log | sort | uniq -c | tr '\n' ' ')"

cd "$RP"; rm -rf "$M"
echo; echo "### done load $(sysctl -n vm.loadavg) | top CPU: $(TOP)| Codex/ChatGPT: $(CG) | $(date +%H:%M), $(( ($(date +%s) - T0) / 60 )) min"
