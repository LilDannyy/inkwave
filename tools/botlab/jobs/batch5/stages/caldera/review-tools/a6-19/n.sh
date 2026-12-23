#!/bin/bash
# n.sh <before|after|dir> <log> <script> args...
D=/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-19
W=/Users/danielosling/Desktop/1/st-b5-caldera-crown
r=$1; l=$2; shift 2
case $r in after) ROOT=$W;; *) ROOT=$D/$r;; esac; export ROOT TMP_DIR=$D/tmp MODE=${MODE:-turf}
for i in $(seq 120); do U=$(sysctl -n vm.swapusage | sed 's/.*used = \([0-9]*\).*/\1/'); [ "$U" -le 9500 ] && [ "$(sysctl -n kern.memorystatus_vm_pressure_level)" = 1 ] && break; sleep 5; done
cd $D/tmp && node --import $W/tools/botlab/jobs/batch5/stages/caldera/review-tools/node/hook.mjs "$@" > $D/runs/$l 2>&1
