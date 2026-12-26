#!/bin/zsh
# page.sh <log name> <test under tools/botlab/tests> <map> [args]: a page test of this worktree in node (T=before: on 913db8a1's src)
H=${0:A:h}; LOG=/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-24/log; n=$1 t=$2; shift 2
$H/go.sh ${H:h}/node/page.mjs ${H:h:h:h:h:h:h:h:h}/tools/botlab/tests/$t "$@" > $LOG/$n 2>&1; grep -hE '^(PASS|FAIL|RESULT)' $LOG/$n | cut -c1-${W:-220}
