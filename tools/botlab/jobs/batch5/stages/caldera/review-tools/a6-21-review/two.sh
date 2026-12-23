#!/bin/bash
# two.sh <tag> <script> VAR=..: one script on both trees, two node runs at a time
D=/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-21-review; t=$1; s=$2; shift 2
env "$@" $D/run.sh $D/before $s > $D/log/$t-b.txt 2>&1 &
env "$@" $D/run.sh /Users/danielosling/Desktop/1/st-b5-caldera-roll $s > $D/log/$t-a.txt 2>&1 & wait
