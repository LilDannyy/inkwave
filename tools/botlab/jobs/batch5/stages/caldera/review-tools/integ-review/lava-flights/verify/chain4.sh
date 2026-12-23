for s in 3 14 15; do SEED=$s ./run.sh head f8nx-$s.log f8nx.js ""; done
for s in 3 11 14; do SEED=$s ./run.sh head f8vx-$s.log f8vx.js ""; done
for s in 941 942 943 944 945 946 947 948; do SEED=$s ./run.sh head np-$s.log @$PWD/nphop.mjs; tail -1 np-$s.log | cut -c1-600; done
