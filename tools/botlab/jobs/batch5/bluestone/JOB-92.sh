#!/bin/bash
# kind: tests
# timeout: 3
# [b5-bluestone] JOB-92 (A6.14): the gate of "a special's return from a moving top" at b5-caldera-a6-14 d8b2de35 (pinned): lava-spret at 30 and
# 60 Hz, and its new cases on eeda2456's src (they must fail there), net-spret x2 and once on eeda2456's src, lava.js, lava-leap,
# lava-notch, lava-karp, mitts-flight, mitts-special, all rule parts of lava-audit, lava-bots specials (23 x 120) in four parts, check-maps
H=d8b2de35; O=eeda2456
set -u
J="$JOB_OUT"; RP="$PWD"; mkdir -p "$J/t"
R=tools/botlab/run.sh; TS=tools/botlab/tests
for c in $H $O; do git cat-file -e "$c^{commit}" 2>/dev/null || git fetch -q origin b5-caldera-a6-14; git cat-file -e "$c^{commit}" 2>/dev/null || { echo "### $c is not here after a fetch: nothing run"; exit 1; }; done
L() { sysctl -n vm.loadavg | awk '{print $2}'; }
BLK() { echo; echo "======== $1   [load $(L)] $(date +%H:%M)"; }
X() { rm -rf "$2"; mkdir -p "$2"; git -C "$RP" archive "$1" | tar -x -C "$2"; ln -s "$RP/node_modules" "$2/node_modules"; }
slot() { while [ "$(jobs -rp | wc -l)" -ge 2 ]; do sleep 2; done; }
pg() { local v=$1 n=$2; shift 2; ( cd "$J/m-$v"; env WATCHDOG=3600000 "$@" $R tools/botlab/page.cjs > "$J/t/$n.log" 2>&1 ); }
show() { for n in "$@"; do local f="$J/t/$n.log"; echo "== $n: $(grep -E '^RESULT|^WATCHDOG|HARNESS ERR|MAP MISMATCH' "$f" | tr '\n' ' ') $(grep -c '^FAIL' "$f") FAIL $(grep -E '^console errors' "$f" | cut -c1-300)"; grep -E '^FAIL ' "$f" | cut -c1-${W:-900}; done; }
echo "### JOB-92 load $(sysctl -n vm.loadavg) | $H, before = $O | $(date '+%F %H:%M')"
X $H "$J/m-new"; X $O "$J/m-old"; cp "$J/m-new/$TS/lava-spret.js" "$J/m-new/$TS/net-spret.cjs" "$J/m-old/$TS/"
T="MAP=caldera MODE=turf"
BLK "1. lava-spret, before and after"
for hz in 30 60; do slot; pg new spret-$hz $T PAGE=$TS/lava-spret.js PAGE_ARGS=hz=$hz & done; slot; pg old spret-before $T PAGE=$TS/lava-spret.js & wait
show spret-30 spret-60; W=330 show spret-before
echo "-- the lines at 30 Hz"; grep -E '^PASS (stones|organ|rim|bot|mate)' "$J/t/spret-30.log" | cut -c1-330
BLK "2. net-spret (its own local relay, one at a time)"
net() { ( cd "$J/m-$1"; env WATCHDOG=1500000 WIPSTAGES=1 CLIENTS=2 NET=$TS/net-spret.cjs $R tools/botlab/netpage.cjs > "$J/t/$2.log" 2>&1 ); show $2; grep -E '^PASS |^c[0-9] console' "$J/t/$2.log" | cut -c1-420; }
net new net-1; net new net-2; net old net-before
BLK "3. the short gates"
slot; pg new lava $T PAGE=$TS/lava.js & slot; pg new leap $T PAGE=$TS/lava-leap.js & slot; pg new notch $T PAGE=$TS/lava-notch.js &
slot; pg new karp MAP=caldera MODE=bazookarp PAGE=$TS/lava-karp.js & slot; pg new mflight $T PAGE=$TS/mitts-flight.js PAGE_ARGS=hz=30 & slot; pg new mspecial $T PAGE=$TS/mitts-special.js & wait
show lava leap notch karp mflight mspecial
( cd "$J/m-new"; node build/check-maps.mjs 2>&1 | grep -iE 'caldera|fail|error' | cut -c1-300 | head -12 )
BLK "4. lava-bots specials, 23 x 120"
sp() { pg new sp-$1 $T PAGE=$TS/lava-bots.js "PAGE_ARGS=only=specials;trials=20;hz=60;sp=$2"; }
slot; sp 1 jetpack/zipcaster/surf/kraken/stamp/crab & slot; sp 2 slam/barrage_sticky/barrage_mist/strike/blower/barrage_waddle &
slot; sp 3 storm/barrage_burst/bubbler/zooka/booyah/barrage_mystery & slot; sp 4 barrage/barrage_seeker/sonar/wail/drainbow & wait
show sp-1 sp-2 sp-3 sp-4; grep -hE '^PASS' "$J"/t/sp-[1-4].log | cut -c1-260
BLK "5. lava-audit"
au() { pg new au-$1 $T PAGE=$TS/lava-audit.js "PAGE_ARGS=$2"; }
slot; au rules "rules=$(seq -s, 14 43 | sed 's/,$//'),45,46" & slot; au 44lo 'rules=44;lv=low' & slot; au 44hi 'rules=44;lv=high' & slot; au 47acd 'rules=47;r47=a,c,d' &
slot; au 47b1 'rules=47;r47=b;r47lv=low,high' & slot; au 47b2 'rules=47;r47=b;r47lv=r30,r60' & slot; au 47b3 'rules=47;r47=b;r47lv=r90,f50' & slot; au 47e 'rules=47;r47=e' & wait
show au-rules au-44lo au-44hi au-47acd au-47b1 au-47b2 au-47b3 au-47e
cd "$RP"; rm -rf "$J"/m-*; echo "### done $(date +%H:%M)"
