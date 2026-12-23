cd /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-integ/online-stages
while read a b c d e f; do echo "## $a $b $c $d $e $f"; bash pair2.sh $a $b $c $d $e $f </dev/null; done <<'L'
halyard turf 203 - - blower
treehills turf 203 - - blower
aquarium turf 203 - - blower
halyard turf 204 - mitts -
bluestone turf 204 - mitts -
kelpline turf 204 - mitts -
calamari turf 204 - mitts -
treehills turf 204 - mitts -
aquarium turf 204 - mitts -
halyard turf 207 - - -
bluestone turf 205 dash - blower
aquarium turf 205 dash - blower
calamari turf 208 - - blower
calamari boss 204 - mitts -
bluestone boss 204 - mitts -
L
echo ALLDONE
