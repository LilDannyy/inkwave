cd /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-22-review; P=/Users/danielosling/Desktop/1/st-b5-caldera-crown/tools/botlab/jobs/batch5/stages/caldera/review-tools/a6-15/page-turf.mjs
until [ -f runs/doneC ]; do sleep 2; done
K="tgt=1;park=1;src=placed;n=120;hz=30;seed=8112;spread=3;rad=2;how=stand,press,walk,slide,away,mix"
for t in dold dhead; do SEED=962 ./n.sh $t tr-a58-$t $P /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-22-review/tr-rev-tgt.js caldera "$K;key=placed/away/squid/58"; done
for t in dold dhead; do SEED=962 ./n.sh $t tr-m89-$t $P /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-22-review/tr-rev-tgt.js caldera "$K;key=placed/mix/kid/89"; done
for i in 1 2; do for t in d87 old head; do for c in search aside old; do ./n.sh $t c-$c-$t-$i /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-22/cost-$c.mjs; done; done; done
echo done > runs/doneF
