T=/Users/danielosling/Desktop/1/st-b5-caldera-final/tools/botlab/tests
r(){ ./run.sh head p-$1.log $T/$2.js "$3"; grep -E "^FAIL|^RESULT|Error" p-$1.log | cut -c1-700; }
r leap lava-leap ""; r notch lava-notch ""; r mf mitts-flight ""; r sp60 lava-spret hz=60; r sp30 lava-spret hz=30; r a44 lava-audit "rules=44;lv=low"; r a47 lava-audit "rules=47;r47=a,c,d"; r lava lava ""
