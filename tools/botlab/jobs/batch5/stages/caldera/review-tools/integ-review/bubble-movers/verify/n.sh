#!/bin/bash
# n.sh <head|before> <log> <page.js> <map> <args>   (MODE, SEED, SUB, WEAPON from env)
S=/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-integ/bubble-movers/verify
T=/Users/danielosling/Desktop/1/st-b5-caldera-final; N=$T/tools/botlab/jobs/batch5/stages/caldera/review-tools/node
case $1 in head) export ROOT=$T;; before) export ROOT=/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-integ/before-512a;; esac
export TMP_DIR=$S/tmp MODE=${MODE:-turf}
while :; do u=$(sysctl -n vm.swapusage | sed -E 's/.*used = ([0-9]+).*/\1/'); p=$(sysctl -n kern.memorystatus_vm_pressure_level); [ "$u" -le 9500 ] && [ "$p" = 1 ] && break; echo "wait swap $u p $p"; sleep 60; done
l=$S/runs/$2; cd $S/tmp
if [[ $3 == *.mjs ]]; then cd $N; node --import $N/hook.mjs $3 "${@:4}" > $l 2>&1; else node --import $N/hook.mjs $N/page.mjs "$3" "$4" "$5" > $l 2>&1; fi
echo "exit $? $(date +%T)" >> $l
