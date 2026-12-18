#!/bin/bash
# kind: tests
# timeout: 4
# [b5-bluestone] JOB-41 = the lead's JOB-39 part 2 (summary JOB-39c), first half: A1, A3, A4 ("they decide the round"),
# Highmark at b5-caldera-art ce090442 (code head af8033b1), pinned with git archive. Report only: nothing is fixed. JOB-42
# (B, C, D, A2, A5) runs after it.
#   A1. lava-bots.js only=ledges,stones,edges,shelf,swim (20 trials): x5 at 30 Hz, x2 at hz=60, x1 at hz=15, one at a time.
#       A TEMP COPY patched by lava-bots-rule.cjs (pass / fail and RESULT unchanged): every lava death also carries the
#       lead's ruling 1 — the rise window at the death, the covered floor it stood on, _lavaEsc, its special — and
#       lava-bots-sum.cjs prints each with its trail's last second
#   A3. lava.js x6; lava-audit.js x1 (every rule; rule 47 at its six levels); lava-karp.js x1; lava-match.js x1 (turf 180 s)
#   A4. net-lava.cjs x6 (WIPSTAGES=1 CLIENTS=2): lava / other differ, diffWhere, inked
#   The 1-minute load before each block and run (and the top CPU users).
set -u
J="$JOB_OUT"; RP="$PWD"; mkdir -p "$J/t" "$J/net"
R=tools/botlab/run.sh; TS=tools/botlab/tests
for f in lava-bots-rule.cjs lava-bots-sum.cjs; do cp "$RP/tools/botlab/jobs/batch5/bluestone/$f" "$J/$f"; done
git cat-file -e 'ce090442^{commit}' 2>/dev/null || git fetch -q origin b5-caldera-art
L() { sysctl -n vm.loadavg | awk '{print $2}'; }
TOP() { ps -Ao pcpu,comm -r | sed -n '2,5p' | awk '{c=$1; $1=""; n=split($0,a,"/"); printf "%s%% %s; ", c, a[n]}'; }
CG() { ps -Ao pcpu,comm | grep -iE 'codex|chatgpt' | grep -v grep | sort -rn | head -2 | awk '{c=$1; $1=""; n=split($0,a,"/"); printf "%s%% %s; ", c, a[n]}'; }
BLK() { echo; echo "======== $1   [1-min load before: $(L) | top CPU: $(TOP)| Codex/ChatGPT: $(CG)] $(date +%H:%M)"; }
res() { echo "$(grep -E '^RESULT|^WATCHDOG|HARNESS ERR' "$1" | tr '\n' ' ') $(grep -c '^FAIL' "$1") FAIL"; }
X() { rm -rf "$2"; mkdir -p "$2"; git -C "$RP" archive "$1" | tar -x -C "$2"; ln -s "$RP/node_modules" "$2/node_modules"; }   # a pinned tree
pgw() { local n=$1 w=$2; shift 2; local lb=$(L) t0=$(date +%s); env "$@" WATCHDOG=$w $R tools/botlab/page.cjs > "$J/t/$n.log" 2>&1
  echo "== $n (load before $lb, wall $(( $(date +%s) - t0 )) s): $(res "$J/t/$n.log")"; }
echo "### JOB-39c part 1 (JOB-41) load $(sysctl -n vm.loadavg) | b5-caldera-art ce090442 (pinned; code head af8033b1) | $(date '+%F %H:%M')"
M="$J/m-hm"; X ce090442 "$M"; cd "$M" || exit 1
cp $TS/lava-bots.js $TS/lava-bots-rule.js && node "$J/lava-bots-rule.cjs" $TS/lava-bots-rule.js || exit 1

# ---------------------------------------------------------------- A1. lava-bots
BLK "A1. lava-bots (temp copy with ruling 1's fields) x5 at 30 Hz, x2 at hz=60, x1 at hz=15, one at a time"
LBA='only=ledges,stones,edges,shelf,swim'
LB() { local n=$1 a=$2 w=$3 lb=$(L) t0=$(date +%s); env MAP=caldera MODE=turf PAGE=$TS/lava-bots-rule.js PAGE_ARGS="$a" WATCHDOG=$w $R tools/botlab/page.cjs > "$J/t/$n.log" 2>&1
  echo "== $n (load before $lb, wall $(( $(date +%s) - t0 )) s, PAGE_ARGS $a)"; node "$J/lava-bots-sum.cjs" "$J/t/$n.log"; }
for k in 1 2 3 4 5; do LB lb30-$k "$LBA" 2400000; done
for k in 1 2; do LB lb60-$k "$LBA;hz=60" 4800000; done
LB lb15-1 "$LBA;hz=15" 2400000
echo "== A1 totals (from the gate lines): $(for f in "$J"/t/lb30-*.log; do grep -E '^(PASS|FAIL) the gate:' "$f" | grep -oE '"esc":[0-9]+,"fight":[0-9]+'; done | tr '\n' ' ')"

# ---------------------------------------------------------------- A3. the lava's own tests
BLK "A3. lava.js x6, lava-audit.js x1, lava-karp.js x1, lava-match.js x1 (turf 180 s)"
for k in 1 2 3 4 5 6; do pgw lava-$k 1800000 MAP=caldera MODE=turf PAGE=$TS/lava.js; grep -E '^FAIL ' "$J/t/lava-$k.log" | sed 's/^/   /'; done
pgw lava-audit 5400000 MAP=caldera MODE=turf PAGE=$TS/lava-audit.js
grep -E '^FAIL ' "$J/t/lava-audit.log" | sed 's/^/   /'
echo "   every rule line (cut to 500):"; grep -E '^(PASS|FAIL) ' "$J/t/lava-audit.log" | cut -c1-500 | sed 's/^/     /'
pgw lava-karp 1800000 MAP=caldera MODE=bazookarp PAGE=$TS/lava-karp.js
grep -E '^FAIL ' "$J/t/lava-karp.log" | sed 's/^/   /'
pgw lava-match 1800000 MAP=caldera MODE=turf PAGE=$TS/lava-match.js PAGE_ARGS='mode=turf;secs=180'
grep -E '^(PASS|FAIL) ' "$J/t/lava-match.log" | cut -c1-600 | sed 's/^/   /'

# ---------------------------------------------------------------- A4. net-lava
BLK "A4. net-lava.cjs x6 (WIPSTAGES=1 CLIENTS=2)"
for k in 1 2 3 4 5 6; do lb=$(L)
  env WATCHDOG=1200000 WIPSTAGES=1 CLIENTS=2 NET=$TS/net-lava.cjs $R tools/botlab/netpage.cjs > "$J/net/lava-$k.log" 2>&1
  echo "== net-lava-$k (load before $lb): $(res "$J/net/lava-$k.log")"
  grep -E 'lava cells agree' "$J/net/lava-$k.log" | head -1 | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const l=s.trim();if(!l){console.log("   (no lava cells line)");return}const j=JSON.parse(l.slice(l.indexOf("{\"lava\"")));const w=j.diffWhere||{};console.log(`   ${l.slice(0,4)} lava ${j.lava.differ} / ${j.lava.n} (ratio ${j.lava.ratio}, inked ${j.lava.inked}) | other ${j.other.differ} / ${j.other.n} (ratio ${j.other.ratio}) | diffWhere n ${w.n} minY ${w.minY} maxY ${w.maxY} atWaterlines ${w.atWaterlines}`)})'
  grep -E '^FAIL' "$J/net/lava-$k.log" | grep -v 'lava cells agree' | cut -c1-300
done

cd "$RP"; rm -rf "$M"
echo; echo "### done load $(sysctl -n vm.loadavg) | top CPU: $(TOP)| Codex/ChatGPT: $(CG) | $(date +%H:%M)"
