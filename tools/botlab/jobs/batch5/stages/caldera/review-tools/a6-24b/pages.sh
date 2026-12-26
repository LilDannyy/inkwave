#!/bin/zsh
# pages.sh: every page test and dashm run of the proof, at this worktree, two at a time
H=${0:A:h}; P=$H/page.sh; L=/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-24b/log
{ printf '%s\0' "$P head pg-rolls boss-push.js caldera only=rolls" "$P head pg-default boss-push.js caldera" "$P head pg-leap30 boss-push.js caldera 'only=leap;hz=30'" "$P head pg-leap120 boss-push.js caldera 'only=leap;hz=120'" "$P mid pg-leap60-m boss-push.js caldera only=leap" "$P before pg-leap30-b boss-push.js caldera 'only=leap;hz=30'" "$P before pg-leap120-b boss-push.js caldera 'only=leap;hz=120'" "$P head pg-leapseed boss-push.js caldera 'only=leap;seed=62411'"
  for s in 1 2 3; do printf '%s\0' "SEED=$s $P head pg-wedge$s boss-wedge.js caldera"; done
  printf '%s\0' "$P head pg-wedget boss-wedge.js caldera only=turn" "$P head pg-subdash sub-dash.js caldera boss" "SEED=72101 $P head pg-trace bosslava-trace.js caldera" "SEED=72101 $P before pg-trace-b bosslava-trace.js caldera" "MODE=turf $P head pg-lavaleap lava-leap.js caldera" "MODE=turf $P head pg-flight mitts-flight.js caldera" "MODE=turf $P head pg-special mitts-special.js caldera"
  for s in 24 31 39 119; do printf '%s\0' "SUB=dash SEED=$s $H/run.sh head $H/../node/dashm.mjs > $L/dm-$s 2>&1"; done
  for s in 4 21 42; do printf '%s\0' "WEAPON=blade SUB=dash SEED=$s $H/run.sh head $H/../node/dashm.mjs > $L/dm-b$s 2>&1"; done
} | xargs -0 -P2 -n1 zsh -c
