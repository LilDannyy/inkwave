cd /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-22-review; P=/Users/danielosling/Desktop/1/st-b5-caldera-crown/tools/botlab/jobs/batch5/stages/caldera/review-tools/a6-15/page-turf.mjs
until [ -f runs/doneF ]; do sleep 2; done
A="age=2;src=placed;n=80;hz=30;seed=4714;how=stand,press,walk,slide,away,mix;rad=2;spread=3"
K="tgt=1;park=1;src=placed;n=120;hz=30;seed=8112;spread=3;rad=2;how=stand,press,walk,slide,away,mix"
for t in old head; do SEED=904 ./n.sh $t ens-a-$t $P /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-22-review/rev-ens.js caldera "$A;K=40;keys=placed/mix/squid/27,placed/walk/kid/53,placed/mix/kid/52"
SEED=962 ./n.sh $t ens-b-$t $P /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-22-review/rev-ens.js caldera "$K;K=40;keys=placed/away/squid/58,placed/mix/kid/89"; done
echo done > runs/doneG
