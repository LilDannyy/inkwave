#!/bin/zsh
# sets.sh <file of "name VAR=.. script.mjs" lines> <suffix> [name ...]: every line (or the named ones), two at a time, → $SCR/log/<name>-<suffix>; T= / TREE= as go.sh reads them
H=${0:A:h}; LOG=/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-24/log; F=$1; X=$2; shift 2
grep -v '^#' $F | while read -r n rest; do if [ $# = 0 ] || [[ " $* " = *" $n "* ]]; then
  s=${rest##* }; [ "$rest" = "$s" ] && v= || v=${rest% *}; echo "env $v $H/go.sh $s > $LOG/$n-$X 2>&1"; fi; done | tr '\n' '\0' | xargs -0 -P2 -n1 zsh -c
