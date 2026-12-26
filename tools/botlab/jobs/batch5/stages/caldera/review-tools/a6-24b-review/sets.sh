#!/bin/bash
# sets.sh <file: "name VAR=.. script [args]"> <tree...>: every line on every tree, two at a time → log/<name>-<tree>
S=/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-24b-review; F=$1; shift
grep -v '^#' $F | while read -r n rest; do for t in "$@"; do echo "$n $t $rest"; done; done | tr '\n' '\0' | xargs -0 -P${MAXN:-2} -n1 bash -c 'set -- $0; n=$1 t=$2; shift 2; v=(); while [[ $1 == *=* ]]; do v+=("$1"); shift; done; b=$(date +%s); env "${v[@]}" '$S'/run.sh $t "$@" > '$S'/log/$n-$t 2>&1; echo "$n-$t exit $? $(( $(date +%s)-b )) s" >> '$S'/log/_times'
