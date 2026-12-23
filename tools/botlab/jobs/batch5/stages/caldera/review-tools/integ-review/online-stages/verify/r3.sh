cd /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-integ/online-stages; . ./env.sh; export TMP_DIR=$S/verify
for c in "120 61 34696" "30 62 46571" "30 62 53540" "30 62 94952"; do set -- $c; for j in 1 0; do gate; echo "=== $c jerk $j"; TAG=head JERK=$j HZ=$1 SEED=$2 N=500 ONLY=$3 ROWS=60 MODE=boss ROOT=$HEAD node --import $N/hook.mjs verify/lag2.mjs caldera 2>&1 | tail -62 | cut -c1-210 | awk -v h=$1 'h==30 || NR<=2 || NR%5==0 || /LAGROLL/'; done; done
for s in 34 35 36; do gate; SEED=$s WEAPON=twins ROOT=$HEAD node --import $N/hook.mjs multi.mjs 2>&1 | tail -1; done
