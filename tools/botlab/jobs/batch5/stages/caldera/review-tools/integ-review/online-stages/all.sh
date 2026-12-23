cd /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-integ/online-stages
for c in "201 - - -" "202 dash - -" "203 - - blower" "204 - mitts -" "205 dash - blower" "206 dash twins -" "207 - - -" "208 - - blower"; do
 for mm in "halyard turf" "bluestone turf" "kelpline turf" "calamari turf" "treehills turf" "aquarium turf" "kelpline boss" "calamari boss" "treehills boss" "bluestone boss" "aquarium boss"; do
  echo "## $mm $c"; bash pair.sh $mm $c; done; done; echo ALLDONE
