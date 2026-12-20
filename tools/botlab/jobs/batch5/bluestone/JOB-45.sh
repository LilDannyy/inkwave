#!/bin/bash
# kind: tests
# after: JOB-44
# timeout: 4
# [b5-bluestone] JOB-45 = the lead's BEHAVIOUR record at b5-caldera-art 7a271ff2 (pinned; net-lava test 6ae04a5c), part C:
# online, LOCAL RELAY ONLY (netpage.cjs starts its own relay and its guard refuses the deployed relay, the official site and
# any Cloudflare quick tunnel). One client set at a time, nothing else of ours running (the runner runs one job at a time).
#   C1. net-lava.cjs x10 (WIPSTAGES=1 CLIENTS=2): 13/13, lava / other cells differing, the settle, every line
#   C2. net-spret.cjs x3: 6/6, markers and landings on both screens
#   C3. information only: net-lava x5 with URLQ netlag=150&netjitter=50: cells apart, inked counts on both screens
# The 1-minute load before each run (and the top CPU users).
set -u
J="$JOB_OUT"; RP="$PWD"; mkdir -p "$J/net"
R=tools/botlab/run.sh; TS=tools/botlab/tests
git cat-file -e '7a271ff2^{commit}' 2>/dev/null || git fetch -q origin b5-caldera-art
L() { sysctl -n vm.loadavg | awk '{print $2}'; }
TOP() { ps -Ao pcpu,comm -r | sed -n '2,5p' | awk '{c=$1; $1=""; n=split($0,a,"/"); printf "%s%% %s; ", c, a[n]}'; }
BLK() { echo; echo "======== $1   [1-min load before: $(L) | top CPU: $(TOP)] $(date +%H:%M)"; }
res() { echo "$(grep -E '^RESULT|^WATCHDOG|HARNESS ERR' "$1" | tr '\n' ' ') $(grep -c '^FAIL' "$1") FAIL"; }
X() { rm -rf "$2"; mkdir -p "$2"; git -C "$RP" archive "$1" | tar -x -C "$2"; ln -s "$RP/node_modules" "$2/node_modules"; }
cells() { grep -E '^(PASS|FAIL) at the results screen the lava cells' "$1" | head -1 | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const l=s.trim();if(!l){console.log("   (no cells line)");return}const j=JSON.parse(l.slice(l.indexOf("  {")+2));const w=j.diffWhere||{},S=j.settle||{};console.log(`   CELLS ${l.slice(0,4)} lava ${j.lava.differ} / ${j.lava.n} (inked ${JSON.stringify(j.lava.inked)}) | other ${j.other.differ} / ${j.other.n} (inked ${JSON.stringify(j.other.inked)}) | settle waited ${S.waited} s, queued ${JSON.stringify(S.queued||[]).slice(0,200)}${S.gone?" GONE":""} | diffWhere ${JSON.stringify(w).slice(0,600)}`)})'; }
lines() { grep -E '^(PASS|FAIL) ' "$1" | grep -v 'at the results screen the lava cells' | cut -c1-${2:-420} | sed 's/^/   /'; grep -E '^CONSOLE|console' "$1" | head -4 | cut -c1-300 | sed 's/^/   /'; }
echo "### BEHAVIOUR record part C (JOB-45) load $(sysctl -n vm.loadavg) | b5-caldera-art 7a271ff2 (pinned) | $(date '+%F %H:%M')"
M="$J/m-7a"; X 7a271ff2 "$M"; cd "$M" || exit 1

BLK "C1. net-lava.cjs x10 (WIPSTAGES=1 CLIENTS=2, local relay), one at a time"
for k in $(seq 1 10); do lb=$(L); t0=$(date +%s)
  env WATCHDOG=1800000 WIPSTAGES=1 CLIENTS=2 NET=$TS/net-lava.cjs $R tools/botlab/netpage.cjs > "$J/net/lava-$k.log" 2>&1
  echo "== net-lava-$k (load before $lb, wall $(( $(date +%s) - t0 )) s): $(res "$J/net/lava-$k.log")"; cells "$J/net/lava-$k.log"; lines "$J/net/lava-$k.log"; done

BLK "C2. net-spret.cjs x3 (WIPSTAGES=1 CLIENTS=2, local relay), one at a time"
for k in 1 2 3; do lb=$(L); t0=$(date +%s)
  env WATCHDOG=1200000 WIPSTAGES=1 CLIENTS=2 NET=$TS/net-spret.cjs $R tools/botlab/netpage.cjs > "$J/net/spret-$k.log" 2>&1
  echo "== net-spret-$k (load before $lb, wall $(( $(date +%s) - t0 )) s): $(res "$J/net/spret-$k.log")"; lines "$J/net/spret-$k.log" 1200; done

BLK "C3. information only: net-lava.cjs x5 with URLQ netlag=150&netjitter=50 (local relay), one at a time"
for k in 1 2 3 4 5; do lb=$(L); t0=$(date +%s)
  env WATCHDOG=2400000 WIPSTAGES=1 CLIENTS=2 URLQ='netlag=150&netjitter=50' NET=$TS/net-lava.cjs $R tools/botlab/netpage.cjs > "$J/net/lag-$k.log" 2>&1
  echo "== net-lava-lag-$k (load before $lb, wall $(( $(date +%s) - t0 )) s): $(res "$J/net/lag-$k.log")"; cells "$J/net/lag-$k.log"; lines "$J/net/lag-$k.log" 260; done

cd "$RP"; rm -rf "$M"
echo; echo "### done load $(sysctl -n vm.loadavg) | top CPU: $(TOP)| $(date +%H:%M)"
