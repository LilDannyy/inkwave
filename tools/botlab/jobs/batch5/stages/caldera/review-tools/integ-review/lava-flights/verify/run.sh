#!/bin/bash
# run.sh <head|before> <logname> <page.js> [args]   (env MODE SEED WEAPON SUB pass through) ; run.sh <tree> <log> @x.mjs = a node-folder script
S=/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-integ/lava-flights/verify
H=/Users/danielosling/Desktop/1/st-b5-caldera-final; N=$H/tools/botlab/jobs/batch5/stages/caldera/review-tools/node
[ "$1" = head ] && R=$H || R=$S/../../before-512a
R=$(cd $R && pwd)
while :; do u=$(sysctl -n vm.swapusage | sed 's/.*used = \([0-9]*\).*/\1/'); p=$(sysctl -n kern.memorystatus_vm_pressure_level); [ "$u" -le 9500 ] && [ "$p" = 1 ] && break; echo "wait swap $u pressure $p" >&2; sleep 60; done
export ROOT=$R TMP_DIR=$S MODE=${MODE:-turf}
if [ "${3:0:1}" = @ ]; then cd $N && node --import ./hook.mjs ${3:1} "${@:4}" > $S/$2 2>&1; else cd $S && node --import $N/hook.mjs $N/page.mjs $3 caldera "$4" > $S/$2 2>&1; fi
echo "exit $? $2 $(date +%T)"
