#!/bin/zsh
# sets.sh <file of "name VAR=.. script [args]" lines> <tree> <suffix> [name ...]: the lines (or the named ones), two at a time, → log/<name>-<suffix>
H=${0:A:h}; L=/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-24b/log; F=$1 T=$2 X=$3; shift 3
grep -v '^#' $F | while read -r n rest; do if [ $# = 0 ] || [[ " $* " = *" $n "* ]]; then
  v=(); w=(${=rest}); while [[ $w[1] == *=* ]]; do v+=$w[1]; shift w; done; echo "env $v $H/run.sh $T ${(q)w} > $L/$n-$X 2>&1"; fi; done | tr '\n' '\0' | xargs -0 -P2 -n1 zsh -c
