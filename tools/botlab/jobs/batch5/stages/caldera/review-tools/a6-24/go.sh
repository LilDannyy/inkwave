#!/bin/zsh
# go.sh <script.mjs> [args]: a script of this folder (or a full path) in plain node. T=before: 913db8a1's tree, else this worktree. Waits for swap and pressure first
HERE=${0:A:h}; export HARN=${HERE:h:h:h:h:h:h:h:h} SCR=/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-24
export ROOT=$HARN; [ "$T" = before ] && ROOT=$SCR/before; [ -n "$TREE" ] && ROOT=$TREE; export TMP_DIR=$SCR MODE=${MODE:-boss}
while true; do
  u=$(sysctl -n vm.swapusage | sed -E 's/.*used = ([0-9.]+)M.*/\1/'); p=$(sysctl -n kern.memorystatus_vm_pressure_level)
  [ "$p" = 1 ] && [ "${u%.*}" -le 9500 ] && break; echo "wait swap=$u p=$p" >&2; sleep 60
done
S=$1; shift; [ -f "$HERE/$S" ] && S=$HERE/$S || S=${S:A}; cd $SCR
exec node --import $HARN/tools/botlab/jobs/batch5/stages/caldera/review-tools/node/hook.mjs $S "$@"
