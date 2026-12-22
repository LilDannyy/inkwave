#!/bin/bash
# kind: tests
# timeout: 1
# [b5-bluestone] JOB-68 (A6.6, part 2): mitts-special.js as finished (the touch-down from the kit's own events), at
# b5-caldera-eng3 d3ddb7e6 (the game's code is JOB-66's): the gate at 60 and 30 Hz on three seeds, the match, and with the gate undone (must FAIL).
H=d3ddb7e6; B=1b44a718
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
for v in new noG; do X $H "$J/m-$v"; done
node -e '
const fs=require("fs"),f=process.argv[1]+"/m-noG/src/game/botSpecials.js";let s=fs.readFileSync(f,"utf8");const i=s.indexOf("  const k = SM && SM.h.wet.length && a.weaponRunner?.kit;"),j=s.indexOf("  if (!BODY_SPECIALS[id] || !SM",i);if(i<0||j<0){console.log("MUTANT FAILED noG");process.exit(1)}fs.writeFileSync(f,s.slice(0,i)+s.slice(j));' "$J" || exit 1
at() { local t=$1; shift; ( cd "$J/m-$t" && pg "$@" ); }
sho() { local f="$J/t/$1.log"; echo "== $1: $(res "$f")"; grep -E '^(PASS|FAIL) ' "$f" | cut -c1-"${2:-900}"; grep -E '^console errors' "$f"; grep -qE '^RESULT' "$f" || tail -5 "$f" | cut -c1-400; }
for h in 60 30; do for s in 5 9 13; do slot; at new gate$h-$s MAP=caldera MODE=turf PAGE=$TS/mitts-special.js "PAGE_ARGS=hz=$h;seed=$s;n=40" & done; done
for h in 60 30; do slot; at noG noG$h MAP=caldera MODE=turf PAGE=$TS/mitts-special.js "PAGE_ARGS=hz=$h" & done
slot; at new gmatch MAP=caldera MODE=turf PAGE=$TS/mitts-special.js "PAGE_ARGS=only=match" & wait
for n in gate60-5 gate60-9 gate60-13 gate30-5 gate30-9 gate30-13 noG60 noG30 gmatch; do sho $n 620; done > "$J/gate.txt"; grep -E '^== |^FAIL' "$J/gate.txt" | cut -c1-300
cd "$RP"; rm -rf "$J"/m-*; echo "### done $(date +%H:%M)"
