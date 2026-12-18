#!/bin/bash
# kind: tests
# timeout: 4
# [b5-bluestone] JOB-39 part 1 = JOB-39a (the lead's, written by the Mac mini helper). Report only: nothing is fixed.
#   A. net-karp-steps part=lag, step 'lag 1' ("B's shots move the host's meter (kh)"): 8/9 in all 5 runs here at new-stages
#      4ad827e6 (JOB-38 and its reruns), with lag and without.
#      1+2. at 4ad827e6, a TEMP COPY of the test instrumented by karp-lag-diag.cjs (the repo's file is untouched), x2 with
#           the header's URLQ (netlag 150, jitter 60): both screens' karp state and B's weaponId before B fires; every 100 ms
#           of the 2 s of fire, each screen's phase / shell / meter / hp / own ink; every karp:burst / karp:hit / karp:phase
#           with its time and team
#      3.   the last good commit and the first bad. This Mac has no part=lag run before JOB-38, so the good end is the
#           karp-face round-3 head 4e3d92e4 (part=lag 9/9 in karp-face/LEAD-REPORT.md, on the lead's Mac; the steps test is
#           byte-identical there and at 4ad827e6), checked here first; if it fails too, 636fe301 (the test's last change).
#           Then a bisect (git rev-list --bisect-all) to 4ad827e6 with each commit's own, unmodified test: one run per
#           commit, a second when the run is not clean (no RESULT, WATCHDOG / harness error, no 'lag 1' line, or any other
#           FAIL). The verdict is step 'lag 1' only.
#   B. Highmark pre-record on b5-caldera-art pinned at 6491f98f (later commits ignored):
#      1. net-lava.cjs x6 (WIPSTAGES=1 CLIENTS=2, its header): RESULT; lava differ / n, other differ / n, diffWhere
#      2. probe-bosscamp x30 (MAP=caldera MODE=boss, WATCHDOG 900000), 3 at a time: RESULT, longest idle, longest spell
#         round the causeway's south end; the worst of 30
#      3. lava-bots.js x5 (MAP=caldera MODE=turf, only=ledges,stones,edges,shelf,swim, 20 trials): RESULT and every escape
#         death (trial, who, kit, brain mode, where)
#   The 1-minute load before each block (and the top CPU users, Codex / ChatGPT among them).
set -u
J="$JOB_OUT"; RP="$PWD"; mkdir -p "$J/t" "$J/net" "$J/bis"
R=tools/botlab/run.sh; TS=tools/botlab/tests; W2='autopilot&wipmodes'
cp "$RP/tools/botlab/jobs/batch5/bluestone/karp-lag-diag.cjs" "$J/karp-lag-diag.cjs"
git cat-file -e '6491f98f^{commit}' 2>/dev/null || git fetch -q origin b5-caldera-art
L() { sysctl -n vm.loadavg | awk '{print $2}'; }
TOP() { ps -Ao pcpu,comm -r | sed -n '2,5p' | awk '{c=$1; $1=""; n=split($0,a,"/"); printf "%s%% %s; ", c, a[n]}'; }
CG() { ps -Ao pcpu,comm | grep -iE 'codex|chatgpt' | grep -v grep | sort -rn | head -2 | awk '{c=$1; $1=""; n=split($0,a,"/"); printf "%s%% %s; ", c, a[n]}'; }
BLK() { echo; echo "======== $1   [1-min load before: $(L) | top CPU: $(TOP)| Codex/ChatGPT: $(CG)]"; }
res() { echo "$(grep -E '^RESULT|^WATCHDOG|HARNESS ERR' "$1" | tr '\n' ' ') $(grep -c '^FAIL' "$1") FAIL"; }
X() { rm -rf "$2"; mkdir -p "$2"; git -C "$RP" archive "$1" | tar -x -C "$2"; ln -s "$RP/node_modules" "$2/node_modules"; }   # a pinned tree
pg() { local n=$1; shift; env "$@" WATCHDOG=900000 $R tools/botlab/page.cjs > "$J/t/$n.log" 2>&1; }
LAG1() { grep -E "^(PASS|FAIL) lag 1\." "$1" | head -1 | sed -E 's/^(PASS|FAIL) lag 1\..*  (\{.*)$/\1 \2/' | cut -c1-120; }
echo "### JOB-39a (part 1) load $(sysctl -n vm.loadavg) | new-stages 4ad827e6, karp-face head 4e3d92e4, b5-caldera-art 6491f98f (pinned)"

# ---------------------------------------------------------------- A1-2. instrumented temp copy at 4ad827e6
BLK "A1-2. net-karp-steps part=lag at 4ad827e6, an instrumented temp copy, x2 (netlag 150, jitter 60)"
M="$J/m-diag"; X 4ad827e6 "$M"; node "$J/karp-lag-diag.cjs" "$M/$TS/net-karp-steps.cjs"
cd "$M" || exit 1
for k in 1 2; do lb=$(L)
  env WATCHDOG=900000 CLIENTS=2 Q0=$W2 Q1=$W2 URLQ='netlag=150&netjitter=60' NET_ARGS='part=lag' NET=$TS/net-karp.cjs $R tools/botlab/netpage.cjs > "$J/net/diag-$k.log" 2>&1
  echo "== diag-$k (load before $lb): $(res "$J/net/diag-$k.log") | lag 1: $(LAG1 "$J/net/diag-$k.log")"; grep -E '^DIAG' "$J/net/diag-$k.log"; grep -E '^FAIL' "$J/net/diag-$k.log" | grep -v '^FAIL lag 1\.' | cut -c1-200
done
cd "$RP"; rm -rf "$M"

# ---------------------------------------------------------------- A3. good end, then bisect (unmodified test)
BLK "A3. part=lag step 'lag 1': the good end, then a bisect to 4ad827e6 (each commit's own test, unmodified)"
KL() { local d="$J/m-bis"; X "$1" "$d"
  (cd "$d" && env WATCHDOG=900000 CLIENTS=2 Q0=$W2 Q1=$W2 URLQ='netlag=150&netjitter=60' NET_ARGS='part=lag' NET=$TS/net-karp.cjs $R tools/botlab/netpage.cjs > "$J/bis/$2.log" 2>&1)
  rm -rf "$d"; }
CLEAN() { grep -qE '^RESULT' "$1" && ! grep -qE '^WATCHDOG|HARNESS ERR' "$1" && grep -qE "^(PASS|FAIL) lag 1\." "$1" && [ "$(grep -E '^FAIL' "$1" | grep -cvE '^FAIL lag 1\.')" = 0 ]; }
JUDGE() {   # $1 commit → stdout: good | bad | skip; its lines go to stderr (the job log)
  local s n f p=0 q=0 k; s=$(git rev-parse "$1"); n=$(git rev-parse --short=8 "$s")
  for k in 1 2; do f="$J/bis/$n-$k.log"; local lb; lb=$(L); KL "$s" "$n-$k"
    echo "   $n run $k (load before $lb): $(res "$f") | lag 1: $(LAG1 "$f")$(CLEAN "$f" || echo ' | not clean')" >&2
    grep -E '^FAIL' "$f" | grep -vE '^FAIL lag 1\.' | cut -c1-160 | sed 's/^/      /' >&2
    grep -qE '^PASS lag 1\.' "$f" && p=$((p + 1)); grep -qE '^FAIL lag 1\.' "$f" && q=$((q + 1))
    CLEAN "$f" && break
  done
  if [ $p -gt 0 ] && [ $q = 0 ]; then echo good; elif [ $q -gt 0 ] && [ $p = 0 ]; then echo bad; else echo skip; fi; }
BAD=$(git rev-parse 4ad827e6); GOODS=(); SKIPS=" "
echo "   bad end 4ad827e6: 'lag 1' FAILed 5 of 5 here (JOB-38 x1, reruns x3, no-lag x1)"
for g in 4e3d92e4 636fe301; do v=$(JUDGE $g); echo "   good-end candidate $g: $v"; if [ "$v" = good ]; then GOODS=("$(git rev-parse $g)"); break; fi; done
if [ ${#GOODS[@]} = 0 ]; then echo "   no good end: 'lag 1' fails at the karp-face head and at the test's last change too; no bisect"; else
  echo "   commits to search: $(git rev-list --count $BAD --not "${GOODS[@]}")"; steps=0
  while [ $steps -lt 18 ]; do
    mid=""; for c in $(git rev-list --bisect-all $BAD --not "${GOODS[@]}" | awk '{print $1}'); do
      [ "$c" = "$BAD" ] && continue; case "$SKIPS" in *" $c "*) continue;; esac; mid=$c; break; done
    [ -z "$mid" ] && break
    steps=$((steps + 1)); left=$(git rev-list --count $BAD --not "${GOODS[@]}")
    echo "   step $steps: $(git log -1 --format='%h %cs %s' $mid | cut -c1-150)  ($left left)"
    v=$(JUDGE $mid); echo "      -> $v"
    case $v in good) GOODS+=("$mid");; bad) BAD=$mid;; *) SKIPS="$SKIPS$mid ";; esac
  done
  echo; echo "== first bad commit: $(git log -1 --format='%H' $BAD)  (steps $steps; skipped:${SKIPS})"
  git log -1 --format='   %cs %an | parents %p%n   %s%n%n%b' $BAD | head -40 | cut -c1-240
  echo "   files (against its first parent):"; git diff --stat=200 "$BAD^1" $BAD | tail -40 | sed 's/^/   /'
  LG=$(git rev-list --max-count=1 "$BAD^1"); echo "== its first parent $(git log -1 --format='%h %cs %s' $LG | cut -c1-150)"
  case " ${GOODS[*]} " in *" $LG "*) echo "   (judged good in this bisect)";; *) echo "   (not run itself; the good commits run: $(for g in "${GOODS[@]}"; do git rev-parse --short=8 $g; done | tr '\n' ' '))";; esac
fi

# ---------------------------------------------------------------- B. Highmark at 6491f98f
M="$J/m-hm"; X 6491f98f "$M"; cd "$M" || exit 1
BLK "B1. net-lava x6 at 6491f98f (WIPSTAGES=1 CLIENTS=2)"
for k in 1 2 3 4 5 6; do lb=$(L)
  env WATCHDOG=1200000 WIPSTAGES=1 CLIENTS=2 NET=$TS/net-lava.cjs $R tools/botlab/netpage.cjs > "$J/net/lava-$k.log" 2>&1
  echo "== net-lava-$k (load before $lb): $(res "$J/net/lava-$k.log")"
  grep -E 'lava cells agree' "$J/net/lava-$k.log" | head -1 | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const l=s.trim();if(!l){console.log("   (no lava cells line)");return}const j=JSON.parse(l.slice(l.indexOf("{\"lava\"")));const w=j.diffWhere||{};console.log(`   ${l.slice(0,4)} lava ${j.lava.differ} / ${j.lava.n} (ratio ${j.lava.ratio}, inked ${j.lava.inked}) | other ${j.other.differ} / ${j.other.n} (ratio ${j.other.ratio}) | diffWhere n ${w.n} minY ${w.minY} maxY ${w.maxY} atWaterlines ${w.atWaterlines}`)})'
  grep -E '^FAIL' "$J/net/lava-$k.log" | grep -v 'lava cells agree' | cut -c1-220
done

BLK "B2. probe-bosscamp x30 at 6491f98f (MAP=caldera MODE=boss), 3 at a time"
for k in $(seq 1 30); do pg bc-$k MAP=caldera MODE=boss PAGE=tools/botlab/jobs/batch5/stages/caldera/review-tools/probe-bosscamp.js & [ $((k % 3)) = 0 ] && wait; done; wait
node -e '
const fs = require("fs"), d = process.argv[1]; let wi = null, ws = null, wl = null;
const js = (l) => { const i = l.indexOf("  {"); return i < 0 ? {} : JSON.parse(l.slice(i + 2)); };
for (let k = 1; k <= 30; k++) { const f = `${d}/bc-${k}.log`; if (!fs.existsSync(f)) { console.log(`bc-${k}: no log`); continue; }
  const L = fs.readFileSync(f, "utf8").split("\n"), res = (L.find((l) => /^RESULT|^WATCHDOG|HARNESS ERR/.test(l)) || "(no RESULT)");
  const idle = L.find((l) => l.includes("never stands idle 10 s")), camp = L.find((l) => /causeway.s south end/.test(l));
  const I = idle ? js(idle) : {}, C = camp ? js(camp) : {}; const fails = L.filter((l) => l.startsWith("FAIL")).map((l) => l.slice(5, 70));
  console.log(`bc-${k}: ${res} | longest idle ${I.maxIdle_s ?? "?"} s${I.idleAt ? " @" + JSON.stringify(I.idleAt.pos) + " t" + I.idleAt.t : ""} | south end ${C.southEnd_s ?? "?"} s | longest spell ${C.longestSpell_s ?? "?"} s @${JSON.stringify(C.at ?? null)}${fails.length ? " | FAIL: " + fails.join("; ") : ""}`);
  if (I.maxIdle_s != null && (!wi || I.maxIdle_s > wi[0])) wi = [I.maxIdle_s, k]; if (C.southEnd_s != null && (!ws || C.southEnd_s > ws[0])) ws = [C.southEnd_s, k]; if (C.longestSpell_s != null && (!wl || C.longestSpell_s > wl[0])) wl = [C.longestSpell_s, k, C.at]; }
console.log(`worst of 30: longest idle ${wi && wi[0]} s (bc-${wi && wi[1]}) | south end ${ws && ws[0]} s (bc-${ws && ws[1]}) | longest spell ${wl && wl[0]} s (bc-${wl && wl[1]} @${JSON.stringify(wl && wl[2])})`);
' "$J/t"
echo "probe-bosscamp RESULTs: $(grep -hE '^RESULT' "$J"/t/bc-*.log | sort | uniq -c | tr '\n' ' ')"

BLK "B3. lava-bots.js x5 at 6491f98f (MAP=caldera MODE=turf, only=ledges,stones,edges,shelf,swim)"
for k in 1 2 3 4 5; do pg lavabots-$k MAP=caldera MODE=turf PAGE=$TS/lava-bots.js PAGE_ARGS='only=ledges,stones,edges,shelf,swim' & [ $k = 3 ] && wait; done; wait
for k in 1 2 3 4 5; do f="$J/t/lavabots-$k.log"; echo "== lava-bots-$k: $(res "$f")"
  grep -E '^(PASS|FAIL) ' "$f" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{for(const l of s.trim().split("\n")){if(!l)continue;const i=l.indexOf("  {"),nm=(i<0?l:l.slice(0,i)),j=i<0?{}:JSON.parse(l.slice(i+2));
    if(/no crew bot dies in the lava during an escape/.test(nm))console.log(`   ${nm.slice(0,4)} ${nm.slice(5,60)} | lava deaths ${j.lavaDeaths} (escape ${j.escapeDeaths}, fight ${j.fightDeaths}) of ${j.botTrials} bot-trials`);
    else if(/^.... the gate:/.test(nm)){console.log(`   ${nm.slice(0,4)} gate: escape ${j.esc} fight ${j.fight} of ${j.botTrials} bot-trials`);for(const e of (j.list||[]))console.log(`      death: ${JSON.stringify(e)}  [scenario, trial, who, kit, brain mode, escape|fight, t, where]`)}
    else if(/^timing/.test(nm.slice(5)))console.log(`   timing total ${j.total} s ${JSON.stringify(j.times)}`);
    else if(nm.startsWith("FAIL"))console.log(`   ${nm.slice(0,200)}`);}})'
done

cd "$RP"; rm -rf "$M"
echo; echo "### done load $(sysctl -n vm.loadavg) | top CPU: $(TOP)| Codex/ChatGPT: $(CG)"
