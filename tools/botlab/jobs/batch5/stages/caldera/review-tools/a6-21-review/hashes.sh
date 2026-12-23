#!/bin/bash
cd /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-21-review; H=/Users/danielosling/Desktop/1/st-b5-caldera-roll/tools/botlab/jobs/batch5/stages/caldera/review-tools/a6-18/hash.mjs
h() { ./two.sh h-$1 $H MAP=$1 SEED=$2 WEAPON=$3 SUB=$4; grep -hE 'HASH|rror' log/h-$1-b.txt log/h-$1-a.txt; }
h calamari 62401 twins dash; h treehills 62402 dualies dash; h kelpline 62403 twins dash; h bluestone 62404 "" dash
