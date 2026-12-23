#!/bin/bash
D=/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-23-review; t=$1; shift
$D/run.sh $D/before "$@" > $D/log/$t-b.txt 2>&1 &
$D/run.sh /Users/danielosling/Desktop/1/st-b5-caldera-dash "$@" > $D/log/$t-a.txt 2>&1 & wait
