#!/bin/zsh
# page.sh <tree> <log name> <test under tools/botlab/tests> <map> [args]: a page test of this worktree in node, on that tree's src
H=${0:A:h}; W=${H:h:h:h:h:h:h:h:h}; L=/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-24b/log; T=$1 n=$2 t=$3; shift 3
$H/run.sh $T $H/../node/page.mjs $W/tools/botlab/tests/$t "$@" > $L/$n 2>&1; echo "== $n"; grep -hE '^(PASS|FAIL|RESULT|.*rror)' $L/$n | cut -c1-${CW:-220}
