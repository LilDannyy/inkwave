cd /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-integ/online-stages
while read a b c d e f; do echo "## $a $b $c $d $e $f"; bash pair2.sh $a $b $c $d $e $f </dev/null; done <<'L'
halyard tower 301 - - blower
kelpline tower 301 - - blower
treehills tower 301 - - blower
bluestone tower 301 - - blower
calamari tower 302 - - blower
aquarium zones 301 - - blower
halyard zones 302 - - blower
halyard tower 303 - - jetpack
bluestone turf 303 - - jetpack
kelpline boss 304 - twins -
treehills boss 304 - twins -
L
echo ALLDONE
