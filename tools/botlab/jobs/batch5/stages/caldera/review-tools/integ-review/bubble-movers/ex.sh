#!/bin/bash
S=$(cd $(dirname $0); pwd); T=/Users/danielosling/Desktop/1/st-b5-caldera-final/tools/botlab/tests
r() { $S/n.sh head ex-$1.log $T/$2 caldera "$3"; echo "== $1 $2 $3"; grep -E "^FAIL|^RESULT|exit|Error" $S/runs/ex-$1.log | cut -c1-700; }
r pocket caldera-pocket.js ""; r leap lava-leap.js ""; r stone bubble-push.js "only=stone"; r spret lava-spret.js "hz=60"; r cw bubble-push.js "only=crown,walls"
