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
    SEED=n [WEAPON=mitts] ROOT=<repo> node --import ./hook.mjs deaths.mjs caldera # who dies in the lava, the body's last 100 frames
    SEED=n ROOT=<repo> node --import ./hook.mjs stuck.mjs <map>                    # bots stuck over 5 s, and whether the push had a part
    MODE=turf SEED=n [WEAPON=] [SPECIAL=] ROOT=<repo> node --import ./hook.mjs deaths2.mjs   # deaths in the lava as JSON (boss or turf), P1's leaps, lunges, zips
    SEED=n MODE=turf ROOT=<repo> node --import ./hook.mjs player.mjs              # a real PlayerController on scripted keys, 60 Mitts presses, hashed: compare two trees
    [MODE=turf] SEED=n SUB=dash [WEAPON=] [ROWS=60] ROOT=<repo> node --import ./hook.mjs dashm.mjs   # bots' dashes asked / taken, ground and air; lava deaths and the dash before each
    SEED=n ROOT=<repo> node --import ./hook.mjs dashfly.mjs                       # 3000 bodies thrown into an air dash the old check takes: who dies, what airLanding says
    [MAP=] [MODE=turf] SEED=n SUB=dash [WEAPON=] [V=1] [ROWS=60] ROOT=<repo> node --import ./hook.mjs dashq.mjs   # dashm + 938f088a's answer beside the tree's own for every ground ask, the reckoned landing against the real one, downs by the boss's attack (the line of bossHazards.js that dealt it), its health
    [CLOCK=100] [N=2000] [V=1] SEED=n ROOT=<repo> node --import ./hook.mjs dashground.mjs   # bodies made to dash at the living boss's flank and off edges
    SEED=n MODE=turf ROOT=<repo> node --import ./hook.mjs dashp.mjs               # player.mjs with 60 Dash Pellet presses
    ROOT=<repo> node --import ./hook.mjs latch2.mjs                               # BossBrain._walk itself on every refused pose of caldera; POSE=x,z: one place, every heading
    (page.mjs too takes SEED=, WEAPON= and SUB=: the whole squad's)
Not a replacement for the Electron gate: no real frame loop, no HUD, no net.
