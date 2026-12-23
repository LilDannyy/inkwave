#!/bin/bash
# n.sh <before|after> <log> <script> args...
r=$1; l=$2; shift 2
export ROOT=/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-15-review/$r TMP_DIR=/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-15-review/tmp
cd /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-15-review/tmp && node --import /Users/danielosling/Desktop/1/st-b5-caldera-crown/tools/botlab/jobs/batch5/stages/caldera/review-tools/node/hook.mjs "$@" > /Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-15-review/runs/$l 2>&1
