cd /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-integ/online-stages; . ./env.sh; export TMP_DIR=$S/verify
until grep -q DONE1 verify/r1.log; do sleep 5; done
for c in "120 61" "30 62" "60 63"; do set -- $c; for t in head before; do r=$HEAD; [ $t = before ] && r=$BEF; gate; echo -n "HZ$1 "; TAG=$t HZ=$1 SEED=$2 N=500 MODE=boss ROOT=$r node --import $N/hook.mjs verify/lag2.mjs caldera 2>&1 | tail -1; done; done
echo DONE2A
# MAP MODE SEED SUB WEAPON SPECIAL HZ
while read a b c d e f h; do echo "## $a $b $c $d $e $f hz$h"; for t in head before; do r=$HEAD; [ $t = before ] && r=$BEF; gate; w=$e; [ $e = - ] && w=; s=$d; [ $d = - ] && s=; p=$f; [ $f = - ] && p=; TAG=$t MAP=$a MODE=$b SEED=$c SUB=$s WEAPON=$w SPECIAL=$p HZ=$h OUTB=$S/verify/x.$t ROOT=$r node --import $N/hook.mjs verify/mh2.mjs </dev/null 2>&1 | tail -2; done; python3 cmpb.py verify/x.head verify/x.before; done <<'L'
halyard boss 511 - twins - 60
halyard boss 512 dash shooter - 30
calamari tower 513 - shooter blower 30
kelpline boss 514 dash twins - 120
treehills turf 515 - shooter blower 30
aquarium boss 516 - shooter blower 30
bluestone zones 517 dash shooter blower 30
L
echo DONE2
