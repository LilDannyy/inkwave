#!/bin/zsh
# run.sh <tree> <script.mjs> [args]: one node run on a tree of the scratch (tree.sh) or `head` (this worktree). Waits for swap and pressure, and for a free place: at most MAXN (2) node runs of ours; MAXN=1: alone
H=${0:A:h}; W=${H:h:h:h:h:h:h:h:h}; S=/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-24b
[ "$1" = head ] && export ROOT=$W || export ROOT=$S/$1; export HARN=$W TMP_DIR=$S/tmp MODE=${MODE:-boss}; shift; F=$1; shift; [ -f $H/$F ] && F=$H/$F
while true; do
  while ! mkdir $S/tmp/lk 2>/dev/null; do sleep 0.3; done
  u=$(sysctl -n vm.swapusage | sed -E 's/.*used = ([0-9.]+)M.*/\1/'); p=$(sysctl -n kern.memorystatus_vm_pressure_level); n=$(pgrep -f 'a6-24b/../node/hook[.]mjs' | wc -l)
  [ "$p" = 1 ] && [ "${u%.*}" -le 9500 ] && [ $n -lt ${MAXN:-2} ] && break
  rmdir $S/tmp/lk; sleep 2
done
cd $H; node --import $H/../node/hook.mjs $F "$@" & P=$!; sleep 0.4; rmdir $S/tmp/lk; wait $P
