#!/bin/bash
# n.sh <before|after> <log> <script> args...
r=$1; l=$2; shift 2
for i in $(seq 1 60); do u=$(sysctl -n vm.swapusage | sed 's/.*used = \([0-9]*\).*/\1/'); p=$(sysctl -n kern.memorystatus_vm_pressure_level); [ "$u" -le 9500 ] && [ "$p" = 1 ] && break; sleep 10; [ $i = 60 ] && { echo "SWAP REFUSED $u $p" > /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-19-review/runs/$l; exit 9; }; done
export ROOT=/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-19-review/$r TMP_DIR=/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-19-review/tmp MODE=turf
cd /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-19-review/tmp && node --import /Users/danielosling/Desktop/1/st-b5-caldera-crown/tools/botlab/jobs/batch5/stages/caldera/review-tools/node/hook.mjs "$@" > /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-19-review/runs/$l 2>&1; echo "exit $? swap $u" >> /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-19-review/runs/$l
