. /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-integ/online-stages/env.sh; cd $S
for s in 1 2 3 4 5 6 7; do for t in head before; do r=$HEAD; [ $t = before ] && r=$BEF; w=twins; [ $((s%2)) = 0 ] && w=; l=0.15; [ $((s%3)) = 0 ] && l=0.3
gate; echo -n "$t w=$w "; SEED=$s LAG=$l JIT=0.06 STALL=1 SUB=dash WEAPON=$w ROOT=$r node --import $N/hook.mjs netpush.mjs caldera 2>&1 | grep -v "^$" | tail -1; done; done
