#!/bin/zsh
# ident.sh: the lines of ident.txt that say what a body did, before against after
D=/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-24b/log; P='^(RUN|FAR|HASH|P |SUM|DEATH|ONLY|MATCH)'
for n in $(awk '{print $1}' ${0:A:h}/ident.txt); do echo "$n lines $(grep -cE $P $D/$n-b)/$(grep -cE $P $D/$n-${X:-a}) differing $(diff <(grep -E $P $D/$n-b | sed 's/"s":[0-9.]*//') <(grep -E $P $D/$n-${X:-a}) | grep -c '^[<>]') $(grep -m1 -E 'HASH|rror' $D/$n-${X:-a} | cut -c1-140)"; done
