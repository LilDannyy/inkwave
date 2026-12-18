#!/bin/bash
# kind: tests
# timeout: 6
# [b5-bluestone] JOB-38 (the lead's, written by the Mac mini helper): Bluestone Junction's acceptance record at new-stages
# 4ad827e6 (merged, badge off), pinned (git archive into $JOB_OUT/m). Report only. The timing blocks run first, one Electron
# at a time, each with the 1-minute load printed before it (and the top CPU users, Codex / ChatGPT among them):
#   a. eras-jump 'frames' x10, one at a time: RESULT, the main jump's front frame (its own 60 ms line), every frame >= 100 ms
#      with its J+ time (eras-frames.cjs)
#   d. GPU method C (gpu-sustained.js 'Cdone': 30 renders + a fence), Halyard and Bluestone e1 / e2 / e3 alternated in one
#      sitting, day and dusk, 3 rounds: ms and the ratio to Halyard per round, medians (gate <= 1.2x)
#   e. perf6 with a fresh profile per page (FRESH=1), Bluestone (its start, the 1880s) and Halyard alternated, x3 by day and
#      x3 at dusk: medians of calls, triangles, cpuRender and the ratios
#   f. first-frames-cold.sh STAGES=bluestone,halyard x3: loadMs per stage per run, medians, the worst intro / play / gap
#   g. menu-start.cjs --disable-gpu-shader-disk-cache, DIAG=1 (it lists every seen frame over 100 ms after the lift with its
#      time), Bluestone and Halyard alternated x4 each (two starts a run: day menu -> dusk match, then -> day): LIFT, the
#      frames over 100 ms after the lift, gpuDrainMs per start
# then:
#   b. net-eras x3 and its lagged run x3 (netlag 150, jitter 50, only=turf): RESULT, differ, footprintMismatch
#   c. every other tools/botlab/tests/net-*.cjs once, with the CLIENTS / Q / URLQ / WIPSTAGES its header names
#      (net-karp-steps.cjs runs through net-karp.cjs part=face and part=lag, as its header says; net-karp-host part=bots
#      and part=cargo, its two header lines)
#   h. a match per mode on bluestone: Turf War 3:00 (ERAS lines), zones, tower-match, karp-match: stuck > 5 s, CONSOLE;
#      and a bazookarp load's console at every level (as JOB-37: the missing bake was a console.debug)
#   i. stage-audit bluestone turf / zones / tower / bazookarp / boss ('lightmap applied'), beta-content.js, stage-mods
#      on MAP=testbox
set -u
J="$JOB_OUT"; M="$J/m"; mkdir -p "$M" "$J/t" "$J/net" "$J/runs" "$J/g" "$J/ms"
git archive 4ad827e6 | tar -x -C "$M"; ln -s "$PWD/node_modules" "$M/node_modules"
cp tools/botlab/jobs/batch5/bluestone/eras-frames.cjs "$J/eras-frames.cjs"
R=tools/botlab/run.sh; TS=tools/botlab/tests
cd "$M" || exit 1
L() { sysctl -n vm.loadavg | awk '{print $2}'; }
TOP() { ps -Ao pcpu,comm -r | sed -n '2,5p' | awk '{c=$1; $1=""; n=split($0,a,"/"); printf "%s%% %s; ", c, a[n]}'; }
CG() { ps -Ao pcpu,comm | grep -iE 'codex|chatgpt' | grep -v grep | sort -rn | head -2 | awk '{c=$1; $1=""; n=split($0,a,"/"); printf "%s%% %s; ", c, a[n]}'; }
BLK() { echo; echo "======== $1   [1-min load before: $(L) | top CPU: $(TOP)| Codex/ChatGPT: $(CG)]"; }
res() { echo "$(grep -E '^RESULT|^WATCHDOG|HARNESS ERR' "$1" | tr '\n' ' ') $(grep -c '^FAIL' "$1") FAIL"; }
pg() { local n=$1; shift; env "$@" WATCHDOG=900000 $R tools/botlab/page.cjs > "$J/t/$n.log" 2>&1; }
echo "### JOB-38 Bluestone Junction's acceptance record on new-stages $(git -C "$OLDPWD" rev-parse --short 4ad827e6) (pinned) load $(sysctl -n vm.loadavg)"

# ---------------------------------------------------------------- a. eras-jump frames x10
BLK "a. eras-jump frames x10, one at a time"
for k in 1 2 3 4 5 6 7 8 9 10; do echo "   frames-$k load before $(L)"; pg frames-$k MAP=bluestone PAGE=$TS/eras-jump.js PAGE_ARGS='only=frames'; done
echo "== eras-jump frames x10 (front = the main jump's own front frame J+1.4-1.55, 60 ms line; main [ms, J+s, phase, programs, eraUpd, heapMB, render, slowGL] | bravo / sunset [ms, J+s, eraUpd, render, rest, prog, tex, geo])"
node "$J/eras-frames.cjs" "$J"/t/frames-{1,2,3,4,5,6,7,8,9,10}.log
grep -h '^FAIL' "$J"/t/frames-*.log | cut -c1-140 | sort | uniq -c

# ---------------------------------------------------------------- d. GPU, method C
BLK "d. GPU method C, Halyard and Bluestone e1/e2/e3 alternated, day and dusk, 3 rounds"
PS=tools/botlab/jobs/batch5/bluestone/gpu-sustained.js; GH=tools/botlab/jobs/batch5/bluestone/gshoot.cjs
one() { local map=$1 e=$2 T=$3 r=$4 f="$J/g/$1$2-$3-r$4.log"; local EA=""; [ "$e" != 0 ] && EA="ERA=$e"
  env BOTLAB_OUT="$J/bo" SLOTS=1 $EA MAP=$map TIME=$T MODE=turf SHOTS='[]' OUT="$J/g" PRE="$PS" WATCHDOG=600000 $R "$GH" > "$f" 2>&1
  echo "== sus $map e$e $T r$r: $(grep -E '^PRE ' "$f" | grep -oE '"Cissue":[0-9.]+,"Cdone":[0-9.]+') $(grep -E 'WATCHDOG|PRE ERROR' "$f" | head -1 | cut -c1-160) load $(L)"; }
for r in 1 2 3; do for T in day dusk; do one halyard 0 $T $r; for e in 1 2 3; do one bluestone $e $T $r; done; done; done > "$J/sus.txt"
cat "$J/sus.txt"
node -e '
const L = require("fs").readFileSync(process.argv[1], "utf8").split("\n"), R = {};
for (const l of L) { const m = /^== sus (\S+) e(\d) (\S+) r(\d+): .*"Cdone":([\d.]+)/.exec(l); if (!m) continue;
  const who = m[1] === "halyard" ? "halyard" : "bluestone e" + m[2]; ((R[m[3]] = R[m[3]] || {})[who] = R[m[3]][who] || {})[m[4]] = +m[5]; }
const med = (a) => { const s = a.filter((x) => Number.isFinite(x)).sort((x, y) => x - y), n = s.length; return !n ? NaN : n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
console.log("method C: GPU ms per frame (Cdone) per round, (x ratio to Halyard in the same round) | median ms, median ratio   [gate <= 1.2x]");
for (const T of ["day", "dusk"]) { const h = (R[T] || {}).halyard || {};
  for (const who of ["halyard", "bluestone e1", "bluestone e2", "bluestone e3"]) { const a = (R[T] || {})[who] || {};
    const cells = [1, 2, 3].map((r) => a[r] == null ? "  -  " : `${a[r].toFixed(2)}` + (who === "halyard" ? "" : ` (x${(a[r] / h[r]).toFixed(2)})`));
    const rat = [1, 2, 3].map((r) => a[r] / h[r]);
    console.log(`  ${T.padEnd(4)} ${who.padEnd(13)} r1 ${cells[0].padEnd(14)} r2 ${cells[1].padEnd(14)} r3 ${cells[2].padEnd(14)} | median ${med([1, 2, 3].map((r) => a[r])).toFixed(2)}` + (who === "halyard" ? "" : ` x${med(rat).toFixed(2)}`)); } }
' "$J/sus.txt" | tee "$J/gate-c.txt"

# ---------------------------------------------------------------- e. perf6, fresh profile per page
BLK "e. perf6 (FRESH=1), Bluestone and Halyard alternated, x3 day and x3 dusk"
P=tools/botlab/jobs/batch5/stages/aquarium/tools/perf6.js
for T in day dusk; do for r in 1 2 3; do for map in bluestone halyard; do
  env FRESH=1 BOTLAB_OUT="$J/bo" SLOTS=1 MAP=$map TIME=$T MODE=turf SHOTS='[]' OUT="$J/runs" PRE="$P" $R tools/botlab/shoot.cjs > "$J/runs/$map-$T-$r.log" 2>&1
  echo "   perf6 $map $T r$r: $(grep -cE '^PRE \{' "$J/runs/$map-$T-$r.log") PRE line $(grep -E 'WATCHDOG|PRE ERROR' "$J/runs/$map-$T-$r.log" | head -1 | cut -c1-120) load $(L)"
done; done; done
node -e '
const fs = require("fs"), d = process.argv[1] + "/runs", R = {};
for (const f of fs.readdirSync(d).filter((f) => f.endsWith(".log"))) { const [map, T] = f.slice(0, -4).split("-"); const m = /^PRE (\{.*\})\s*$/m.exec(fs.readFileSync(d + "/" + f, "utf8")); if (!m) continue; (R[T + "|" + map] = R[T + "|" + map] || []).push(JSON.parse(m[1]).avg); }
const med = (a) => { const s = [...a].sort((x, y) => x - y), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
console.log("perf6 medians of 3 runs (fresh profile each); Bluestone / Halyard (runs found: " + Object.entries(R).map(([k, v]) => k + " " + v.length).join(", ") + ")");
for (const T of ["day", "dusk"]) { const a = R[T + "|bluestone"] || [], h = R[T + "|halyard"] || [];
  const r = (k, lab) => `${lab} ${med(a.map((x) => x[k])).toFixed(k === "ms" ? 2 : 0)} / ${med(h.map((x) => x[k])).toFixed(k === "ms" ? 2 : 0)} x${(med(a.map((x) => x[k])) / med(h.map((x) => x[k]))).toFixed(2)}`;
  console.log(`  ${T.padEnd(4)}: ${r("calls", "calls")} | ${r("tris", "tris")} | ${r("ms", "cpuRender ms")}`); }
' "$J" | tee "$J/perf.txt"

# ---------------------------------------------------------------- f. first frames, cold, x3
BLK "f. first-frames-cold.sh STAGES=bluestone,halyard x3"
for k in 1 2 3; do echo "   ffcold-$k load before $(L)"; STAGES=bluestone,halyard BOTLAB_OUT="$J/bo-ff" SLOTS=1 bash tools/botlab/first-frames-cold.sh > "$J/ffcold-$k.txt" 2>&1
  echo "== ffcold-$k: $(grep -E '^RESULT' "$J/ffcold-$k.txt" | tail -1)"; grep -E '^== |^FAIL' "$J/ffcold-$k.txt" | cut -c1-330; done
node -e '
const fs = require("fs"), R = {};
for (const f of process.argv.slice(1)) for (const l of fs.readFileSync(f, "utf8").split("\n")) {
  const m = /^== (\w+) .*: load (\d+) ms .*worst intro ([\d.]+) ms @(\d+) \| worst play ([\d.]+) ms @(\d+) .*worst gap between frames ([\d.]+) ms @(\d+) \(over 100: (\d+)\)/.exec(l); if (!m) continue;
  (R[m[1]] = R[m[1]] || []).push({ load: +m[2], intro: [+m[3], +m[4]], play: [+m[5], +m[6]], gap: [+m[7], +m[8]], gaps: +m[9] }); }
const med = (a) => { const s = [...a].sort((x, y) => x - y), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
const worst = (a, k) => a.map((x) => x[k]).sort((p, q) => q[0] - p[0])[0];
for (const [s, a] of Object.entries(R)) console.log(`cold load ${s}: loadMs ${a.map((x) => x.load).join(" / ")} median ${med(a.map((x) => x.load))} | worst intro ${worst(a, "intro")[0]} ms @${worst(a, "intro")[1]} | worst play ${worst(a, "play")[0]} ms @${worst(a, "play")[1]} | worst gap ${worst(a, "gap")[0]} ms @${worst(a, "gap")[1]} (gaps over 100 ms per run: ${a.map((x) => x.gaps).join(" / ")})`);
' "$J"/ffcold-{1,2,3}.txt | tee "$J/ffcold.txt"

# ---------------------------------------------------------------- g. menu start, cold shader cache
BLK "g. menu-start.cjs (--disable-gpu-shader-disk-cache, DIAG=1), Bluestone and Halyard alternated x4"
for k in 1 2 3 4; do for map in bluestone halyard; do
  echo "   menu-$map-$k load before $(L)"
  env BOTLAB_OUT="$J/bo-ms" SLOTS=1 MAP=$map DIAG=1 $R --disable-gpu-shader-disk-cache tools/botlab/jobs/batch5/bluestone/menu-start.cjs > "$J/ms/$map-$k.log" 2>&1
done; done
node -e '
const fs = require("fs"), d = process.argv[1] + "/ms";
for (const k of [1, 2, 3, 4]) for (const map of ["bluestone", "halyard"]) { const f = `${d}/${map}-${k}.log`; if (!fs.existsSync(f)) continue; const t = fs.readFileSync(f, "utf8");
  const lift = (t.match(/^LIFT .*/m) || ["no LIFT line" + (/^WATCHDOG/m.test(t) ? " (WATCHDOG)" : "")])[0];
  console.log(`== menu ${map} ${k}: ${lift.replace(/ the fade lifts on \w+ after a time-of-day change:/, ":")} | ${(t.match(/^RESULT .*/m) || [""])[0].slice(0, 110)}`);
  for (const l of t.split("\n").filter((x) => x.startsWith("MENU-START "))) { let o; try { o = JSON.parse(l.slice(l.indexOf("{"))); } catch (e) { continue; }
    const over = (o.slowAfter || []).map((x) => `${x.ms} ms @${x.at} s`), lw = (o.liftWorst || []).filter((x) => x[0] > 100).map((x) => `${x[0]} ms @${x[3]} s`);
    console.log(`   -> ${o.to}: gpuDrainMs ${o.gpuDrainMs} | lift worst ${JSON.stringify((o.liftWorst || [])[0] || null)} (over 100: ${o.liftOver100}${lw.length ? ": " + lw.join(", ") : ""}) | after the lift over 100 ms: ${over.length ? over.join(", ") : "none"} | seen over 100: ${o.seenOver100}`); }
  const ce = (t.match(/^CONSOLE ERRORS .*/m) || [""])[0]; if (ce) console.log("   " + ce.slice(0, 300)); }
' "$J" | tee "$J/menu.txt"

# ---------------------------------------------------------------- b. net-eras x3 + lagged x3
BLK "b. net-eras x3 and the lagged run x3"
NE() { local n=$1; shift; env CLIENTS=2 WIPSTAGES=1 NET=$TS/net-eras.cjs WATCHDOG=1200000 "$@" $R tools/botlab/netpage.cjs > "$J/net/$n.log" 2>&1; }
for k in 1 2 3; do NE eras-$k URLQ=wipstages; done
for k in 1 2 3; do NE eras-lag-$k URLQ='wipstages&netlag=150&netjitter=50' NET_ARGS='only=turf'; done
for n in eras-1 eras-2 eras-3 eras-lag-1 eras-lag-2 eras-lag-3; do f="$J/net/$n.log"
  bl=$(grep -E 'splats on the Iron Bridge' "$f" | head -1)
  echo "== net-$n: $(res "$f") | Iron Bridge $(echo "$bl" | cut -c1-4) $(echo "$bl" | grep -oE '"cells":[0-9]+,"inked":[0-9]+,"differ":[0-9]+') $(echo "$bl" | grep -oE '"footprintMismatch":[0-9]+' | tail -1)"
  grep -E '^FAIL' "$f" | cut -c1-400 | head -4; done

# ---------------------------------------------------------------- c. every other online test, once each
BLK "c. every other online test (tools/botlab/tests/net-*.cjs), once each"
NT() { local n=$1; shift; env WATCHDOG=1200000 "$@" $R tools/botlab/netpage.cjs > "$J/net/$n.log" 2>&1; echo "== net-$n: $(res "$J/net/$n.log")  (load $(L))"; grep -E '^FAIL' "$J/net/$n.log" | cut -c1-300 | head -5; }
A2="autopilot"; W2='autopilot&wipmodes'
NT blower-team CLIENTS=2 Q0=$A2 Q1=$A2 NET=$TS/net-blower-team.cjs
NT clock CLIENTS=2 URLQ='netlag=150&netjitter=50' NET=$TS/net-clock.cjs
NT deploy CLIENTS=2 Q0=$A2 Q1=$A2 NET=$TS/net-deploy.cjs
NT drainbow CLIENTS=2 NET=$TS/net-drainbow.cjs
NT holds CLIENTS=2 Q0=$A2 Q1=$A2 NET=$TS/net-holds.cjs
NT jump-ui CLIENTS=2 NET=$TS/net-jump-ui.cjs
NT karp CLIENTS=2 Q0=$W2 Q1=$W2 NET=$TS/net-karp.cjs
NT karp-steps-face CLIENTS=2 Q0=$W2 Q1=$W2 NET_ARGS='part=face' NET=$TS/net-karp.cjs
NT karp-steps-lag CLIENTS=2 Q0=$W2 Q1=$W2 URLQ='netlag=150&netjitter=60' NET_ARGS='part=lag' NET=$TS/net-karp.cjs
NT karp-crush CLIENTS=2 Q0=$W2 Q1=$W2 NET=$TS/net-karp-crush.cjs
NT karp-host-bots CLIENTS=3 Q0=$W2 Q1=$W2 Q2=$W2 NET_ARGS='part=bots' NET=$TS/net-karp-host.cjs
NT karp-host-cargo CLIENTS=2 Q0=$W2 Q1=$W2 NET_ARGS='part=cargo' NET=$TS/net-karp-host.cjs
NT karp-full CLIENTS=3 Q0=$W2 Q1=$W2 Q2=$W2 WATCHDOG=2400000 NET=$TS/net-karp-full.cjs
NT late-special CLIENTS=2 NET=$TS/net-late-special.cjs
NT lava WIPSTAGES=1 CLIENTS=2 NET=$TS/net-lava.cjs
NT lobbykit CLIENTS=2 Q0=$A2 Q1=$A2 NET=$TS/net-lobbykit.cjs
NT mock CLIENTS=1 Q0='netmock=1&mockauto=0' NET=$TS/net-mock.cjs
NT picker CLIENTS=2 Q0=$A2 Q1=$A2 NET=$TS/net-picker.cjs
NT pipes WIPSTAGES=1 CLIENTS=2 Q0=$A2 Q1='autopilot&netlag=80&netjitter=40' NET=$TS/net-pipes.cjs
NT pipes-leave WIPSTAGES=1 CLIENTS=3 Q0=$A2 Q1=$A2 Q2=$A2 NET=$TS/net-pipes-leave.cjs
NT practice CLIENTS=2 Q0=$A2 Q1=$A2 NET=$TS/net-practice.cjs
NT server CLIENTS=1 APP_CSP=1 NET=$TS/net-server.cjs
NT splatfeed CLIENTS=2 Q0=$A2 Q1=$A2 NET=$TS/net-splatfeed.cjs
NT sprules CLIENTS=2 Q0=$A2 Q1=$A2 NET=$TS/net-sprules.cjs
NT stageclock CLIENTS=2 NET=$TS/net-stageclock.cjs
NT stagemods CLIENTS=2 NET=$TS/net-stagemods.cjs
NT sub-bobber CLIENTS=2 Q0=$A2 Q1=$A2 NET=$TS/net-sub-bobber.cjs
NT sub-dash CLIENTS=2 Q0=$A2 Q1=$A2 WATCHDOG=900000 NET=$TS/net-sub-dash.cjs
NT sub-glide CLIENTS=2 Q0=$A2 Q1=$A2 NET=$TS/net-sub-glide.cjs
NT sub-sentry CLIENTS=2 Q0=$A2 Q1=$A2 NET=$TS/net-sub-sentry.cjs
NT subscaf CLIENTS=2 Q0=$A2 Q1=$A2 NET=$TS/net-subscaf.cjs
NT surf CLIENTS=2 Q0=$A2 Q1=$A2 NET=$TS/net-surf.cjs
NT tower CLIENTS=3 Q0=$A2 Q1=$A2 Q2=$A2 NET=$TS/net-tower.cjs
NT turf CLIENTS=2 Q0=$A2 Q1=$A2 NET=$TS/net-turf.cjs
NT zipcheer CLIENTS=2 NET=$TS/net-zipcheer.cjs
NT zones CLIENTS=3 Q0=$A2 Q1=$A2 Q2=$A2 NET=$TS/net-zones.cjs
echo "== online tests in tools/botlab/tests: $(ls $TS/net-*.cjs | wc -l | tr -d ' ') files; runs here: $(ls "$J"/net/*.log | wc -l | tr -d ' ') logs (6 net-eras); runs with a FAIL line: $(grep -l '^FAIL' "$J"/net/*.log | wc -l | tr -d ' ')"

# ---------------------------------------------------------------- h. a match per mode on bluestone
BLK "h. a match per mode on bluestone"
MAP=bluestone MODE=turf SECS=180 $R tools/botlab/match.cjs > "$J/t/b-turf.log" 2>&1 &
MAP=bluestone MODE=zones $R tools/botlab/match.cjs > "$J/t/b-zones.log" 2>&1 &
MAP=bluestone $R tools/botlab/tower-match.cjs > "$J/t/b-tower.log" 2>&1 &
wait
MAP=bluestone $R tools/botlab/karp-match.cjs > "$J/t/b-karp.log" 2>&1 &
cp tools/botlab/karp-match.cjs "$J/karp-console.cjs"
perl -pi -e 's/\/error\|warn\/i\.test\(String\(e\.level\)\)/true/; s/uniq\.slice\(0, 20\)/uniq.slice(0, 60)/' "$J/karp-console.cjs"
cp "$J/karp-console.cjs" tools/botlab/karp-console.cjs
MAP=bluestone DUR=30 OTMAX=5 $R tools/botlab/karp-console.cjs > "$J/t/b-karp-console.log" 2>&1 &
wait
for n in b-turf b-zones b-tower b-karp; do f="$J/t/$n.log"
  echo "== $n: $(grep -E '^RESULT|^WATCHDOG|HARNESS|MAP MISMATCH' "$f" | grep -v RESULT_JSON | tr '\n' ' ' | cut -c1-240)"
  grep -E '^   (ERAS|stuck |STUCK|carrier-stuck|side-stuck)' "$f" | cut -c1-420; grep -E '^CONSOLE' "$f" | cut -c1-300; done
echo "== bazookarp load on bluestone, console lines at every level (30 s match): $(grep -E '^CONSOLE' "$J/t/b-karp-console.log")"; grep -A60 '^CONSOLE' "$J/t/b-karp-console.log" | tail -n +2 | cut -c1-300

# ---------------------------------------------------------------- i. stage audits, beta-content, stage-mods
BLK "i. stage-audit per mode, beta-content, stage-mods"
pg audit-turf MAP=bluestone MODE=turf PAGE=$TS/stage-audit.js & pg audit-zones MAP=bluestone MODE=zones PAGE=$TS/stage-audit.js & pg audit-tower MAP=bluestone MODE=tower PAGE=$TS/stage-audit.js & wait
pg audit-bazookarp MAP=bluestone MODE=bazookarp PAGE=$TS/stage-audit.js & pg audit-boss MAP=bluestone MODE=boss PAGE=$TS/stage-audit.js & wait
pg beta-content MAP=bluestone PAGE=$TS/beta-content.js & pg stage-mods MAP=testbox PAGE=$TS/stage-mods.js & wait
for m in turf zones tower bazookarp boss; do f="$J/t/audit-$m.log"; echo "== stage-audit bluestone $m: $(res "$f") | $(grep -E '^(PASS|FAIL) lightmap applied' "$f" | cut -c1-220)"; grep -E '^FAIL' "$f" | grep -v 'lightmap applied' | cut -c1-220 | head -3; done
f="$J/t/beta-content.log"; echo "== beta-content: $(res "$f") | beta = $(grep -E '^(PASS|FAIL) config:' "$f" | grep -oE '"beta":\[[^]]*\]' | head -1)"; grep -E '^FAIL' "$f" | cut -c1-300 | head -4
f="$J/t/stage-mods.log"; echo "== stage-mods (testbox): $(res "$f")"; grep -E '^FAIL' "$f" | cut -c1-300 | head -4

cd "$OLDPWD"; rm -r "$M"
echo; echo "### done load $(sysctl -n vm.loadavg) | top CPU: $(TOP)| Codex/ChatGPT: $(CG)"
