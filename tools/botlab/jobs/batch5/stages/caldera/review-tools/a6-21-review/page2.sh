#!/bin/bash
# page2.sh <tag> <args> [map]: the HEAD's boss-push on both trees
D=/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-21-review; W=/Users/danielosling/Desktop/1/st-b5-caldera-roll; P=$W/tools/botlab/tests/boss-push.js
$D/run.sh $D/before page.mjs $P ${3:-caldera} "$2" > $D/log/$1-b.txt 2>&1 & $D/run.sh $W page.mjs $P ${3:-caldera} "$2" > $D/log/$1-a.txt 2>&1 & wait
for x in b a; do echo "== $1 $x"; grep -E "^(PASS|FAIL|RESULT)" $D/log/$1-$x.txt | cut -c1-330; done
