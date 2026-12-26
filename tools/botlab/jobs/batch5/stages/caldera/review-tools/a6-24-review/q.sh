#!/bin/zsh
# q.sh <file>: lines "name VAR=.. script [args]"; both trees, two at a time
S=/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-24-review
while read -r n rest; do [ -z "$n" ] && continue; for t in b a; do v=(); w=(${=rest}); while [[ $w[1] == *=* ]]; do v+=$w[1]; shift w; done; echo "env $v $S/run.sh $t $w > $S/log/$n-$t 2>&1"; done; done < $1 | tr '\n' '\0' | xargs -0 -P2 -n1 zsh -c
echo DONE $1
