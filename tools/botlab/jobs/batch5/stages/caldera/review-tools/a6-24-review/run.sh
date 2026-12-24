#!/bin/zsh
# run.sh b|a <script> : one node run, swap rule
S=/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-24-review; H=/Users/danielosling/Desktop/1/st-b5-caldera-dash
case "$1" in b) export ROOT=$S/before;; a) export ROOT=$H;; *) export ROOT=$S/$1;; esac
export HARN=$H TMP_DIR=$S/tmp MODE=${MODE:-boss}
while true; do u=$(sysctl -n vm.swapusage | sed -E 's/.*used = ([0-9.]+)M.*/\1/'); [ "$(sysctl -n kern.memorystatus_vm_pressure_level)" = 1 ] && [ "${u%.*}" -le 9500 ] && break; echo wait >&2; sleep 30; done
shift; F=$1; shift; cd $(dirname $F); exec node --import /Users/danielosling/Desktop/1/st-b5-caldera-dash/tools/botlab/jobs/batch5/stages/caldera/review-tools/node/hook.mjs $F "$@"
