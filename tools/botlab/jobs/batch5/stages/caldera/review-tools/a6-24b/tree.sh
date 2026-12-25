#!/bin/zsh
# tree.sh <name> [commit]: a tree under the scratch: src of the commit (or of the worktree as it is now), the rest linked
D=/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-24b/$1; rm -rf $D; mkdir -p $D; cd /Users/danielosling/Desktop/1/st-b5-caldera-dash
for f in *(N) ; do [ $f = src ] || ln -s /Users/danielosling/Desktop/1/st-b5-caldera-dash/$f $D/$f; done
if [ -n "$2" ]; then git archive $2 src | tar -x -C $D; else cp -R src $D/src; fi
