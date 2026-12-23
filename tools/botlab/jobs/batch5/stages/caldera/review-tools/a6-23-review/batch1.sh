#!/bin/bash
D=/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-23-review; R=/Users/danielosling/Desktop/1/st-b5-caldera-dash/tools/botlab/jobs/batch5/stages/caldera/review-tools
c() { d=$(diff <(grep -E "^(RUN|FAR|HASH|P )" $D/log/$1-b.txt) <(grep -E "^(RUN|FAR|HASH|P )" $D/log/$1-a.txt) | grep -c '^[<>]'); echo "$(date +%T) $1 lines $(grep -cE '^(RUN|FAR|HASH|P )' $D/log/$1-b.txt)/$(grep -cE '^(RUN|FAR|HASH|P )' $D/log/$1-a.txt) differing $d $(tail -1 $D/log/$1-a.txt | cut -c1-150)"; }
export HASHES=1
SEED=7301 N=25 $D/two.sh rv-7301 $D/h/rv.mjs; c rv-7301
SEED=7302 N=60 $D/two.sh mine0-7302 $D/h/mine0.mjs; c mine0-7302
SEED=7303 N=50 $D/two.sh far-7303 $R/a6-18/far.mjs; c far-7303
h() { MAP=$1 SEED=$2 WEAPON=$3 SUB=$4 $D/two.sh h-$1-$2 $R/a6-18/hash.mjs; c h-$1-$2; }
h calamari 7311 twins dash; h treehills 7312 "" dash; h kelpline 7313 blade dash; h bluestone 7314 dualies dash; h caldera 7315 twins burst
echo DONE
