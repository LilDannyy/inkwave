#!/bin/bash
cd "$(dirname "$0")"
for s in $(seq $1 $2); do for T in $3; do
  while :; do u=$(sysctl -n vm.swapusage | sed -E 's/.*used = ([0-9]+).*/\1/'); l=$(sysctl -n kern.memorystatus_vm_pressure_level); [ "$u" -le 9500 ] && [ "$l" = 1 ] && break; sleep 15; done
  SEED=$s TMP_DIR=$PWD ROOT=$PWD/../$T node --import ./hook.mjs page.mjs lb.js caldera "only=pk;hz=30;trials=40;trail=15;ta=30;tb=35" > ../logs/pkb-$T-$s.txt 2>&1
done; done
