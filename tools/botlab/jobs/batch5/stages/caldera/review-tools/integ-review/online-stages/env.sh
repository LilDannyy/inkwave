S=/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-integ/online-stages
HEAD=/Users/danielosling/Desktop/1/st-b5-caldera-final
BEF=/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-integ/before-512a
N=$HEAD/tools/botlab/jobs/batch5/stages/caldera/review-tools/node
gate() { while :; do u=$(sysctl -n vm.swapusage | sed -E 's/.*used = ([0-9]+)\..*/\1/'); p=$(sysctl -n kern.memorystatus_vm_pressure_level); [ "$u" -le 9500 ] && [ "$p" = 1 ] && break; echo "wait swap $u press $p"; sleep 60; done; }
