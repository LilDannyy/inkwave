for s in 13 14 15 16; do for p in f8v f8n; do SEED=$s ./run.sh head $p-head-$s.log $p.js ""; done; done
SEED=3 ./run.sh before f8n-before-3.log f8n.js ""
echo DONE3
