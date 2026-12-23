cd /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-22
for i in 1 2 3; do for t in d87 old new; do for c in search:cs aside:ca old:co; do ./n.sh $t ${c##*:}-$t-$i $PWD/cost-${c%%:*}.mjs; done; done; done; echo done > runs/doneZ
