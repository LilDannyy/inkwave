#!/bin/bash
S=/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-24b-review
until grep -q ALL2DONE $S/log/_times; do sleep 2; done
$S/sets.sh $S/nc.txt mid head; $S/sets.sh $S/tur.txt before head
echo ALL3DONE >> $S/log/_times
