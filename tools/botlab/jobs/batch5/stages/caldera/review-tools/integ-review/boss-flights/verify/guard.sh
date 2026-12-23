#!/bin/zsh
# waits for swap/pressure; then runs node with the given args, one at a time (lock dir)
while true; do
  u=$(sysctl -n vm.swapusage | sed -E 's/.*used = ([0-9.]+)M.*/\1/'); p=$(sysctl -n kern.memorystatus_vm_pressure_level)
  if [ "$p" = 1 ] && [ "${u%.*}" -le 9500 ]; then break; fi; echo "wait swap=$u p=$p" >&2; sleep 60
done
exec "$@"
