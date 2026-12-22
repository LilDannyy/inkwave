// Shared tuning + content definitions. Every module reads from here; nothing here imports anything.

export const GAME_TITLE = 'INKWAVE';
export const GAME_SUBTITLE = 'Turf Riot';
export const VERSION = '1.0.0';

// Team ink palettes. Team 0 ("Alpha") is always the local player's team; a palette is picked per match.
export const TEAM_PALETTES = [
  { id: 'tangerine-cobalt', a: '#ff8a14', b: '#2f5bff', names: ['Tangerine', 'Cobalt'] },
  { id: 'bubblegum-mint', a: '#ff3f9e', b: '#18d48c', names: ['Bubblegum', 'Mint'] },
  { id: 'lemon-grape', a: '#f2e312', b: '#8a3cff', names: ['Lemon', 'Grape'] },
  { id: 'aqua-cherry', a: '#10d2e6', b: '#ff4150', names: ['Aqua', 'Cherry'] },
  { id: 'lime-magenta', a: '#a6f01a', b: '#e02cd8', names: ['Lime', 'Magenta'] },
];
// Used instead when settings.colorblind is on (yellow vs blue is safe for all common CVD types).
export const COLORBLIND_PALETTE = { id: 'cb-yellow-blue', a: '#ffd21a', b: '#2a52ff', names: ['Sun', 'Sea'] };

export const TEAM_NAMES = ['Alpha', 'Bravo'];

// ---- Player physics / feel (meters, seconds) ----
export const PLAYER = {
  hp: 100,
  specialChargeRate: 0.4,   // special meter points per m² of turf inked (halved again 2026-09-28: 0.8 → 0.4); special ink never charges it
  radius: 0.38,
  height: 1.45,          // kid form standing height (feet -> top of head)
  squidHeight: 0.55,
  runSpeed: 6.0,
  squidDrySpeed: 2.9,    // squid hopping on unpainted ground
  swimSpeed: 11.8,       // squid submerged in own ink
  enemyInkSpeed: 1.9,
  climbSpeed: 7.5,
  accelGround: 42,
  accelAir: 14,
  accelSwim: 60,
  jumpVel: 8.4,
  swimJumpVel: 9.4,
  gravity: 25,
  maxFall: 40,
  inkMax: 100,
  inkRefillSwim: 42,     // per second while submerged
  inkRefillKid: 9,       // per second in kid form after idle delay
  inkRefillDelay: 0.9,
  enemyInkDps: 20,       // damage/s while standing in enemy ink ...
  enemyInkDamageCap: 40, // ... never takes you below (hp - cap) from ink alone
  regenDelay: 1.3,
  regenRate: 22,
  regenRateSwim: 60,
  respawnTime: 5.5,
  // share of the special gauge you keep when splatted; the rest is lost, and what's kept carries through the respawn.
  // [b5-sprules] A special running at the time ends and the gauge restarts from this share of what was LEFT of it (its
  // gauge as the HUD showed it, less what carries on without you — specials.js splatShare), not of a full gauge (the
  // user: "gives you half back of 100% if you die during the special, not how much you currently have")
  specialKeepOnSplat: 0.5,
  spawnInvuln: 1.6,
  fallDeathY: -1.45,  // touching the sea (surface y = -1.6) splats you
  waterY: -1.6,

  // ---- handling (stream 4; see actor.js _horizontal / _integrate). Measured with tools/measure-handling.mjs.
  // ground run: S-curve accel (ease-in over the first ~1.6 m/s, ease-out over the last 28 % of top speed)
  runAccel: 70, runAccelIn: 0.5, runInKnee: 1.6, runOutKnee: 0.28, runOutMin: 0.22,
  runDecel: 58, runDecelMin: 0.4, runDecelKnee: 2.2,   // brake: strong at speed, eases into the stop (no hard corner)
  reverseDecel: 78, reverseAngle: 2.2,                  // > ~126° input change = plant-and-reverse (vector brake-through)
  turnRate: 15, turnRateSlow: 1.5,                      // velocity heading slew (rad/s); faster when slow → carve, never dip
  airAccel: 20, airDecel: 4, airMinSpeed: 4.6,
  squidAccel: 34, squidDecel: 26, squidTurn: 13,        // squid hopping on dry ground (also the swim-exit glide)
  swimAccel: 64, swimAccelIn: 0.75, swimDecel: 42, swimTurn: 11, swimOutKnee: 0.22,   // 90 % speed in 0.18 s, 1.6 m glide to a stop
  squidAirAccel: 14, squidAirDecel: 3,
  enemyInkDecel: 30, enemyInkAccel: 30,                 // wading into enemy ink: a quick but readable bog-down
  // jumping
  jumpBuffer: 0.13,       // a jump pressed this long before touching down still fires on landing
  coyoteTime: 0.12,       // ... and this long after walking off an edge
  fallGravityMul: 1.2,    // snappier descent
  apexGravityMul: 0.82,   // a hair of hang at the top of the arc (|vy| < apexBand)
  apexBand: 1.6,
  hardLandSpeed: 11.5,    // landings faster than this (falls > ~2.3 m) cost a short recovery
  hardLandSlow: 0.72, hardLandTime: 0.16,
  // character controller
  footRadius: 0.24,       // flat footprint for the ground probe (ledge hold / lips)
  stepUp: 0.35,           // curbs/lips a kid walks straight onto (body capsule is lifted by this much)
  stepDown: 0.45,         // ground stick range while grounded (ramps, steps down)
  squidStepUp: 0.24, squidBodyLift: 0.16,
  ledgeAssist: 0.35,      // falling feet this far below a ledge top still land on it (pop-up, visually smoothed)
  // facing (angular spring with a rate cap: smooth ease-in/out turns, never a snap)
  faceOmega: 20, faceMaxRate: 12.5, faceMaxAcc: 170, squidFaceOmega: 26, squidFaceMaxRate: 17, swimFaceMaxRate: 14, squidFaceMaxAcc: 260,
  aimFaceOmega: 36, aimFaceMaxRate: 24, aimFaceMaxAcc: 380,
  // wall climb
  climbAccel: 46, climbSideSpeed: 5.2, climbAttachDot: 0.5, climbDetachDot: -0.45,
  ledgePopClear: 0.42,    // apex this far above the ledge top when popping over it
  ledgePopCarry: 2.5,     // forward speed onto the ledge
  emergeDelay: 0.07,      // squid → kid before the first shot can leave the barrel (the shot is buffered, not lost)
  fireBuffer: 0.16,
};

// ---- Weapons ----
// stats.* are 0..1 display bars for the loadout screen.
export const WEAPONS = {
  shooter: {
    id: 'shooter', name: 'Spritzer', kind: 'shooter', class: 'Shooter',
    blurb: 'Rapid-fire all-rounder. Sprays a steady stream of ink blobs.',
    stats: { range: 0.5, damage: 0.45, rate: 0.85, mobility: 0.7, paint: 0.6 },
    fireInterval: 0.1, damage: 36, inkPerShot: 0.95,
    projSpeed: 34, straightTime: 0.13, range: 12.5,
    spreadGround: 5.5, spreadAir: 11,   // degrees
    impactRadius: 0.85, trailRadius: 0.44, trailEvery: 1.05,
    moveSpeedFiring: 4.6,
    special: 'zooka', specialCost: 190, sub: 'bomb',
  },
  roller: {
    id: 'roller', name: 'Swell Roller', kind: 'roller', class: 'Roller',
    blurb: 'Roll out wide stripes of turf. Flick for a crushing splash.',
    stats: { range: 0.35, damage: 0.95, rate: 0.3, mobility: 0.6, paint: 0.95 },
    // [b5-tuning] rolling is a touch faster than walking (PLAYER.runSpeed 6.0; was 4.4 — the user, 2026-10-04: "slightly
    // faster than walking speed"); the same ink per metre, so a tank rolls as far as before
    rollSpeed: 6.5, rollWidth: 1.9, rollInkPerMeter: 1.1, rollDamage: 140,
    flickInterval: 0.62, flickWindup: 0.22, flickInk: 9, flickDrops: 9,
    flickDamageNear: 125, flickDamageFar: 30, flickSpeed: 17, flickSpreadDeg: 34,
    impactRadius: 1.0,
    moveSpeedFiring: 4.4,
    special: 'kraken', specialCost: 170, sub: 'sticky',
  },
  charger: {
    id: 'charger', name: 'Glint Charger', kind: 'charger', class: 'Charger',
    blurb: 'Hold to charge, release for a long piercing line. Full charge splats.',
    stats: { range: 1.0, damage: 1.0, rate: 0.25, mobility: 0.35, paint: 0.45 },
    chargeTime: 1.0, rangeMin: 11, rangeMax: 27, damageMin: 40, damageMax: 160,
    inkFull: 18, lineSplatEvery: 1.2, lineRadius: 0.55, impactRadius: 1.2,
    moveSpeedFiring: 1.8,
    // [b5-tuning] aim assist (player.js; controller, and the mouse when opted in) on this weapon, × every other weapon's:
    // stick = how much the look slows near a target, pull = the share of its motion carried, cone = how wide a window
    // engages it. The user, 2026-10-04: "reduce charger's aim assist lock on" — a one-shot splat needs the aim to be yours
    assist: { stick: 0.5, pull: 0.4, cone: 0.75 },
    special: 'sonar', specialCost: 180, sub: 'mine',
  },
  blaster: {
    id: 'blaster', name: 'Popper Blaster', kind: 'blaster', class: 'Blaster',
    blurb: 'Slow shots that burst mid-air. Direct hits splat instantly.',
    stats: { range: 0.55, damage: 0.9, rate: 0.3, mobility: 0.6, paint: 0.5 },
    fireInterval: 0.78, directDamage: 125, splashDamageMax: 70, splashDamageMin: 30,
    splashRadius: 2.6, inkPerShot: 9, projSpeed: 23, range: 10.5,
    impactRadius: 1.5, burstRadius: 1.9,
    moveSpeedFiring: 4.0,
    special: 'jetpack', specialCost: 180, sub: 'burst',
  },
  // `anim` = the pose family the character animates with (kind otherwise)
  bucket: {
    id: 'bucket', name: 'Bilge Bucket', kind: 'bucket', class: 'Bucket', anim: 'blaster',
    blurb: 'Hurl a wave of ink in an arc: aim higher to throw farther, lob it over cover. Full damage at any distance; two hits splat.',
    stats: { range: 0.5, damage: 0.8, rate: 0.35, mobility: 0.6, paint: 0.7 },
    fireInterval: 0.6, windup: 0.12, inkPerShot: 6,
    throwSpeed: 15.5, lob: 0.3, blobs: 5, gravity: 20, drag: 0.25, reach: 9.5,
    damage: 55, impactRadius: 1.05,       // no distance falloff; only targets below you take less (belowFalloff per m, capped)
    belowFalloff: 0.12, belowFalloffMax: 0.35,
    moveSpeedFiring: 4.2,
    special: 'blower', specialCost: 180, sub: 'sprinkler',
  },
  spinner: {
    id: 'spinner', name: 'Squall Spinner', kind: 'spinner', class: 'Spinner', anim: 'charger',
    blurb: 'Spin up, then unleash a stream of ink. A full spin reaches farthest and fires longest.',
    stats: { range: 0.88, damage: 0.55, rate: 1.0, mobility: 0.4, paint: 0.7 },
    chargeTime: 1.0, inkFull: 24, burstMin: 0.35, burstMax: 1.8, fireInterval: 0.05,
    damage: 26, speedMin: 25, speedMax: 40, straightMin: 0.09, straightMax: 0.24, rangeMin: 10, rangeMax: 21,
    spreadGround: 2.8, spreadAir: 6, impactRadius: 0.72, trailRadius: 0.38, trailEvery: 1.25,
    moveSpeedCharging: 3.3, moveSpeedFiring: 3.0,
    special: 'crab', specialCost: 200, sub: 'curtain',
  },
  twins: {
    id: 'twins', name: 'Twinfire Pistols', kind: 'twins', class: 'Pistols', anim: 'shooter',
    blurb: 'Paired pistols. Jump while firing to dodge-roll; stand still after a roll for rapid, longer-range fire. Walking returns to dual mode.',
    stats: { range: 0.4, damage: 0.4, rate: 0.95, mobility: 0.9, paint: 0.55 },
    fireInterval: 0.085, damage: 30, inkPerShot: 0.85, projSpeed: 31, straightTime: 0.11, range: 11,
    spreadGround: 6, spreadAir: 11, impactRadius: 0.78, trailRadius: 0.4, trailEvery: 1.1,
    moveSpeedFiring: 5.2,
    rollDist: 3.4, rollTime: 0.3, rollInk: 7, rollCharges: 2, rollLockout: 2.6, rollReset: 1.4,
    turretInterval: 0.058, turretSpread: 1.6, turretProjSpeed: 36, turretStraight: 0.16, turretRange: 13.5,
    special: 'bubbler', specialCost: 180, sub: 'seeker',
  },
  brush: {
    id: 'brush', name: 'Swish Brush', kind: 'brush', class: 'Brush', anim: 'roller',
    blurb: 'Dash along the ground leaving a thin trail, or swipe side to side to flick a spray of small globs.',
    stats: { range: 0.2, damage: 0.35, rate: 1.0, mobility: 1.0, paint: 0.5 },
    brushSpeed: 7.4, brushWidth: 0.95, brushInkPerMeter: 0.32, brushDamage: 30, brushHitCd: 0.35,
    swipeInterval: 0.16, swipeInk: 2.2, swipeDrops: 5, swipeSpeed: 12.5, swipeSpreadDeg: 40,
    swipeDamageNear: 26, swipeDamageFar: 12, impactRadius: 0.7,
    moveSpeedFiring: 5.8,
    special: 'stamp', specialCost: 170, sub: 'mist',
  },
  // ---- kit weapons: each kind lives in src/game/kits/<kind>.js (registered in kits/registry.js); the numbers here are its tuning
  brolly: {
    id: 'brolly', name: 'Canopy Brolly', kind: 'brolly', class: 'Brolly', anim: 'shooter',
    blurb: 'A shotgun spray of ink pellets. Hold to open the canopy: a shield for you and your team. Keep holding to launch it as a rolling wall.',
    stats: { range: 0.35, damage: 0.7, rate: 0.5, mobility: 0.6, paint: 0.55 },
    range: 7,
    // pellets: a narrow cone of `pellets` per shot; each does pelletDamage out to falloffStart (m), easing to
    // pelletDamageFar at falloffEnd — a near-full blast (10–11 pellets) is 80–88, so two shots splat up close
    fireInterval: 0.45, inkPerShot: 5.5, pellets: 11, pelletDamage: 8, pelletDamageFar: 2.5, falloffStart: 2.8, falloffEnd: 6.5,
    projSpeed: 25, straightTime: 0.1, pelletGrav: 30, pelletDrag: 2, pelletLife: 0.6, pelletSize: 0.1, pelletPaint: 0.5,
    spreadDeg: 8, spreadAir: 10,
    moveSpeedFiring: 4.6, moveSpeedShield: 3.1,
    // canopy (kits/brolly.js): hold after the shot to open it; kept open launchHold s it launches as a sliding wall.
    // It blocks enemy shots / beams / ink, soaks bomb blasts, breaks at 0 hp and regrows regrowTime s after a break
    // or a launch; a damaged canopy mends at canopyRegen hp/s once folded and untouched for canopyRegenDelay s
    canopyHp: 450, openDelay: 0.12, openTime: 0.14, closeTime: 0.1, launchHold: 0.9, regrowTime: 5,
    canopyRegen: 60, canopyRegenDelay: 2,
    launchSpeed: 2.6, launchLife: 6, launchPaint: 0.8,
    special: 'bubbler', specialCost: 180, sub: 'tracer',
  },
  bow: {
    id: 'bow', name: 'Tideline Bow', kind: 'bow', class: 'Bow', anim: 'charger',
    blurb: 'Draw to fill two rings, then loose three arrows at once: a fan before full draw, three side by side at full draw, raining a band of ink as they fly. Past the first ring the arrows stick where they land and burst.',
    stats: { range: 0.85, damage: 0.6, rate: 0.45, mobility: 0.5, paint: 0.6 },
    // (kits/bow.js) draw time to full; ring 1 is this share of it. Charge < ring1 = a tap: short, weak, no lodge
    chargeTime: 1.0, ring1: 0.45,
    inkFull: 16, inkMin: 0.15,                              // ink per shot = inkFull × max(inkMin, charge)
    range: 25,                                              // full-draw reach where a level shot lands (aim assist, bots, reticle)
    flightTap: [5, 7.5], flightRing: [12.5, 16.5], flightFull: 21,   // straight flight per tier (m), then the arrow dives
    speedTap: 32, speedRing: [42, 48], speedFull: 58,       // arrow speed (m/s): fast, with a light arc
    straight: 0.05, grav: 6, diveGrav: 140, diveDrag: 6,    // past its flight an arrow noses down into the ground (~3-4 m)
    damageTap: [14, 20], damageRing: [30, 38], damageFull: 35,   // direct hit, centre arrow
    // side arrows. Full draw: 35 each, all three to splat (Splatoon's Tri-Stringer) — 2026-10-02, with the arrows
    // parallel (was 55 + 45: centre + side splatted, the 4.5° fan keeping that to ~12 m; parallel it'd be any range)
    sideMul: 0.8, sideFull: 35,
    // degrees between neighbouring arrows; full draw: parallel arrows fanGap m apart (Splatoon 3's Tri-Stringer: 8° / 8° /
    // 0°, 0.4 apart — side by side on the ground, one over another in the air). 2026-10-02 (was 8 / 6 / 4.5°)
    fanTap: 8, fanRing: 8, fanFull: 0, fanGap: 0.4,
    fuseRing: 0.7, fuseFull: 0.55,                          // lodged arrow → burst (s)
    burstRadius: [1.35, 1.8], burstInner: 0.6,              // [ring, full] (m); full damage inside burstInner
    // full draw 30 (Splatoon's explosion; was 45): the parallel arrows lodge side by side and burst together, so three
    // at 45 stacked to 135 — a near miss splatted on its own; at 30 they make 90, and two arrows + one burst splat
    burstDamage: [30, 30], burstEdge: [12, 15],
    burstPaint: [0.75, 0.9],                                // a lodged arrow's burst ink [ring, full] (m; was 1.2 / 1.55)
    // ink (kits/bow.js), 2026-10-02 (the user: "the bow needs to cover ink a bit better … an uninterrupted straight line";
    // modelled on the Tri-Stringer's data, 1 unit ≈ 1 m): FALLING SPRAY — each arrow lets fall up to dropMax droplets, the
    // first dropFirst m in front of the archer, then one every dropEvery m; radius dropRadius (dropFeet: the centre
    // arrow's first, at your feet), stretched along the flight dropLen × in length when it falls from under dropLow m,
    // easing to round at dropHigh m. The three arrows' droplets are staggered a third of the spacing apart, so a full
    // draw's parallel arrows lay one unbroken band. dropScale scales a droplet's radius and spacing together (the band
    // narrows, never breaks; the spacing never under dropGapMin m — a tap's tiny droplets make a dotted line — and the
    // reach of dropMax × dropEvery stays); dropRing / dropTap on top of it for ring 1 / a tap. LANDING — the patch where
    // an arrow lands: landWidth wide (tap / ring 1; landWidthFull at full draw; landTap × for a tap), on a floor
    // stretched landLenFlat × in length skimming in under landFlat°, easing to landLenSteep × past landSteep°. Replaces
    // the drip trail (trailEvery 1.1 m, 0.3 m stretched ×2 under the centre arrow; a 0.32 m dot every 4.4 m under each
    // side one), paintTap 0.55 and paintStick 0.42 (tools/botlab/tests/bow-paint.js)
    dropEvery: 10, dropFirst: 1.25, dropMax: 5, dropRadius: 1.39, dropFeet: 1.683, dropLen: 2.7, dropLow: 3, dropHigh: 10,
    // The balance pass (botlab Turf War, the roster mirrored): the Tri-Stringer's own sizes (dropScale 1, landings 2.5 /
    // 3.0, the old bursts) painted ~2.4× the roster median a minute; these land it at ~0.9× — a band ~1.25 m wide
    // (droplets at 35 % of the Tri-Stringer's radius and spacing), landings at 80 %, smaller bursts
    dropScale: 0.35, dropRing: 0.85, dropTap: 0.5, dropGapMin: 2.5,
    landWidth: 2.0, landWidthFull: 2.4, landTap: 0.4, landLenFlat: 2.4, landLenSteep: 1.4, landFlat: 10, landSteep: 35,
    airDraw: 1 / 3,                                         // the draw's speed while airborne (× ; Splatoon: 3× as long)
    inkRecoveryDelay: 0.33,                                 // s after a shot with no ink refill at all, any form (actor.js)
    cooldown: 0.22, moveSpeedDrawing: 2.6, moveSpeedFiring: 4.2,
    special: 'strike', specialCost: 190, sub: 'waddle',
  },
  blade: {
    id: 'blade', name: 'Brine Cutlass', kind: 'blade', class: 'Cutlass', anim: 'blade',
    blurb: 'Tap for quick slashes that fling a crescent of ink. Hold to charge an overhead cut that sends a long ink wave. The blade itself hits hard: a charged cut splats in one hit.',
    stats: { range: 0.35, damage: 0.85, rate: 0.75, mobility: 0.85, paint: 0.55 },
    // (kits/blade.js; pose family HOLD.blade in character.js) range = the quick cut's droplet reach (aim assist, bots)
    range: 6.5, projSpeed: 17,
    // quick cut: alternating horizontal slashes, a crescent of droplets (one hit per victim per cut) + the blade itself
    tapInterval: 0.27, tapInk: 3.2, tapDrops: 7, tapSpreadDeg: 66, tapSpeed: 17.5, tapStraight: 0.07,
    tapDamageNear: 40, tapDamageFar: 20, tapDropRadius: 0.64, tapMelee: 35,
    // charged cut: hold past the swing to charge; release at full → overhead cut + lunge + a straight ink wave
    chargeDelay: 0.14, chargeTime: 0.62, chargeStore: 1.0, heavyInk: 9, heavyInterval: 0.46,
    heavyMelee: 130, lungeDist: 1.05, lungeTime: 0.13, strokeRadius: 0.6,
    waveDamage: 70, waveDamageFar: 50, waveSpeed: 26, waveRange: 12, waveWidth: 0.7, waveHeight: 1.7,
    wavePaintEvery: 0.7, wavePaintRadius: 0.62, waveEndRadius: 1.05,
    // the blade's own hitbox: an arc in front of the kid, `reach` m (plus the victim's body radius)
    reach: 1.5, meleeArcDeg: 150, heavyArcDeg: 110,
    moveSpeedFiring: 5.6, moveSpeedCharging: 4.4,
    special: 'zipcaster', specialCost: 180, sub: 'shaker',
  },
  mitts: {
    id: 'mitts', name: 'Sponge Mitts', kind: 'mitts', class: 'Mitts', anim: 'shooter',
    blurb: 'Punch out ink fists that burst a few metres ahead — with your gloves up, the sponge soaks part of any hit from the front. Hold fire and press jump to charge a long leap that splashes where you land, and sticks you to walls (holding on drains ink).',
    stats: { range: 0.3, damage: 0.75, rate: 0.9, mobility: 0.9, paint: 0.5 },
    range: 5.3,              // reach for bots / aim assist: the fist's flight + its burst
    // punches: alternating gloves; each throws an ink fist that flies fistRange and bursts (or bursts on what it hits)
    punchInterval: 0.12, inkPerPunch: 1.6, punchSpread: 2.5,   // three fists splat: ≈ 0.24 s + the flight
    fistSpeed: 28, fistRange: 4.6, fistSize: 0.2,
    // sponge guard: while punching (and a beat after), a hit from within guardArc° of where you face takes × guardArmor
    guardArmor: 0.5, guardArc: 70, guardAfter: 0.25,
    botApproach: 1,          // bots: swim / weave / punch their way in (kits/mitts.js botTactics); 0 = the plain melee walk (A/B tests)
    punchDamage: 38,         // direct: three fists splat
    splashRadius: 1.4, splashMax: 22, splashMin: 10, fistPaint: 0.95,
    moveSpeedFiring: 5.4,
    // charged leap: hold fire, press jump (hold to charge, release to leap along the aim; aim higher = higher arc)
    leapChargeTime: 0.45, leapInkMin: 9, leapInkMax: 15, moveSpeedCharging: 1.1,
    leapArmor: 0.35, leapArmorGrace: 0.15,  // damage taken × leapArmor while in the air on a leap (and for leapArmorGrace s after landing)
    leapSpeedMin: 10.9, leapSpeedMax: 18.6,   // launch speed at 0 / full charge (≈ 4.5 m / 13 m on flat ground)
    leapAngle: 40, leapAngleMin: 18, leapAngleMax: 60, leapPitchK: 0.55, leapVyMax: 13,
    landRadius: 2.8, landDamageMax: 100, landDamageMin: 35, landPaint: 2.5,   // a dead-centre landing splats
    landInvuln: 0.5,         // s untouchable after a leap lands (ground or wall): the spawn-protection flicker shows it
    gloveRadius: 1.1, gloveDamage: 40,   // the gloves themselves: anyone the kid lands on (within gloveRadius + their body) takes this on top of the splash
    // wall cling (a leap into a wall sticks there): drains ink; jump or an empty tank lets go
    clingDrain: 8,
    special: 'slam', specialCost: 180, sub: 'boomerang',
  },
  // ---- upstream's arsenal (retired from the roster — see WEAPON_ORDER; dualies ≈ twins, slosher ≈ bucket, splatling ≈ spinner)
  dualies: {
    id: 'dualies', name: 'Twinfin Dualies', kind: 'dualies', class: 'Dualies', sub: 'bomb',
    blurb: 'Twin pistols, alternating fire. Jump while firing to dodge-roll, then plant and unload.',
    stats: { range: 0.42, damage: 0.4, rate: 0.95, mobility: 0.95, paint: 0.55 },
    fireInterval: 0.083, damage: 30, inkPerShot: 0.85,        // hands alternate: 12 shots/s, 4 hits to splat
    projSpeed: 32, straightTime: 0.11, range: 11,
    spreadGround: 6.5, spreadAir: 12, spreadFirst: 0.5, bloomPerShot: 0.25, spreadLock: 2.2,
    impactRadius: 0.75, trailRadius: 0.38, trailEvery: 1.15,
    moveSpeedFiring: 5.0,
    rollInk: 7, rollTime: 0.3, rollDist: 2.8, rolls: 2, lockTime: 0.5, lockInterval: 0.07,   // dodge roll → locked turret
    special: 'slam', specialCost: 180,
  },
  slosher: {
    id: 'slosher', name: 'Tidebucket Slosher', kind: 'slosher', class: 'Slosher', sub: 'bomb',
    blurb: 'Heaves a heavy wave of ink in an arc: over cover, up ledges, a thick stripe where it lands.',
    stats: { range: 0.58, damage: 0.8, rate: 0.4, mobility: 0.6, paint: 0.78 },
    fireInterval: 0.62, windup: 0.13, inkPerShot: 7.5,
    projSpeed: 15, grav: 22, range: 9.5, drops: 8,
    damageHead: 70, damageTail: 34, splashRadius: 1.1, splashDamage: 26,
    impactRadius: 1.05, trailRadius: 0.5, trailEvery: 1.4,
    moveSpeedFiring: 4.2,
    special: 'slam', specialCost: 175,
  },
  splatling: {
    id: 'splatling', name: 'Gyre Splatling', kind: 'splatling', class: 'Splatling', sub: 'bomb',
    blurb: 'Hold to spin up, release for a long high-speed stream. The more charge, the longer it lasts.',
    stats: { range: 0.78, damage: 0.55, rate: 1.0, mobility: 0.38, paint: 0.7 },
    chargeTime: 0.85, burstMin: 0.3, burstMax: 1.7, fireInterval: 0.066, damage: 28, inkPerShot: 0.6,
    projSpeed: 40, straightTime: 0.16, range: 15,
    spreadGround: 3.2, spreadAir: 7, spreadFirst: 0.6, bloomPerShot: 0.05,
    impactRadius: 0.8, trailRadius: 0.42, trailEvery: 1.2,
    moveSpeedCharging: 2.4, moveSpeedFiring: 3.4,
    special: 'storm', specialCost: 195,
  },
};
// the roster (upstream's dualies / splatling / slosher were A/B-tested against ours and retired: twins, spinner and
// bucket kept, wearing upstream's reticles + spin-up feedback — the defs above stay for old saves and the HUD kinds)
export const WEAPON_ORDER = ['shooter', 'twins', 'brolly', 'blaster', 'spinner', 'charger', 'bow', 'roller', 'brush', 'blade', 'mitts', 'bucket'];
// retired weapon → the one that replaced it (saved loadouts, links)
export const WEAPON_SUCCESSOR = { dualies: 'twins', splatling: 'spinner', slosher: 'bucket' };
// effective reach (m) for aim assist, the in-range reticle and bots
export function weaponRange(w) {
  switch (w.kind) {
    case 'charger': case 'spinner': return w.rangeMax;
    case 'roller': return 6;
    case 'brush': return 5;
    case 'bucket': return w.reach;
    default: return w.range || 12;
  }
}

// Sub weapons. Each weapon has a default (`sub` on the weapon); the loadout can swap it for any of these.
export const SUBS = {
  bomb: {
    id: 'bomb', name: 'Splat Bomb', kind: 'bomb', blurb: 'Bounces, arms when it lands, then bursts. Splats anyone close.',
    inkCost: 70, throwSpeed: 13.5, fuse: 0.95, radius: 3.1, damageMax: 180, damageMin: 35, paintRadius: 2.7,
  },
  sticky: {
    id: 'sticky', name: 'Cling Charge', kind: 'sticky', blurb: 'Sticks to whatever it hits (floors, walls, ceilings) and blows after a moment with a wide blast.',
    inkCost: 70, throwSpeed: 13.5, fuse: 2.4, radius: 4.0, damageMax: 180, damageMin: 35, paintRadius: 3.3,
  },
  burst: {
    id: 'burst', name: 'Pop Pellet', kind: 'burst', blurb: 'Pops on impact. Cheap enough to throw twice: two direct hits or three near misses splat.',
    inkCost: 40, throwSpeed: 16, radius: 2.1, directDamage: 60, splashDamage: 35, paintRadius: 1.8,
  },
  seeker: {
    id: 'seeker', name: 'Skitter Bomb', kind: 'seeker', blurb: 'Scuttles after the nearest foe, laying a swimmable ink trail, and bursts a moment after it reaches them. It turns wide: sidestep it late, or pop it with a shot.',   // [b5-deploy] (… or pop it with a shot: deployables.js)
    // turnRate: rad/s (1.75 ≈ 100°/s: a ~3.6 m turning circle at full speed; was 5); commitDist: dashes straight (no
    // steering) once this close and lined up; creep: how much it slows turning onto a slow / standing target.
    // speed 6.3 (was 7): only just faster than a run (6), so a foe who sidesteps and keeps running gets away instead
    // of being run down from behind; one who stands, walks or shoots while strafing is still caught
    // delay: on reaching its foe (or running out) it stops and winds up for this long — swelling, blinking, its own
    // alarm — before it bursts, so a foe who reacts can still get out of the blast (2026-10-01: "a short delay explosion
    // for skitter / waddle / mine bombs"; the same windup on all three)
    inkCost: 65, throwSpeed: 9, speed: 6.3, seekRange: 15, life: 4.5, trailRadius: 0.6, triggerDist: 1.2, turnRate: 1.75, commitDist: 2.5, creep: 0.6,
    delay: 0.45, radius: 2.8, damageMax: 180, damageMin: 35, paintRadius: 2.4,
    // [b5-deploy] on the ground (running or winding up) enemy fire pops it — harmlessly, no blast. 60: two shots of most guns
    // (the Spritzer's 36, the Twinfin Dualies' / Twinfire Pistols' 30, the Bilge Bucket's 55; three of the Gyre Splatling's /
    // Squall Spinner's quick 28 / 26),
    // one full charger beam, one bomb's blast (60), a roller's drum — a few shots, not one (the Waddle has 30)
    hp: 60,
  },
  scan: {
    id: 'scan', name: 'Echo Orb', kind: 'scan', blurb: 'Bursts into a sensing cloud. Foes it touches are tracked for your whole team. No damage.',
    inkCost: 55, throwSpeed: 14, fuse: 1.1, radius: 4.2, cloudTime: 0.9, trackTime: 8,
  },
  curtain: {
    id: 'curtain', name: 'Drip Curtain', kind: 'curtain', blurb: 'Drops a wall of falling ink that stops enemy players and shots. It fades over time, faster when shot: the meter on top shows what\'s left.',
    // (its ink — hp — shows on a meter along its top, both sides, for everyone: src/game/subs.js _curtainMeter)
    inkCost: 55, throwSpeed: 9, width: 3.4, height: 2.7, hp: 170, decay: 19, shotMul: 0.5,
  },
  sprinkler: {
    id: 'sprinkler', name: 'Twirl Sprinkler', kind: 'sprinkler', blurb: 'A long throw that sticks to any surface with a splat of ink, then sprays ink around it in pulses, until it is shot or you get splatted.',
    // sprayRadius: the outer edge of its ink (m). 2026-10-01 ("make the sprinkler work further away"): 3.2 → 5.5 — each
    // drop's launch speed is solved for a landing distance picked evenly over the disc's AREA (0.5 m … sprayRadius − 0.75,
    // the drop's own splat reaching the rest), so the far ring gets as much ink per m² as the middle instead of
    // thinning out; drops 6 → 7 a pulse (+17 % ink a second for ~3× the area); dropDamage unchanged
    // 2026-10-02 ("let you throw the sprinkler further and applies an ink patch on landing"): throwSpeed 12 → 15.8, a
    // flat throw (aim level) carries ~1.47× as far (6.7 → 9.8 m; the Pop Pellet's 16, ~10 m, stays the longest); where it
    // sticks it splats an ink patch of landPaint m (subs.js _patch: on the floor, wall or ceiling it lands on)
    // [b5-deploy] hp 70 → 100 (Splatoon's Sprinkler): enemy fire of every kind wears it down (src/game/deployables.js)
    inkCost: 60, throwSpeed: 15.8, landPaint: 1.7, hp: 100, pulse: 0.3, drops: 7, sprayRadius: 5.5, sprayFade: 12, dropDamage: 8,
  },
  mine: {
    id: 'mine', name: 'Lurk Mine', kind: 'mine', blurb: 'Planted at your feet, invisible to the other team. Foes who come close set it off: it pops up and blows a moment later, hitting and tracking them. Two at a time.',
    // 2026-10-01: invisible to the enemy at all times (no mesh, shadow or map mark), a translucent ghost to its own team;
    // tripped, it pops up for everyone and blows `delay` s later (0.35 → 0.45: the same windup as the Skitter / Waddle)
    inkCost: 55, placed: true, max: 2, triggerRadius: 2.1, armTime: 0.9, delay: 0.45, radius: 2.6, damage: 45, trackTime: 8, paintRadius: 2.0,
  },
  beacon: {
    id: 'beacon', name: 'Hop Beacon', kind: 'beacon', blurb: 'A super-jump point for your team. Place up to three; each takes two jumps (its lights show what\'s left). Foes can shoot it down.',   // [b5-deploy] (… Foes can shoot it down.)
    // sonar: a ring pulse every `sonar` s from it (ground + air; its team's to see — the other team's faint); the jumps
    // left show as lights over it (and on the jump map's pins)
    // [b5-deploy] hp 50 → 120 (Splatoon's Squid Beakon): enemy fire of every kind wears it down (src/game/deployables.js)
    inkCost: 70, placed: true, max: 3, uses: 2, hp: 120, sonar: 1.75,
  },
  mist: {
    id: 'mist', name: 'Murk Bomb', kind: 'mist', blurb: 'Releases a poison mist that slows foes and drains their ink. A direct hit keeps them poisoned until the mist fades.',
    inkCost: 60, throwSpeed: 13.5, fuse: 1.0, radius: 3.3, mistTime: 4.5, slow: 0.55, inkDrain: 12,
  },
  // ---- kit subs: each kind lives in src/game/kits/<kind>.js
  shaker: {
    id: 'shaker', name: 'Shaker Bomb', kind: 'shaker', blurb: 'Hold to shake it up (mash jump, keep moving): up to three blasts that hop it forward.',
    inkCost: 60, throwSpeed: 13,
    // charge (0..1; 2 blasts at ½, 3 at full): plain holding fills it in chargeTime; running adds up to moveBoost × that
    // rate; each jump press adds jumpBoost, each stick / mouse waggle shakeBoost; never faster than maxRate per second
    chargeTime: 2.7, moveBoost: 0.9, jumpBoost: 0.075, shakeBoost: 0.05, maxRate: 1.6,
    fuse: 0.5, gap: 0.42, hopSpeed: 4.2, hopUp: 4.6,          // first landing → first blast, blast → blast, each blast's hop
    radius: 2.3, damageMax: 110, damageMin: 30, paintRadius: 2.0, // per blast: a smaller Splat Bomb
    trailEvery: 0.38, trailRadius: 0.3,                       // thin ink trail sprayed while it travels
  },
  waddle: {
    id: 'waddle', name: 'Waddle Bomb', kind: 'waddle', blurb: 'Waddles after foes it senses near where it lands, noisily, and bursts a moment after it reaches one. Blows up where it lands if nobody is near.',
    inkCost: 65, throwSpeed: 12,
    senseRadius: 7.5, senseUp: 4, fuse: 1.1,                  // sensing circle on landing; nobody inside → blows after fuse
    speed: 4.0, turnRate: 8, life: 9, maxTravel: 26, triggerDist: 1.2,   // tracks its foe (nav paths, hops up steps)
    delay: 0.45,                                              // reached its foe (or gave up): stops and winds up this long
    radius: 3.0, damageMax: 180, damageMin: 35, paintRadius: 2.6, hp: 30,  // Splat Bomb blast; shoot-able (30 hp)
  },
  torpedo: {
    id: 'torpedo', name: 'Tide Torpedo', kind: 'torpedo', blurb: 'Locks onto a foe in mid-air, then darts at them and bursts into droplets. One out at a time.',
    inkCost: 65, throwSpeed: 13.5, feetPaint: 1.25,
    // flight → lock (a foe within lockRange, in sight, after armTime) → unfold (hovers) → launch (swims at them, homing)
    armTime: 0.12, lockRange: 6.5, flyLife: 2.5, unfoldTime: 0.5, launchSpeed0: 2.2, launchSpeed: 9.5, launchAccel: 8, turnRate: 1.9, launchLife: 2.8,
    hp: 20,                                                        // shot down by 20 damage (any form)
    radius: 2.4, coreRadius: 1.2, damageMax: 60, damageMin: 35,     // the burst (both forms): 60 up close, 35 at the rim
    paintRadius: 3.6, fallbackPaint: 1.5,                           // locked burst paints a bit more than a Cling Charge (3.3)
    drops: 10, dropDamage: 12, dropHits: 3, dropPaint: 0.65,        // locked burst only: 60 + 3 × 12 = 96 max
  },
  tracer: {
    id: 'tracer', name: 'Tracer Bolt', kind: 'tracer', blurb: 'A fast bolt fired straight at your crosshair that ricochets and skims, puddling ink on every bounce. Hits and its trail mark foes for your team.',
    // (kits/tracer.js) 2026-10-02: it flies straight at the point under the crosshair (was pitchDown 9° below that line)
    inkCost: 40, speed: 40, range: 32, floorExit: 0.3, maxBounces: 12, size: 0.16,
    puddleRadius: 1.35, directDamage: 35, directMark: 9, trailLife: 1.0, trailRadius: 0.42, trailDamage: 22, trailMark: 3,
  },
  boomerang: {
    id: 'boomerang', name: 'Whirl Boomerang', kind: 'boomerang', blurb: 'Spins out, hovers and shreds, whirls back round you, then bursts. Hit a foe and it bursts on them like a Splat Bomb. One out at a time.',
    inkCost: 60, throwSpeed: 16,           // throwSpeed: only the bots' lob maths read it (the throw itself is flat)
    range: 9, outTime: 0.6,                // flat along the aim, easing to a stop ~9 m out (stops early at a wall)
    hover: 1.75, hoverRadius: 1.35, tickRate: 8, tickDamage: 9, hoverPaint: 1.0,   // shreds ≈ 72 dmg/s around it
    returnSpeed: 17, orbit: 2.5, orbitRadius: 1.5, orbitSpin: 7, orbitDamage: 6, orbitHitCd: 0.3,
    radius: 2.4, damageMax: 100, damageMin: 30, paintRadius: 2.2,                 // the burst beside you at the end
    contact: 0.3, hitFuse: 0.6, hitRadius: 3.1, hitDamageMax: 180, hitDamageMin: 35, hitPaintRadius: 2.7,   // hit a foe in flight: Splat Bomb
  },
  // ---- [b5-subscaf] batch 5's four kit subs (tools/botlab/jobs/batch5/subs/SPEC.md §A–D, DECISIONS.md). Each kind lives in
  // src/game/kits/<kind>.js, a stub until its builder lands it (using one says "Can't use"). The numbers are the spec's
  // tables (A2, B2, C2, D2); each builder owns its entry from here. pad*: metres added to G.level.spawnBarrier.
  glide: {
    id: 'glide', name: 'Glide Bomb', kind: 'glide', blurb: 'Slides straight along the floor, inking a lane and bouncing off walls, then blows when its fuse runs out. Hold to cook it: a shorter slide and a bigger blast.',
    inkCost: 65, speed0: 10, decel: 3.0, minSpeed: 1.2, fuse: 2.4, cookGrace: 0.15, cookMax: 1.8, overHold: 1.0,
    radius: 2.2, radiusMax: 3.2, damageMax: 180, damageMin: 35, paintRadius: 1.8, paintRadiusMax: 2.8, devDamage: 40, devDamageMax: 60,   // uncooked → full cook (linear in cook / cookMax)
    trailEvery: 0.35, trailRadius: 0.55, bodyRadius: 0.28, hitR: 0.22, hitH: 0.24, hp: 40,
    restitution: 0.8, scrape: 0.92, playerE: 0.5, playerKeep: 0.6, step: 1 / 60,
  },
  sentry: {
    id: 'sentry', name: 'Scrap Sentry', kind: 'sentry', blurb: 'A turret built from junk. Set it down and for 15 s it shoots foes it can see with a little ink gun, until it\'s shot down. One at a time.',
    inkCost: 65, placed: true, max: 1, spacing: 4.0, padPlace: 4, padTarget: 1,
    hp: 120, setup: 0.6, life: 15, range: 11, lock: 0.4, burst: 3, burstGap: 0.11, burstPause: 0.5, damage: 22,
    speed: 30, straight: 0.12, spread: 4.5, turnYaw: 4, turnPitch: 3, fireCone: 6, eyeH: 0.55, muzzleH: 0.5, hitR: 0.32, hitH: 0.72,
  },
  bobber: {
    id: 'bobber', name: 'Chain Bobber', kind: 'bobber', blurb: 'A floating bomb that tethers to your others close by. Your team\'s shots set the chain off; foes\' shots disarm it. The longer the chain, the bigger every blast. Throw as many as you like.',
    inkCost: 40, throwSpeed: 12, floatH: 1.0, wallOut: 0.45, floatMin: 0.6, floatMax: 2.2, deployTime: 0.35,
    linkRange: 5.0, linkSnap: 5.5, maxTethers: 3, hopDelay: 0.07, hp: 25, life: 30, hitR: 0.2, maxPerPlayer: 24, padNoDeploy: 2,
    // the blast by chain size N (index N − 1; every bobber of a chain blows at that size): C2 for 1–4; DECISIONS.md 20 grows
    // the radius on to 8 links (+0.2 m each, 3.8 m) with the centre damage held at 180, and stops there. Past an array's end
    // its last value holds (DECISIONS.md doesn't give min damage, paint or device damage past 4: the bobber builder's call)
    // [b5-subs] the builder's call: past 4 the edge damage (35), the paint (2.5: a big chain covers more ground already —
    // every bobber paints) and the device damage (60) hold; only the radius (and its lethal core) grows
    chainRadius: [1.8, 2.2, 2.6, 3.0, 3.2, 3.4, 3.6, 3.8], chainDamageMax: [60, 95, 140, 180], chainDamageMin: [25, 30, 35, 35],
    chainPaint: [1.3, 1.7, 2.1, 2.5], chainDevDamage: [25, 35, 45, 60],
    // [b5-subs] disarmed: it sags this long, then pops; a chain's explosions share ≤ particleCap particles (C4.1); drawn to
    // drawDist m from the camera; the bots' danger discs: ≤ dangerCap in all, armed while a foe known within armRange m
    // has a line to one of the chain (C7)
    sagTime: 0.4, particleCap: 400, drawDist: 60, dangerCap: 48, armRange: 20,
    dangerCore: 0,   // [b5-subs] (fix round 1, an A/B knob for the lead, off: 1 = foes' bots treat an armed chain's lethal core, not R + 0.3, as its danger)
    dangerHear: 0,   // [b5-int3] (an A/B knob for the lead, off: m — foes' bots notice an armed chain within this, else only in front of them with a clear line; 0 = within 5 m whatever way they face, as a beeping bomb)
  },
  dash: {
    id: 'dash', name: 'Dash Pellet', kind: 'dash', blurb: 'Pops under your feet and blasts you a few metres the way you\'re steering, on the ground or in the air. Its blast hits anyone you leave behind.',
    inkCost: 55, dashDist: 4.5, airDashDist: 3.5, dashTime: 0.22, endSpeed: 7, airVyMin: -1.5, airVyMax: 1.0, airGravMul: 0.3,
    radius: 2.2, damageMax: 50, damageMin: 25, paintRadius: 2.0, devDamage: 25, substep: 0.2, streakEvery: 0.6, streakRadius: 0.45, airDashes: 1,
  },
};
export const SUB_ORDER = ['bomb', 'sticky', 'burst', 'shaker', 'seeker', 'waddle', 'torpedo', 'tracer', 'boomerang', 'scan', 'curtain', 'sprinkler', 'mine', 'beacon', 'mist',
  'glide', 'sentry', 'bobber', 'dash'];   // [b5-subscaf] (online records index into this: it only ever grows at the end)
export const SUB = SUBS; // older code reads SUB.bomb
// ---- [sub-view] Sub weapons' world models: how many times bigger than before each one is drawn in the world — what
// flies, lands, sticks, rolls, walks, hovers or stands there (the Bomb Barrage's Splat Bombs too). VISUAL ONLY: every
// blast / trigger / sense / spray radius, collider, physics radius, damage, speed and timing is in SUBS above and doesn't
// read this; where gameplay used to read a model's size (a sprinkler's / beacon's shot hitbox) it keeps the old number
// (src/game/subs.js hitH). The prop held in the hand while aiming and the HUD icons stay the built size. Read when an
// object is made, so a change here shows on the next throw. Tuned by eye (visibility pass 2026-09-30), then capped at
// 2x after play (the user: "make the subs 2x not 3x, theyre too big"). The check: tools/botlab/tests/sub-scale.js.
export const SUB_VIEW_SCALE = {
  bomb: 2, sticky: 2, burst: 2, seeker: 2, scan: 2, curtain: 1.5, sprinkler: 2, mine: 2, beacon: 2, mist: 2,
  shaker: 2, waddle: 2, torpedo: 2, tracer: 2, boomerang: 1.5,
  glide: 1.6, sentry: 1.5, bobber: 1.5, dash: 2,   // [b5-subscaf] (SPEC §F)
};
export const subViewScale = (kind) => SUB_VIEW_SCALE[kind] ?? 1;

// Specials. Every special refills your ink tank when it starts. `duration` = how long a timed special lasts (s).
export const SPECIALS = {
  slam: { id: 'slam', name: 'Tidal Slam', blurb: 'Leap up and slam down in a huge ink shockwave.', rise: 0.55, hang: 0.25, radius: 5.2, killRadius: 3.2, damageMax: 180, damageMin: 55 },
  storm: { id: 'storm', name: 'Ink Tempest', blurb: 'Hurl a rain cloud that soaks the turf below.', duration: 6.5, radius: 3.4, dps: 34, throwSpeed: 16, driftSpeed: 1.1 },
  // Bomb Barrages: throw one kind of bomb as fast as you like (no ink) while the main weapon still works. Each variant
  // is its own special (kind 'barrage'); `gap` = the shortest time between throws.
  barrage: { id: 'barrage', kind: 'barrage', bomb: 'bomb', name: 'Splat Bomb Barrage', blurb: 'Throw Splat Bombs as fast as you like for a few seconds — no ink needed. Your main weapon still works.', duration: 6.5, gap: 0.3 },
  barrage_sticky: { id: 'barrage_sticky', kind: 'barrage', bomb: 'sticky', name: 'Cling Charge Barrage', blurb: 'Stick Cling Charges to every wall in sight — no ink needed. Your main weapon still works.', duration: 6.5, gap: 0.4 },
  barrage_burst: { id: 'barrage_burst', kind: 'barrage', bomb: 'burst', name: 'Pop Pellet Barrage', blurb: 'Pelt foes with rapid-fire Pop Pellets — no ink needed. Your main weapon still works.', duration: 6.5, gap: 0.2 },
  barrage_seeker: { id: 'barrage_seeker', kind: 'barrage', bomb: 'seeker', name: 'Skitter Bomb Barrage', blurb: 'Send a pack of Skitter Bombs chasing foes, each inking a trail — no ink needed. Your main weapon still works.', duration: 6.5, gap: 0.5 },
  barrage_mist: { id: 'barrage_mist', kind: 'barrage', bomb: 'mist', name: 'Murk Bomb Barrage', blurb: 'Smother an area in Murk Bomb mist — no ink needed. Your main weapon still works.', duration: 6.5, gap: 0.45 },
  // [b5-sprules] (src/game/sp-barrage.js) Waddle Bomb Barrage; Mystery Bomb Barrage: every throw a different bomb, drawn
  // at random from `mystery` (the bombs the barrages throw) — never the same twice running, every kind once in each
  // round of draws; each throw waits its own barrage's gap (bomb 0.3 … seeker 0.5) before the next
  // (waddleSense / waddleLife: a barrage's Waddle — this one's and the Mystery's — senses foes within this many m of where
  // it lands and chases one for at most this many s; the Waddle Bomb sub's own are SUBS.waddle senseRadius / life, 7.5 / 9.
  // Zone Control, a team forced to it vs random rolls, 16 matches a cell (jobs/batch5/sprules JOB-4): with the sub's
  // numbers 0.19 foes splatted per use, 44 % wins — the Skitter Bomb Barrage 0.22 / 38 %, the Splat Bomb Barrage
  // 0.09 / 63 %; with these 0.15 / 44 %: a little less of a swarm on a zone, no weaker a pick)
  barrage_waddle: { id: 'barrage_waddle', kind: 'barrage', bomb: 'waddle', name: 'Waddle Bomb Barrage', blurb: 'Send out a parade of Waddle Bombs that waddle after any foe near where they land — no ink needed. Your main weapon still works.', duration: 6.5, gap: 0.5,
    waddleSense: 5, waddleLife: 5 },
  barrage_mystery: { id: 'barrage_mystery', kind: 'barrage', bomb: 'bomb', mystery: ['bomb', 'sticky', 'burst', 'seeker', 'mist', 'waddle'], name: 'Mystery Bomb Barrage', blurb: 'Every throw is a different bomb, picked at random — the next one shows by your crosshair and in your hand. No ink needed. Your main weapon still works.', duration: 6.5, gap: 0.4 },
  // force field: hits become knockback (reduced); touching teammates shares it
  // [b5-sprules] shared down a chain (src/game/sp-bubble.js): a teammate who got one passes it on by touch too; every
  // copy keeps what was left of the one it came from, one at a time a player, each chain once a player
  bubbler: { id: 'bubbler', name: 'Bubble Guard', blurb: 'A force field that turns every hit into a shove instead of damage. Touch teammates to share it — and they can pass it on.',
    duration: 6.5, radius: 1.3, knockPerDamage: 0.045, knockMax: 6.5, shareRange: 1.5 },
  // reveals every enemy to your team (screen + map); they are slowed and burn ink faster
  sonar: { id: 'sonar', name: 'Deep Sonar', blurb: 'Reveals every enemy to your team on screen and on the map. Revealed foes move slower and burn through ink faster.',
    duration: 8, slow: 0.8, inkMul: 1.4, cast: 0.6 },
  // pick a spot on the map; a missile lands there as a swirling ink vortex
  strike: { id: 'strike', name: 'Vortex Strike', blurb: 'Pick a spot on the map and launch a missile. It lands as a huge swirling vortex of ink.',
    aimTime: 7, flight: 2.2, radius: 5.5, duration: 4.5, dps: 62, pull: 1.6 },
  // bazooka: tall narrow twisters in quick succession, long range, one-shot splats
  zooka: { id: 'zooka', name: 'Twister Zooka', blurb: 'A bazooka that fires tall twisters of ink in quick succession — splats foes at long range.',
    duration: 6, interval: 1.0, speed: 34, range: 44, damage: 180, height: 2.8, radius: 0.55, paintEvery: 0.7, paintRadius: 0.95 },
  // speaker: after a short charge, a sound wave in the aimed direction through walls; splats anything in it
  wail: { id: 'wail', name: 'Howl Box', blurb: 'Hold up a huge speaker, aim it and click: it blasts a sound wave that goes through walls and splats anything in its path.',
    charge: 1.3, blast: 3.2, radius: 1.5, range: 72, dps: 260, holdTime: 6, holdSpeed: 3.2 },
  // invincible kraken: fast through any ink, splats with a jump attack
  kraken: { id: 'kraken', name: 'Kraken', blurb: 'Turn into an invincible kraken. Race through any ink (even the enemy\'s) and splat foes with a jump attack.',
    duration: 7, speed: 7.2, hopVel: 10.5, attackVel: 8.5, attackFwd: 6.5, radius: 2.3, damage: 200, knockPerDamage: 0.02, cooldown: 0.65, paintRadius: 1.15 },
  // up to three giant bubbles: they wall off an area and burst into a deadly blast when your team shoots them
  blower: { id: 'blower', name: 'Bubble Blower', blurb: 'Blow up to three giant bubbles that wall off an area. Shoot them (you or your team) to set off a huge ink blast.',
    duration: 9, max: 3, inflate: 1.0, rMin: 0.9, rMax: 2.1, drift: 1.4, life: 9, popDamage: 55, blastMul: 1.9, damageMax: 180, damageMin: 45 },
  // jetpack: hover and fire blaster-like shots; super jump back to the take-off point when it runs out
  jetpack: { id: 'jetpack', name: 'Ink Jet', blurb: 'Hover over the stage firing powerful blasts — jump for a boost. When it runs out you super jump back to where you took off (marked for everyone to see).',
    duration: 7, height: 3.8, speed: 5.5, accel: 11, boost: 9, boostGap: 0.9, interval: 0.55, projSpeed: 30, range: 34, directDamage: 125, splashMax: 70, splashMin: 30, splashRadius: 2.4, paintRadius: 1.5 },
  // giant stamp: slam repeatedly while advancing, jump attack, or throw it (ends the special)
  stamp: { id: 'stamp', name: 'Mega Stamp', blurb: 'Charge forward smashing with a giant stamp: each swing deflects attacks from the front and smashes bombs before they go off, but it turns slowly and is open from the sides and back. Swing mid-air for a flip that reaches further and hits behind you too. Throw it (sub) as a long-range blast — that ends the special.',
    duration: 7.5, interval: 0.42, reach: 1.6, radius: 1.55, damage: 200, lunge: 2.6, moveSpeed: 7.2, throwSpeed: 25, throwRadius: 3.2, throwDamageMax: 200, throwDamageMin: 60,
    // the body turns slowly while charging (quicker once stopped); sideways steps are short — charge, stop, turn, charge
    turnRate: 1.7, turnRateStill: 6.0, strafe: 0.35,
    // each swing guards the front: attacks from within deflectArc° of the facing do nothing, shots are knocked away and
    // bombs (thrown or planted) within bombClearR in front are smashed before they go off
    guardTime: 0.45, deflectArc: 70, deflectR: 2.6, bombClearR: 3.2,
    // swing in the air: one flip — hits behind you as the stamp goes over, then a longer-reaching smash in front
    flipTime: 0.5, flipReach: 2.7, flipRadius: 1.9, flipBackReach: 1.2, flipBackRadius: 1.6 },
  // a ball of ink held overhead charges over time (faster with "Yeah!" cheers); throw it once full for a huge blast
  // [b5-zipcheer] (src/game/sp-cheer.js) using it lifts you `lift` m over the ground over liftTime s (less under a ceiling)
  // and holds you there — no walking, swimming or jumping, you still turn and aim — until it's thrown or the special ends
  // (lift 0: the old way, walking at moveSpeed; heldDamage: the share of damage taken up there — 1, as before). A teammate's cheer sends a wisp to each of their team's orbs still
  // charging (+cheer of a full charge as it arrives, cheerFly s) and one into their own special gauge (+cheerGain of
  // their full gauge as it arrives, cheerGaugeFly s; none while their own special runs). cheerGain 0.04 = 6.8–8 points a
  // cheer on the 170–200 gauges (the old cheer gave a flat 12 at once, full orbs too; ~0.065 would match it).
  booyah: { id: 'booyah', name: 'Cheer Orb', blurb: 'Rise into the air holding a ball of ink that charges over time — you can\'t move while it charges — then throw it for a huge blast. Teammates\' "Yeah!" cheers (C) send it energy and top up their own special a little.',
    charge: 4.5, cheer: 0.12, autoThrow: 2.5, moveSpeed: 1.8, throwSpeed: 19.6, fuse: 1.5, radius: 8.4, killRadius: 4.6, damageMax: 220, damageMin: 60,
    lift: 2.2, liftTime: 0.45, heldDamage: 1, cheerGain: 0.04, cheerFly: 0.45, cheerGaugeFly: 0.6 },
  // grapple: the sub button fires a tether to latch onto surfaces and zip over; super jump back when it ends
  // [b5-zipcheer] (2026-10-04, the user: "75% damage reduction while zipping … 50% faster … ink consummation during the
  // special 30% less"): zipDamage = the share of damage taken while travelling along a zip; speed 22 → 33; inkUse = what
  // every ink cost comes to while it runs (actor.js)
  zipcaster: { id: 'zipcaster', name: 'Zipline', blurb: 'Cloaked in a mysterious aura, your sub becomes a grapple: latch onto walls from afar and zip over, main weapon in hand — you take a quarter of the damage while zipping, and your ink goes further. You super jump back when it ends (marked for everyone to see).',
    duration: 8.5, range: 21, speed: 33, hang: 1.4, cooldown: 0.35, zipDamage: 0.25, inkUse: 0.7,
    // body impact at the end of every zip (or on an enemy met mid-zip): a mini explosion
    impactDirect: 100, impactSplash: 30, impactDirectR: 1.0, impactRadius: 2.4 },
  // ride a crab tank: gatling (main), mortar (sub), roll into an armoured ball (swim); the tank has HP, the rider is
  // exposed from above and behind
  crab: { id: 'crab', name: 'Crab Rig', blurb: 'Ride a crab tank: gatling on fire, mortar on sub, roll into an armoured ball with swim. The tank can be shot down, and you\'re exposed from above and behind.',
    duration: 9, hp: 460, speed: 3.0, rollSpeed: 9.5, turnRate: 1.5, gunInterval: 0.075, gunDamage: 18, gunSpeed: 36, gunRange: 22, gunSpread: 3.5,
    cannonGap: 1.15, cannonSpeed: 17, cannonRadius: 3.0, cannonDamageMax: 150, cannonDamageMin: 40, rollArmor: 0.35 },
  // ---- Surf N' Turf (src/game/sp-surf.js): hold out a buoy machine, click to throw it down; anchored, it sends out
  // pulsing rings (the mark ribbon's look) that reach further each time — a foe the front passes takes `damage` and is
  // marked, unless they're in the air over its `height`; each ring inks the ground (solid near the buoy, sparser out)
  surf: { id: 'surf', name: 'Surf N\' Turf', blurb: 'Throw down a buoy that sends out ever-wider pulsing rings. A ring hurts and marks the foes it catches — unless they jump it — and inks the ground. Foes can shoot the buoy down.',
    moveSpeed: 4.6, holdTime: 6, throwSpeed: 15,
    hp: 350,                              // the anchored buoy: enemy fire / blasts break it (stops the rings)
    anchor: 0.55,                         // s from landing to the first ring (it rights itself, the beacon lights)
    pulses: 6, gap: 1.1, r0: 0.6, rMin: 8, rMax: 32, speed: 9.5,   // rings: count, s apart, from r0 out to 8 … 32 m at speed m/s (the user doubled every ring's reach, 2026-10-03; was 4 … 16)
    height: 0.55,                         // m: the ribbon's top over the ground it runs on — feet above it dodge
    damage: 40, markTime: 4,              // per ring hit (once per ring) + the mark (s)
    stepUp: 0.6, stepDown: 2.6,           // m the ribbon climbs / drops between samples (more: a wall / a drop ends it)
    solid: 3.2, paintFar: 0.2, paintFall: 4,      // ink once every ring has been by: all of it to `solid` m, then falling
                                          // off (e-fold paintFall m) toward paintFar at the last ring's reach (sp-surf.js inkCover)
    paintStep: 1.45, paintR: 1.2,         // ink candidates every paintStep m (radially and round), splat radius
    jumpAssist: 3.5 },                    // s: a foe forced to jump a ring — their splat by your team then is your assist
  // ---- [drainbow] Drainbow (src/game/sp-drainbow.js, src/fx/drainbowFx.js): a big soap-film bubble set down at your
  // feet; you're free at once. Enemy shots whose path crosses it lose shotMul of their damage (once a shot); foes inside
  // are drained (ink / s and a share of a full special meter / s — their screen drains to grey and their hearing goes
  // muffled) and you and your teammates inside gain it: total = drain × foes inside, split across your team inside.
  // While it's up your own meter doesn't charge (it's your running special); your share of the drained special turns
  // into bubble time instead (extendPerMeter s per full meter, total life ≤ maxLife). No hit points: it pops when its
  // time runs out (or its owner is splatted, with popOnOwnerSplat). [b5-sprules] It outlives its owner (the user: "make
  // the following survive after the user is splatted: … drainbow"): it stands for the rest of its life, on its own clock
  // — the owner's share stops growing it while they're away (back from the respawn they're any teammate in it).
  drainbow: { id: 'drainbow', name: 'Drainbow', blurb: 'A rainbow bubble at your feet. Enemy ink through it does half damage. Foes inside go grey and muffled as their ink and special drain to your team inside — your share keeps it up longer.',
    duration: 8.5, radius: 5.73, lift: 1.0,   // radius: the user's +33⅓ % (2026-10-03; was 4.3)
    inflate: 0.55, shotMul: 0.5,
    inkDrain: 10, specialDrain: 0.06,        // per second per foe inside: ink points (of 100; its refill stops in there); share of a full meter
    extendPerMeter: 15, maxLife: 15,          // the owner's drained-special share → bubble time (s per full meter), the cap
    popOnOwnerSplat: false,                   // [b5-sprules] (was true)
    // balance (2026-10-03, tools/botlab/jobs/drainbow/results: JOB-1 had it far behind the other specials — 21 % turf / 6 %
    // zones wins for a team forced to it; with these, JOB-3 44 % / 44 % (n 16 each) and JOB-4 63 % / 58 % (n 24): Bubble
    // Guard 63 % / 81 % and 50 % / 71 %, random rolls 50 % / 58 % turf):
    ownerNear: 6,                             // the owner within this many m outside the film still takes its share
    paintFoot: 0.75,                          // set down with a splash of your ink over this share of its footprint (0: none)
    paintPop: 1.1,                            // … and when its time runs out the film rains down over this share of it (0: none)
    botHold: 1,                               // bots fight from inside their team's bubble (1) / pay it no mind (0)
    botDanger: 0,                             // what the other team's bots make of it: 0 a light area (they keep out, but hold
                                              // the objective in it), 1 a heavy one (they get out, objective or not)
    botBlind: 1,                              // a foe's bot inside can't tell its own ink from theirs (1: none of it reads as its
                                              // own — it paints everything it passes, no swim / refill by its ink) / 0: it can
    // the drained player's own screen and ears (src/fx/drainbowFx.js): the wave out from where they crossed, the grey,
    // the muffle (master low-pass to dampCut Hz and dampGain of the level at full)
    waveTime: 1.1, waveReach: 70, mono: 0.97, dampCut: 950, dampGain: 0.6 },
  // [b5-tides] Damage rates are per second, dimensions in metres.
  eel: { id: 'eel', name: 'Eel Beam', blurb: 'Spot distant foes through walls. Hold fire to bore through cover. Keep firing for wider shockwaves, release to turn quickly.',
    duration: 9, delay: 0.7, range: 140, scanMin: 6, turn: 0.52, radius: 0.24, wave: 1.35, widen: 1.5, dps: 108 },
  mussel: { id: 'mussel', name: 'Mussel Launcher', blurb: 'Sweep the sight over up to five opponents or objectives. Fire homing missiles. Fewer locks send more missiles at each target.',
    duration: 10, locks: 5, sight: 0.29, flight: 1.65, interval: 0.15, commit: 0.48, radius: 2.15, damage: 110 },
  suck: { id: 'suck', name: 'The Super Suck', blurb: 'Hold fire to absorb enemy ink and shield allies ahead of you. When ready, aim and release to fire. More ink means a bigger blast.',
    duration: 11, suction: 8, ready: 3, capacity: 1500, intake: 90, drain: 22, slow: 0.5, objectDps: 120,
    range: 10, mouth: 0.85, spread: 0.32, groundCharge: 14, speed: 34, fuse: 0.65, minR: 3.4, maxR: 7.5, direct: 120, damage: 180 },
};
// (append-only: online records carry the index — keep new specials at the end)
export const SPECIAL_ORDER = ['slam', 'storm', 'barrage', 'barrage_sticky', 'barrage_burst', 'barrage_seeker', 'barrage_mist', 'bubbler', 'sonar', 'strike', 'zooka', 'wail', 'kraken', 'blower', 'jetpack', 'stamp', 'booyah', 'zipcaster', 'crab', 'surf', 'drainbow',
  'barrage_waddle', 'barrage_mystery', 'eel', 'mussel', 'suck'];   // [b5-sprules]

// ---- Match ----
export const MATCH = {
  durations: [90, 180],     // seconds
  defaultDuration: 180,
  maxDuration: 180,          // hard cap (3 min): the final-minute song expects rounds of at most this length
  finalCountdown: 10,
  teamSize: 4,
  pointsPerM2: 1.0,          // turf points per square metre newly inked
  // death markers: a squid-skull in the victim's ink where anyone was splatted (world view, minimap, TAB map)
  deathMarkLife: 5,          // seconds on screen
  deathMarkFade: 1.3,        // … the last of which fade out
};

// ---- Zone Control (src/game/zones.js): the rules' numbers
export const ZONES = {
  duration: 300,              // 5 minutes (+ overtime)
  count: 100,                 // each team's countdown
  rotateMin: 30, rotateMax: 60,   // the operational objective swaps between the centre and a side zone this often (s)
  finalCentre: 30,            // from this many seconds left (and all through overtime) only the centre is live
  // [b5-tuning] "make contesting and covering zones more forgiving" (2026-10-04; was warn 0.30, control 0.80, contest
  // 0.40, flipHold 0 — tools/botlab/jobs/batch5/tuning/JOB-1: more lead changes, an earlier first take, less neutral time):
  warn: 0.25,                 // the other team's share of a held zone that sounds the "about to flip" warning
  control: 0.70, contest: 0.35,   // ink share to take a zone / to neutralise the other team's
  flipHold: 0.6,              // s a share must stay over its line before the zone flips (a sliver inked straight back never does)
  rateCenter: 1,              // points / s holding the centre
  rateHome: 0.5,              // … holding the side zone on your own half (closer to your spawn)
  rateAway: 2,                // … holding the side zone on the other team's half
  penaltyK: 0.75,             // penalty = ROUND(0.75 × (start − end)) (+1 if start was 100)
  gaugeHeld: 4.5,             // special points / s for the team NOT holding the objective
  gaugeNeutral: 1.5,          // … for the team behind while nobody holds it
  overtimeGrace: 10,          // s off the objective before overtime ends against the team behind
  overtimeMax: 300,           // overtime cap (s)
  sampleHz: 5,                // coverage checks per second
};

// Tower Command (src/game/tower.js): a tower on a mirrored path through the stage — ride it into enemy territory
export const TOWER = {
  duration: 300,              // 5 minutes (+ overtime)
  count: 100,                 // the score a team counts down from (100 at the centre, 0 at the enemy goal)
  // the 100 points: riding it the whole track to the enemy goal is trackPoints, clearing the checkpoints on the way the
  // rest (split evenly between them). pointRate = points / s with one rider — it sets the tower's speed on each stage
  // (track length ÷ (trackPoints / pointRate) m/s) and each checkpoint's time ((checkpointPoints / n) / pointRate s)
  pointRate: 1,
  trackPoints: 60,
  checkpointPoints: 40,
  // a stage with two checkpoints (the user, 2026-09-30): 10 s each, the track (twice as long as it was, detour loops)
  // worth the other 80 — the tower runs 1.5× as fast and still takes 100 s from the centre to the goal with one rider
  twoCheckpoints: { trackPoints: 80, checkpointPoints: 20 },
  mult: [0, 1, 1.2, 1.33, 1.43],   // speed (and checkpoint clearing) × by riders of the pushing team: 1 / 2 / 3 / 4
  returnK: 0.6,               // a neutral tower rolls back toward the centre at this × the one-rider speed
  idleNeutral: 5,             // s with nobody on it before the team in control loses it (it goes neutral, then back)
  checkpoints: [0.42, 0.72],  // where a stage without its own sits them: fractions of each side's path to the goal
  checkpointGrace: 5,         // s a half-cleared checkpoint waits for its team to bring the tower back before it refills
  gaugeHeld: 4.5,             // special points / s for every player on the team in control (riding or not)
  gaugeNeutral: 2.25,         // … for the team behind while the tower is neutral
  overtimeMax: 300,           // overtime cap (s) — the team ahead wins
  platformR: 1.25,            // m: the platform's half-width (a square collider; the mesh is round)
  platformH: 1.6,             // m: its top above the path — higher than a jump (1.41 m): ink its walls and swim up
  riderUp: 1.3,               // m above the top that still counts as riding (a hop on it)
  pillarW: 0.44, pillarH: 1.8, // m: the thin pillar in the platform's middle — cover for its riders (never inked; slide off its top)
  pillarCap: 0.24,            // m: the pyramid cap on it
  snapHz: 10,                 // online: host snapshots a second
};

// [b5-karp] Bazookarp (src/game/bazookarp.js): carry the Bazookarp to the enemy's Dragon Gate — the user's Rainmaker with
// Splatoon 3's checkpoints (tools/botlab/jobs/batch5/bazookarp/SPEC.md, its appendix; DECISIONS.md)
export const BAZOOKARP = {
  duration: 300,              // 5:00 + overtime
  count: 100,                 // 100 at the Pond, 0 at the enemy's Dragon Gate (the Carp Field, karpField.js)
  snapHz: 10, stateHz: 1,     // online: snapshots / full state a second
  // the Roe Shell: a tug-of-war meter ±hp (Alpha +, Bravo −); a burst splats the other team within burstR (with a line)
  shell: {
    r: 1.6, rMax: 2.3, lift: 1.3,          // radius at rest / about to burst; centre above its floor
    hp: 600, reformHp: 500,                 // net damage to burst: the opening shell / every re-formed one ([b5-karp-bots] 1000 → 600: the bots reach the Pond at 8–11 s, the first pop ran 13–18 s at 1000 / 11–15 at 800, SPEC §9.1 wants 6–12)
    regen: 200, regenDelay: 1.5,           // drift back toward 0 (/s) after this long with no hits
    reform: 0.8,                            // s to grow back after a drop / plant / reset / move
    hitCap: 220, specialMul: 0.5, contMul: 0.5,
    touch: 20, touchGap: 0.5, touchShove: 6, touchFloor: 1, shoveEdge: 1.2,   // no push toward a > 1.2 m drop
    burstR: 4.5, burstPaint: 3.5,
    crackAt: 0.6, warnAt: 0.75,
  },
  // picking it up
  pickR: 1.3, pickBelow: 0.6, pickAbove: 1.8, pickHold: 0.25,
  claimLockMax: 1.5, claimRetry: 0.3, claimSlack: 0.5,   // online (§7.3)
  claimAge: 0.4,              // s: a claim's sample age; the window-close grace; the wait for a decline (kx) after a death
  claimWait: 0.3, claimNear: 6,   // [karp-face] the host's longest wait for claims in flight; m: a guest this far past pickR can't have touched it as early
  // the carrier
  speedMul: 0.8, chargeWalk: 2.4,         // × PLAYER's speeds, never the weapon's
  fuse: 60, fuseFast: 3, fuseWarn: 10,
  retreatOn: 8, retreatOff: 3,            // m of progress lost on your own half: ×3 on / back within (off)
  explodeR: 4.5, explodePaint: 5.0,       // the Carp Blast (its ink is the other team's)
  // the Carp Shot
  gun: {
    tapMin: 0.15, chargeTime: 1.2, cooldown: 0.25,
    speed: [12.7, 22.4], lob: 25, gravity: 22,  // launch speed at charge 0 → 1; degrees over the aim; m/s²
    muzzleUp: 1.4, muzzleFwd: 0.5,               // the carp's mouth above the feet / in front of the body
    landPaint: [0.9, 1.5], swell: 0.45,
    radius: [1.8, 3.4], dmg: [40, 90], edge: 25,            // partial charges (linear in c)
    fullRadius: 4.0, fullDmg: 180, fullKillR: 2.4, fullEdge: 55,
    paintK: 0.85,
    kick: [2.5, 6.0], kickTau: 0.3, kickAir: 0.6,
  },
  // weirs, the Dragon Gate (triggers: radius, and feet within ±trigBand of the floor)
  weirR: 1.8, gateR: 1.7, trigBand: 0.6, gateRise: 1.4, weirLower: 1.2, resetFly: 1.5,
  // the Carp Field (§3.2): the reading; the carrier graph's extra edges; the host's continuity clamp (§3.4)
  field: { n0R: 0.9, n0Dy: 0.5 },
  hop: { riseMin: 1.25, riseMax: 1.8, flatMax: 1.2, head: 1.6 },   // a kid lands on up to ~1.8 m
  gap: { flatMin: 1.2, flatMax: 3.0, upMax: 0.6, downMax: 3.4, airBelow: 1.0, walkMin: 6 },
  // [b5-karp] slack 2.0 (the SPEC's 0.5): the reading itself steps by up to ~1–2 m where the own node changes between
  // neighbours the nav graph doesn't join (SPEC §3.2's own sweep: 1 m worst, 2.08 m on kelpline) — 0.5 refused those
  // honest steps (42 in one halyard match, each accepted 3–5 frames later); 2.0 still refuses every jump it exists for
  // (a remote carrier's 4 m correction, a wall's far side). holeR: two own nodes this close with a clear waist line are
  // a straight walk — the reading may drop by the graph's detour round a small nav hole at once (bazookarp.js _holeStep)
  clamp: { vMax: 15.5, slack: 2.0, holeR: 3.0 },   // m/s (swim 9.44 + kick 6.0, rounded up); m; m
  // the drop spot (§2.7)
  rest: { clear: 2.3, padR: 9.7, weirR: 2.8, gateR: 2.7, band: 1.6, near: 4, check: 0.5 },
  // the carrier's HUD fuse (§7.2): snap forward when > fwd s long; give time back at most back s per second
  fuseSync: { fwd: 0.1, back: 0.2 },
  gauge: 3,                   // passive special points / s (the user's 3p)
  // overtime (the user's rules; see §2.1 S38 / S39): strict "less than"; the pick-up window pauses while untouchable
  otDropWindow: 15, otPlantWindow: 5, otPick: 10, overtimeMax: 300,
};
// [b5-karp] battle modes under construction (the stages' `wip` flag, for modes): in no player-facing mode list — the
// offline mode screen, the stage select's mode chip, the online lobby's mode picker, a room's mode setting, ?autostart's
// mode — yet the harness still starts one by name (api.startMatch / MODE=bazookarp). The page option ?wipmodes (harness:
// WIPMODES=1) can expose a future unplayable mode while it remains in this list.
export const WIP_MODES = [];
export const SHOW_WIP_MODES = typeof location !== 'undefined' && new URLSearchParams(location.search).has('wipmodes');
export const modeListed = (id) => !WIP_MODES.includes(id) || SHOW_WIP_MODES;

export const DIFFICULTY = {
  // aimOmega / aimTurn: bot aim spring stiffness (rad/s) and turn-rate cap (rad/s) — see bots.js
  easy:   { id: 'easy',   name: 'Chill',  reaction: 0.55, aimError: 0.11, fireDiscipline: 0.55, awareness: 16, aimOmega: 9,  aimTurn: 7 },
  normal: { id: 'normal', name: 'Fresh',  reaction: 0.32, aimError: 0.06, fireDiscipline: 0.8,  awareness: 21, aimOmega: 13, aimTurn: 10 },
  hard:   { id: 'hard',   name: 'Fierce', reaction: 0.17, aimError: 0.03, fireDiscipline: 0.95, awareness: 26, aimOmega: 18, aimTurn: 14 },
};

// Every stage can be played by day or at dusk: `times` maps the time of day to an environment theme (`theme` is the
// stage's day look, kept for older callers). Pick with mapTheme(map, time).
export const TIMES = ['day', 'dusk'];
export const mapTheme = (map, time = 'day') => (map && map.times && map.times[time]) || (map && map.theme) || 'day';
// Online rooms pick the look itself: 'day' | 'golden' (golden hour) | 'sunset' — a lobby can also say 'random' (the
// host rolls one at the start). 'dusk' (older clients) is sunset. (The offline stage select keeps day / dusk, where
// day is the stage's own day look.)
export const ROOM_TIMES = ['day', 'golden', 'sunset'];
export const roomTime = (t) => (t === 'dusk' ? 'sunset' : ROOM_TIMES.includes(t) || t === 'random' ? t : 'day');
export const roomTheme = (map, time) => (time === 'golden' ? 'golden' : time === 'sunset' || time === 'dusk' ? ((map && map.times && map.times.dusk) || 'sunset') : 'day');

export const MAPS = [
  { id: 'tidewater', name: 'Tidewater Plaza', blurb: 'A Victorian seaside square: fight round the Jubilee clock tower, under the colonnade and along the promenade.', theme: 'day', times: { day: 'day', dusk: 'sunset' } },
  { id: 'kelpline', name: 'Kelpline Terminal', blurb: 'A container terminal at shift change: a gantry crane straddles the pier between two moored ships. Mind the water.', theme: 'day', times: { day: 'day', dusk: 'sunset' } },
  { id: 'halyard', name: 'Halyard Marina', blurb: 'Floating docks, a tug on blocks and a car ferry moored across the middle. Mind the water.', theme: 'golden', times: { day: 'golden', dusk: 'sunset' } },
  { id: 'saltpan', name: 'Saltpan Basin', blurb: 'An open salt works: sunken pans and boardwalks round a wind pump, with the shed roof and salt heap as high ground.', theme: 'day', times: { day: 'day', dusk: 'sunset' } },
  { id: 'crossmarket', name: 'Crossroads Market', blurb: 'Narrow shop streets and an iron gallery close in on the glass Market Hall, where the No. 3 tram waits under the clock.', theme: 'golden', times: { day: 'golden', dusk: 'sunset' } },
  { id: 'lockgate', name: 'Lockgate Canals', blurb: 'Drained locks through a brick warehouse district: the canal splits the map, so hold the bridge and the gates.', theme: 'day', times: { day: 'day', dusk: 'sunset' } },
  { id: 'terraces', name: 'Terrace Heights', blurb: 'A whitewashed hill village: hold the terraces, fight for the stairs and drop in on the Piazzetta.', theme: 'golden', times: { day: 'golden', dusk: 'sunset' } },
  // new regions (2026-09-28): places in the Splatoon world no game has visited — built for Turf War, Zone Control and Tower Command
  { id: 'nantai', name: 'Mount Nantai', blurb: 'The observatory grounds on Mount Nantai: cross the brook by bridge, weir or log and take the lawn from Grizzco\'s star party.', theme: 'day', times: { day: 'day', dusk: 'sunset' } },
  { id: 'craters', name: 'Turf War Craters', blurb: 'Chalk downs above The Cape, scarred by the Great Turf War: fight down into the Great Crater and along the old trench lines.', theme: 'day', times: { day: 'day', dusk: 'sunset' } },
  { id: 'calamari', name: 'Calamari County', blurb: 'Callie and Marie\'s snowy home village: fight over the little station, up its footbridges and down the lanes to the harbour.', theme: 'day', times: { day: 'day', dusk: 'sunset' } },
  { id: 'spirhalite', name: 'Spirhalite Islands', blurb: 'An S-shaped chain of islets risen from the sea: hold the sandbar under the Great Arch, cross the lagoons or loop round by the causeway.', theme: 'golden', times: { day: 'golden', dusk: 'sunset' } },
  { id: 'treehills', name: 'Eco-Forest Treehills', blurb: 'Alterna\'s tiered forest biome under a simulated sky: grow your team\'s hedges from the sprout pods and hold the meadow plaza.', theme: 'day', times: { day: 'day', dusk: 'sunset' } },
  // [b5-int4] playable but unfinished content stays in every picker with the public beta badge.
  { id: 'bluestone', name: 'Bluestone Junction', blurb: 'Under the station clocks, Commander Tartar is winding the city forward: the streets jump from the 1880s to today to the 3000s, opening new routes and raising new ground as the match goes on.', theme: 'day', times: { day: 'day', dusk: 'sunset' } },
  { id: 'aquarium', name: 'Gulper Aquarium', blurb: 'A 1936 aquarium on an islet in the bay: fight round the Great Tank and ride the clear Tubeway pipes from one side to the other.', theme: 'day', times: { day: 'day', dusk: 'sunset' } },
  { id: 'caldera', name: 'Highmark Foundry', blurb: 'A foundry inside a breathing volcano. Every surge drowns the low floors, floats the Pumice Race and heaves the Organ Pipes up. Mind the high mark.', theme: 'day', times: { day: 'day', dusk: 'sunset' }, beta: true },
  // (src/world/stages/cargo, ported from PR #8's rebuilt Kelpline) — online only, humans only, never a Boss Battle
  { id: 'cargo', name: 'Cargo Terminal', blurb: 'A container terminal at shift change: a gantry crane straddles the pier between two moored box ships.', theme: 'day', times: { day: 'day', dusk: 'sunset' }, onlineOnly: true, noBots: true, noBoss: true },
  { id: 'breakwater', name: 'Breakwater Rig', blurb: 'Climb from the pump basin to the rotary, then take a lift or a ramp up to the cargo deck.', theme: 'day', times: { day: 'day', dusk: 'sunset' }, beta: true },
  { id: 'coral', name: 'Coral Arcade', blurb: 'Take the stone bridge straight through the shopping district or slip under it through the sunken garden.', theme: 'golden', times: { day: 'golden', dusk: 'sunset' }, beta: true },
  { id: 'switchback', name: 'Switchback Alley', blurb: 'Three ramps lead up to each end of the old footbridge. Cut behind the dividers or ink a sponge to reach the rooftops.', theme: 'day', times: { day: 'day', dusk: 'sunset' }, beta: true },
];
// Stage rules (a MAPS entry's flags), enforced by the lobby host (net/session.js, net/mock.js), the menus and main.js:
//   onlineOnly  only in the online lobby's stage picker — never the offline Play flow (Turf War or Boss Battle)
//   noBots      humans only: "fill with bots" is forced off, a match needs 2+ players with one on each side, and a player
//               who leaves mid-match is removed instead of handed to a bot; the menu backdrop runs without bots too
//   noBoss      never a Boss Battle stage (a boss room switches away from it)
//   beta        [b5-int4] playable but unfinished: visible in all lists with a PUBLIC BETA badge
//   wip         unfinished (a stage not playable): in no player-facing stage list — the offline stage
//               select (Turf War, Zone Control, Tower Command, Boss Battle), the online lobby's stage picker, Random (the
//               lobby's roll, the Practice stage swap, Practice's new stage), the stage the game boots on (the menu
//               backdrop) and the room it opens — yet it still loads by id (api.startMatch: the botlab harness, MAP=<id>),
//               and the page option ?wipstages (harness: WIPSTAGES=1) lists it everywhere for testing. The lead removes
//               the flag when the stage ships. (tools/botlab/tests/wip-stages.js)
export const mapById = (id) => MAPS.find((m) => m.id === id) || null;
export const mapNoBots = (id) => !!mapById(id)?.noBots;
export const mapBossOk = (id) => !!mapById(id) && !mapById(id).noBoss;
export const mapOfflineOk = (id) => !!mapById(id) && !mapById(id).onlineOnly;
export const OFFLINE_MAPS = MAPS.filter((m) => !m.onlineOnly);
// [b5-stages] wip stages: shown to players only with ?wipstages; mapListed / listedMaps() are what every stage list uses
export const SHOW_WIP = typeof location !== 'undefined' && new URLSearchParams(location.search).has('wipstages');
export const mapListed = (id) => !!mapById(id) && (!mapById(id).wip || SHOW_WIP);
// [b5-coast] Group neighbouring destinations in the picker only. The
// canonical MAPS order is append-only because peers exchange numeric indices.
export function listedMaps(maps = MAPS) {
  const list = maps.filter(m => mapListed(m.id));
  for (const [id, neighbour] of [['breakwater', 'halyard'], ['coral', 'crossmarket'], ['switchback', 'bluestone']]) {
    const i = list.findIndex(m => m.id === id);
    if (i < 0 || !list.some(m => m.id === neighbour)) continue;
    const [stage] = list.splice(i, 1);
    list.splice(list.findIndex(m => m.id === neighbour) + 1, 0, stage);
  }
  return list;
}
// a boss-eligible stage to fall back to (the preferred one if it qualifies)
export const bossFallbackMap = (prefer) => (mapBossOk(prefer) && mapListed(prefer) ? prefer : (MAPS.find((m) => !m.noBoss && !m.onlineOnly && mapListed(m.id)) || MAPS[0]).id);
// Why a humans-only room can't start yet (null when it can, or when the stage allows bots): lobby = { map, players }
export function noBotsStartBlock(lobby) {
  if (!lobby || !mapNoBots(lobby.map) || lobby.mode === 'practice') return null;   // (Practice: play on your own if you like)
  const ps = lobby.players || [];
  if (ps.length < 2) return 'Needs 2+ players — no bots on this stage';
  if (!ps.some((p) => p.team === 0) || !ps.some((p) => p.team === 1)) return 'Needs a player on each team';
  return null;
}

// A room's bots (lobby = { map, mode, players, botCount, bots }): botCount -1 = fill every empty spot (the default for a
// match), else that many (0 … the free spots; Practice starts at 0); a humans-only stage has none. They're split so the
// teams come out as even as they can (each team ≤ 4); Boss Battle is one squad of up to 8.
//   → { total, team: [onA, onB], free }
export function roomBotPlan(lobby) {
  const ps = (lobby && lobby.players) || [];
  const free = Math.max(0, 8 - ps.length);
  if (!lobby || mapNoBots(lobby.map)) return { total: 0, team: [0, 0], free };
  let want = Number.isInteger(lobby.botCount) ? lobby.botCount : lobby.bots === false ? 0 : -1;
  want = want < 0 ? free : Math.min(want, free);
  if (lobby.mode === 'boss') return { total: want, team: [want, 0], free };
  const n = [ps.filter((p) => p.team !== 1).length, ps.filter((p) => p.team === 1).length], b = [0, 0];
  for (let i = 0; i < want; i++) {
    let t = n[0] + b[0] <= n[1] + b[1] ? 0 : 1;
    if (n[t] + b[t] >= 4) t = 1 - t;
    if (n[t] + b[t] >= 4) break;
    b[t]++;
  }
  return { total: b[0] + b[1], team: b, free };
}

export const BOT_NAMES = [
  'Squiddo', 'Blotch', 'Marlo', 'Inky Vee', 'Pip', 'Coral', 'Riptide', 'Nori', 'Suki', 'Zest',
  'Kelp', 'Drip', 'Tako', 'Sprinkle', 'Bubbles', 'Moxie', 'Juno', 'Wasabi', 'Fizz', 'Loop',
];

// ---- Progression ----
export const PROGRESSION = {
  xpForLevel: (lvl) => 800 + lvl * 350,
  xpWin: 1200, xpLose: 500, xpPerTurfPoint: 1.0, xpPerSplat: 40,
  xpPerAssist: 15,   // assists (src/game/assists.js): damaged / forced off the ground just before a teammate's splat
  // Zone Control (5 min, so more turf gets inked than in a 3 min Turf War): turf counts for less, ink laid on the live
  // zone counts extra, and a knockout win pays a flat bonus — a typical match lands close to a Turf War's XP
  zones: { turfScale: 0.6, xpPerZoneTurfPoint: 1.0, xpKnockout: 300 },
  tower: { turfScale: 0.6, xpPerRideSecond: 6, xpKnockout: 300 },   // Tower Command: per second riding the tower
  bazookarp: { turfScale: 0.6, xpPerCarryM: 3, xpPerPop: 60, xpKnockout: 300 },   // [b5-karp] per metre carried, per shell burst
};

// ---- Settings defaults (persisted in localStorage 'inkwave.settings') ----
// (also saved there, outside the defaults so RESET TO DEFAULTS keeps them: server 'official' | 'friend' and serverLink —
// ONLINE › SERVER, read by src/net/transport.js relayInfo)
export const DEFAULT_SETTINGS = {
  sensitivity: 1.0,         // mouse multiplier 0.2..3
  padSensitivity: 1.0,
  invertY: false,
  fov: 82,                  // horizontal FOV at 16:9, 65..100
  quality: 'high',          // 'low' | 'medium' | 'high' | 'ultra'
  shadows: true,
  bloom: true,
  cameraShake: 1.0,         // 0..1
  showFps: false,
  fpsCap: 0,                // frame rate limit: 0 = match the display (120 on ProMotion Macs), else 60 / 30
  master: 0.8, music: 0.6, sfx: 0.85,
  cues: 1,                  // sfx-loud: the sub / special cue volume 0..1.5 (1 = the default cue mix; under Sound effects)
  colorblind: false,
  minimap: true,
  matchLength: 180,
  lastMode: 'turf',         // battle mode last picked on the stage select: 'turf' | 'zones' | 'tower' | 'boss' ([b5-karp] | 'bazookarp' once listed)
  difficulty: 'normal',
  rumble: 1.0,              // gamepad vibration 0..1 (only while the pad is the last-used device)
  aimAssist: 1.0,           // gamepad aim assist 0..1
  aimAssistMouse: false,    // optional aim assist for mouse
};

// Quality presets consumed by the renderer + fx.
export const QUALITY = {
  // pixelRatio = cap on devicePixelRatio (Retina screens render at up to this density)
  low:    { pixelRatio: 0.75, shadowSize: 1024, msaa: 0, bloom: false, ao: false, paintAtlas: 2048, particles: 0.4 },
  medium: { pixelRatio: 1.0,  shadowSize: 2048, msaa: 2, bloom: true,  ao: false, paintAtlas: 2048, particles: 0.7 },
  high:   { pixelRatio: 1.5,  shadowSize: 4096, msaa: 4, bloom: true,  ao: true,  paintAtlas: 4096, particles: 1.0 },
  ultra:  { pixelRatio: 2.0,  shadowSize: 4096, msaa: 4, bloom: true,  ao: true,  paintAtlas: 4096, particles: 1.0 },
};
