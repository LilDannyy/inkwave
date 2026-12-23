#!/bin/bash
# n.sh <tree|after> <log> <script> args...   (after: the worktree)
D=/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-20; W=/Users/danielosling/Desktop/1/st-b5-caldera-crown
r=$1; l=$2; shift 2
case $r in after) ROOT=$W;; *) ROOT=$D/$r;; esac; export ROOT TMP_DIR=$D/tmp MODE=${MODE:-turf}
ok=; for i in $(seq 100); do U=$(sysctl -n vm.swapusage | sed 's/.*used = \([0-9]*\).*/\1/'); P=$(sysctl -n kern.memorystatus_vm_pressure_level); [ "$U" -le 9500 ] && [ "$P" = 1 ] && { ok=1; break; }; sleep 6; done
[ $ok ] || { echo "SWAP REFUSED $U $P" > $D/runs/$l; exit 9; }
cd $D/tmp && node --import $W/tools/botlab/jobs/batch5/stages/caldera/review-tools/node/hook.mjs "$@" > $D/runs/$l 2>&1; echo "exit $? swap $U tree $r args $*" >> $D/runs/$l
