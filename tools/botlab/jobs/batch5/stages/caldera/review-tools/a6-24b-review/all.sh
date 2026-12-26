#!/bin/bash
S=/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-24b-review
$S/sets.sh $S/headonly.txt head
$S/sets.sh $S/ident.txt before head
$S/sets.sh $S/three.txt before mid head
echo ALLDONE >> $S/log/_times
