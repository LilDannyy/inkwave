#!/bin/bash
cd /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-21-review; F=/Users/danielosling/Desktop/1/st-b5-caldera-roll/tools/botlab/jobs/batch5/stages/caldera/review-tools/accept6-boss/push/full2.mjs
one() { SEED=$3 WEAPON=$4 SUB=$5 ./run.sh $1 $F > n/$2.log 2>&1; }
go() { one $PWD/before before-$1-$2 $2 "$3" "$4" & one /Users/danielosling/Desktop/1/st-b5-caldera-roll head-$1-$2 $2 "$3" "$4" & wait; }
for i in 1 2 3 4 5 6 7 8; do go dash $((62500+i)) "" dash; go twins $((62600+i)) twins ""; [ $i -le 7 ] && go def $((62700+i)) "" "" && go mitts $((62800+i)) mitts ""; done; echo DONE $(date +%T)
