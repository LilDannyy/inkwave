# The game in plain node (fix round A6.5)
The real Level (prop colliders included), Physics, BossNav, Match, Actor, bots, weapons, specials, boss and lava, with no browser, GPU, sound or
HUD: `match.mjs` builds what `src/main.js _buildWorldNow` / `startMatch` build and stubs only looks. About 200 MB and one core; a stepped 180 s Boss
Battle takes 10-25 s. `boss-push.js only=hook,ease` at c726edee gives the same counts here as in Electron on the Mac mini (JOB-49).

    ROOT=<repo> node --import ./hook.mjs page.mjs <page-test.js> <map> [args]     # a tools/botlab page test (Boss Battle)
    ROOT=<repo> node --import ./hook.mjs spell.mjs caldera 180                    # SEED=, ROWS=n: long spells inside the boss, frame by frame
    ROOT=<repo> node --import ./hook.mjs sweep.mjs <map> 46,60,144 [site,...]     # NP=: poses a site
    ROOT=<repo> node --import ./hook.mjs one.mjs <map> kx kz yaw ahead aside walk idle 0 40 [hz]   # one scene's trail
    ROOT=<repo> node --import ./hook.mjs cost.mjs                                 # ms a frame of the push, 8 bodies at an edge
    ROOT=<repo> node --import ./hook.mjs ins.mjs <map> <bosslava-trace logs>      # how far each traced body reached into a solid
Not a replacement for the Electron gate: no real frame loop, no HUD, no net.
