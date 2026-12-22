#!/bin/bash
# kind: tests
# timeout: 1
# [b5-bluestone] JOB-66 (A6.6, part 2): lookout-claim.js as corrected (JOB-65 ran it with the team plan dealing the ride to its claimant), at
# b5-caldera-eng3 d5e0e703 (the game's code is 2c66e445's), 60 and 30 Hz, and with each half of its rule undone in a scratch copy (must FAIL);
# bot-specials on testbox (the gate's line was touched). About 15 minutes.
H=d5e0e703; B=1b44a718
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
for v in new noA noB noC; do X $H "$J/m-$v"; done
# noA: the release (role, tower out 2 s) undone; noB: "a new claim only with the tower in reach" undone; noC: the 8 s ban undone
node -e '
const fs=require("fs"),J=process.argv[1];const cut=(n,a,b,w="")=>{const f=J+"/m-"+n+"/src/game/lava.js";let s=fs.readFileSync(f,"utf8");const i=s.indexOf(a),j=s.indexOf(b,i);if(i<0||j<0||s.indexOf(a,i+1)>=0){console.log("MUTANT FAILED "+n);process.exit(1)}s=s.slice(0,i)+w+s.slice(j);fs.writeFileSync(f,s);console.log("== mutant "+n+": "+(j-i)+" characters out")};
cut("noA","      if (cur && cur._look === T.L && this.m.tower) {","      if (!active) { if (cur) this._lookRelease(cur);");
cut("noB","        if (!this._lookUse(b, T, 0)) continue;","        if (this._foot(a).kind) continue;");
cut("noC","cur._lookBan = t + 8; this.stats.lookTowerOuts","this.stats.lookTowerOuts");' "$J" || exit 1
at() { local t=$1; shift; ( cd "$J/m-$t" && pg "$@" ); }
sho() { local f="$J/t/$1.log"; echo "== $1: $(res "$f")"; grep -E '^(PASS|FAIL) ' "$f" | cut -c1-"${2:-900}"; grep -E '^console errors' "$f" | grep -v none; grep -qE '^RESULT' "$f" || tail -5 "$f" | cut -c1-400; }
slot; at new look60 MAP=caldera MODE=tower PAGE=$TS/lookout-claim.js PAGE_ARGS=reps=3 & slot; at new look30 MAP=caldera MODE=tower PAGE=$TS/lookout-claim.js "PAGE_ARGS=hz=30;reps=3" &
for v in noA noB noC; do slot; at $v look-$v MAP=caldera MODE=tower PAGE=$TS/lookout-claim.js PAGE_ARGS=reps=1 & done
slot; at new bspec MAP=testbox MODE=turf PAGE=$TS/bot-specials.js & wait
{ sho look60 1700; sho look30 1700; } > "$J/a-new.txt"; { for n in look-noA look-noB look-noC; do sho $n 760; done; } > "$J/b-undone.txt"; sho bspec 200 > "$J/c-bspec.txt"
for f in a-new b-undone c-bspec; do grep -E '^== |^FAIL' "$J/$f.txt" | cut -c1-300; done
cd "$RP"; rm -rf "$J"/m-*; echo "### done $(date +%H:%M)"
