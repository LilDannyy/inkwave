#!/bin/bash
# matches.sh <tag> <root> : 40 Boss matches of my own seeds
S=/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-18-review; F=/Users/danielosling/Desktop/1/st-b5-caldera-roll/tools/botlab/jobs/batch5/stages/caldera/review-tools/accept6-boss/push/full2.mjs
go() { L=$S/n/$T-$1-$2.log; grep -qs ^END $L || env SEED=$2 WEAPON=$3 SUB=$4 $S/run.sh $R $F > $L 2>&1; }
T=$1 R=$2
for s in $(seq 73301 73310); do go dash $s "" dash; go twins $((s+100)) twins ""; go def $((s+200)) "" ""; go mitts $((s+300)) mitts ""; done; echo DONE
