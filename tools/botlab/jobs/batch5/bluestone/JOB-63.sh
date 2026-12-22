#!/bin/bash
# kind: tests
# timeout: 1
# [b5-bluestone] JOB-63 (A6.6, part 1) = the review's issue 1 in full rows: bubble-push only the Twinfire rolls and the Zipline, at
# 50cc16b3 and at the head 9765f040, halyard / caldera, 60 / 30 Hz (JOB-61's rows were cut before the 0.9 m bubble).
H=9765f040
set -u
J="$JOB_OUT"; RP="$PWD"; mkdir -p "$J/t"
R=tools/botlab/run.sh; TS=tools/botlab/tests; RT=tools/botlab/jobs/batch5/stages/caldera/review-tools
for c in $H 50cc16b3; do git cat-file -e "$c^{commit}" 2>/dev/null || git fetch -q origin b5-caldera-eng3; git cat-file -e "$c^{commit}" 2>/dev/null || { echo "### $c is not here after a fetch: nothing run"; exit 1; }; done
L() { sysctl -n vm.loadavg | awk '{print $2}'; }
BLK() { echo; echo "======== $1   [load $(L)] $(date +%H:%M)"; }
X() { rm -rf "$2"; mkdir -p "$2"; git -C "$RP" archive "$1" | tar -x -C "$2"; ln -s "$RP/node_modules" "$2/node_modules"; }
slot() { while [ "$(jobs -rp | wc -l)" -ge 2 ]; do sleep 2; done; }
pg() { local n=$1; shift; env WATCHDOG=3000000 "$@" $R tools/botlab/page.cjs > "$J/t/$n.log" 2>&1; }
res() { echo "$(grep -E '^RESULT|^WATCHDOG|HARNESS ERR|MAP MISMATCH' "$1" | tr '\n' ' ') $(grep -c '^FAIL' "$1") FAIL"; }
show() { local f="$J/t/$1.log"; echo "== $1: $(res "$f")"; grep -E '^FAIL ' "$f" | cut -c1-700; grep -E '^console errors' "$f" | grep -v none
  { echo "== $1: $(res "$f")"; grep -E '^(PASS|FAIL) ' "$f" | cut -c1-"${2:-420}"; grep -E '^console errors' "$f"; grep -qE '^RESULT' "$f" || tail -8 "$f" | cut -c1-400; } >> "$J/${3:-all}.txt"; }
echo "### $(basename "$0") load $(sysctl -n vm.loadavg) | b5-caldera-eng3 $H (pinned) | $(date '+%F %H:%M')"
M="$J/m-new"; O="$J/m-old"; X $H "$M"; X 50cc16b3 "$O"; cp "$M/$TS/bubble-push.js" "$O/$TS/bubble-push.js"
for v in old new; do cd "$J/m-$v" || exit 1; for w in Twinfire Zipline; do for m in halyard caldera; do for hz in 60 30; do slot; pg $v-$w-$m-$hz MAP=$m MODE=turf PAGE=$TS/bubble-push.js "PAGE_ARGS=only=movers;move=$w;hz=$hz" & done; done; done; done; wait
node -e '
const fs=require("fs"),d=process.argv[1];let o="";for(const f of fs.readdirSync(d).sort())for(const l of fs.readFileSync(d+"/"+f,"utf8").split("\n")){const m=/^(PASS|FAIL) mover (\d+) Hz: (.*?): never.*?  (\{.*)$/.exec(l);if(!m)continue;const j=JSON.parse(m[4]);o+=`== ${f.slice(0,-4)} ${m[1]} ${m[3]} | control ${j.control}\n`;for(const r of j.rows)o+="   "+(Array.isArray(r)?r.slice(0,6).join(" "):JSON.stringify(r))+"\n"}fs.writeFileSync(process.argv[2]+"/rolls-1.txt",o.split("\n").slice(0,145).join("\n"));fs.writeFileSync(process.argv[2]+"/rolls-2.txt",o.split("\n").slice(145).join("\n"))' "$J/t" "$J"
cd "$RP"; rm -rf "$M" "$O"; echo "### done $(date +%H:%M)"
