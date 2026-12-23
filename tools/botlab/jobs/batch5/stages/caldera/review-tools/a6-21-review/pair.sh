#!/bin/bash
# pair.sh <tag> VAR=..: rv.mjs on both trees, two node runs at a time
D=/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-21-review; t=$1; shift
env "$@" $D/run.sh $D/before $D/rv.mjs > $D/log/$t-b.txt 2>&1 &
env "$@" $D/run.sh /Users/danielosling/Desktop/1/st-b5-caldera-roll $D/rv.mjs > $D/log/$t-a.txt 2>&1 & wait
echo "=== $t $* $(date +%T)"; tail -1 $D/log/$t-a.txt | cut -c1-200; python3 $D/cmp.py $D/log/$t-b.txt $D/log/$t-a.txt > $D/log/$t.cmp; cut -c1-520 $D/log/$t.cmp | head -45
