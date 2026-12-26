#!/bin/bash
# run.sh <before|mid|head|...> <script> [args]
S=/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-24b-review; W=/Users/danielosling/Desktop/1/st-b5-caldera-dash; NDR=$W/tools/botlab/jobs/batch5/stages/caldera/review-tools/node
export ROOT=$S/$1 HARN=$W TMP_DIR=$S/tmp MODE=${MODE:-boss} N_DIR=$NDR; shift; F=$1; shift; [ -f $S/h/$F ] && F=$S/h/$F
while true; do
  until mkdir $S/tmp/lk 2>/dev/null; do sleep 0.3; done
  u=$(sysctl -n vm.swapusage | sed -E 's/.*used = ([0-9.]+)M.*/\1/'); p=$(sysctl -n kern.memorystatus_vm_pressure_level); n=$(pgrep -f "caldera-a6-24b-review/h.*[.]mjs|a6-24b-review.*node/hook[.]mjs" | wc -l); n=$(ls $S/tmp/run.* 2>/dev/null | while read f; do kill -0 ${f##*.} 2>/dev/null && echo 1 || rm -f $f; done | wc -l)
  [ "$p" = 1 ] && [ "${u%.*}" -le 9500 ] && [ $n -lt ${MAXN:-2} ] && { [ -n "$COST" ] || [ ! -f $S/tmp/pause ]; } && break
  rmdir $S/tmp/lk; sleep 1.5
done
cd $S/h; node --import $NDR/hook.mjs $F "$@" & P=$!; touch $S/tmp/run.$P; sleep 0.3; rmdir $S/tmp/lk; wait $P; e=$?; rm -f $S/tmp/run.$P; exit $e
