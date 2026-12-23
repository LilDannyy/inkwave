#!/bin/bash
# run.sh <root> <script> [args]: swap rule, then ONE node run
for i in $(seq 60); do sw=$(sysctl -n vm.swapusage | sed -E "s/.*used = ([0-9.]+)M.*/\1/" | cut -d. -f1); [ $sw -le 9500 ] && [ "$(sysctl -n kern.memorystatus_vm_pressure_level)" = 1 ] && break; [ $i = 60 ] && { echo GAVEUP; exit 9; }; sleep 30; done
export ROOT=$1 HARN=/Users/danielosling/Desktop/1/st-b5-caldera-roll TMP_DIR=/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-18-review/tmp
cd $HARN/tools/botlab/jobs/batch5/stages/caldera/review-tools/node; shift; exec node --import ./hook.mjs "$@"
