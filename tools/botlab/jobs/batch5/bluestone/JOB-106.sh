#!/bin/bash
# kind: tests
# timeout: 2
# [b5-bluestone] JOB-106 (A6.16, a bot's ground Dash Pellet): 40 Turf Wars on caldera, 20 on Halyard; 20 Boss Battles each on calamari, treehills, kelpline
# Plain node, no Electron, no GPU: whole matches stepped by review-tools/node/dashq.mjs, 2 at a time, the same seeds at 938f088a's src and at 18056131's.
NAME="JOB-106 (A6.16)"; NEW=18056131; OLD=938f088a
set -u
J="$JOB_OUT"; RP="$PWD"; mkdir -p "$J/t"; RT=tools/botlab/jobs/batch5/stages/caldera/review-tools/node
git fetch -q origin b5-caldera-a6-16
for h in $NEW $OLD; do git cat-file -e "$h^{commit}" 2>/dev/null || { echo "### $h is not here after the fetch: nothing run"; exit 1; }; done
X() { rm -rf "$2"; mkdir -p "$2"; git -C "$RP" archive "$1" | tar -x -C "$2"; ln -s "$RP/node_modules" "$2/node_modules"; }
X $OLD "$J/base"; X $NEW "$J/new"; T0=$(date +%s)
NODE="$(command -v node || ls /opt/homebrew/bin/node /usr/local/bin/node 2>/dev/null | head -1)"; if [ -z "$NODE" ]; then NODE="$RP/node_modules/electron/dist/Electron.app/Contents/MacOS/Electron"; export ELECTRON_RUN_AS_NODE=1; fi
echo "### $NAME load $(sysctl -n vm.loadavg) | new $NEW old $OLD | node $("$NODE" -v) | $(date '+%F %H:%M')"
slot() { while [ "$(jobs -rp | wc -l)" -ge 2 ]; do sleep 0.3; done; }
one() { local g=$1 v=$2 s=$3; shift 3; mkdir -p "$J/t/$g-$v"; ( cd "$J/new/$RT" && env SEED=$s SUB=dash V=1 ROOT="$J/$v" TMP_DIR="$J" "$@" "$NODE" --import ./hook.mjs dashq.mjs > "$J/t/$g-$v/$s.txt" 2>&1 ); }
grp() { local g=$1 seeds=$2; shift 2; for s in $seeds; do for v in base new; do slot; one $g $v $s "$@" & done; done; wait; python3 "$J/new/$RT/aq.py" "$J/t/$g-base" "$J/t/$g-new"; cat "$J/t/$g-new"/*.txt | grep NEWYES | sed 's/^/== /' | head -5; echo "### $g done $(( ($(date +%s) - T0) / 60 )) min"; }
grp turf "$(seq 1 40)" MAP=caldera MODE=turf
grp halyard "$(seq 1 20)" MAP=halyard MODE=turf
for m in calamari treehills kelpline; do grp $m "$(seq 1 20)" MAP=$m MODE=boss; done
rm -rf "$J/base" "$J/new"; echo "### done load $(sysctl -n vm.loadavg) | $(date +%H:%M)"
