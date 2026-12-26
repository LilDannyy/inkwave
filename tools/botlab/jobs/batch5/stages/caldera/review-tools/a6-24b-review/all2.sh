#!/bin/bash
S=/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-24b-review
until grep -q ALLDONE $S/log/_times; do sleep 2; done
$S/sets.sh $S/extra.txt eq
$S/sets.sh $S/pages.txt head
$S/sets.sh $S/tur.txt before head; grep -E '^pleap ' $S/pages.txt > $S/p1.txt; $S/sets.sh $S/p1.txt before mid nocut
grep -E '^pleap ' $S/pages.txt | sed 's/^pleap /pleapS /; s/only=leap/only=leap;seed=62411/' > $S/p2.txt; $S/sets.sh $S/p2.txt nocut head
echo ALL2DONE >> $S/log/_times
