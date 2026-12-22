// Actor: one squidkid (local player or bot). Owns movement physics, ink/health/special state and drives its
// Character visual. Controllers (player input / bot AI) only write `intent` + aim; everything else lives here so
// bots and the player play by exactly the same rules.
//
// Movement = a kinematic character controller (stream 4):
//  · feet: flat-footprint ground probe (physics.groundProbe) — exact on slopes, ledges hold until the whole
//    footprint is off, curbs ≤ stepUp are walked onto, ground is stuck to within stepDown (ramps, steps down)
//  · body: a capsule lifted above the step height, pushed out horizontally while grounded (walls never fight the feet)
//  · grounded velocity follows the ground plane (no micro-hops up ramps, no sliding when standing on them)
//  · vertical discontinuities (step-ups, ledge assists) are absorbed by a critically-damped visual offset (smoothY)
//  · horizontal: S-curve accel, eased braking, heading slew (turns carve at full speed), plant-and-reverse
//  · facing: angular spring with a rate cap (turnRate is fed to the animation)
//  · jump buffer + coyote time, apex hang, hard-landing recovery, fire buffer across form changes
import * as THREE from 'three';
import { G, emit, clamp, damp, angleDiff, smoothstep } from '../core/ctx.js';
import { PLAYER, WEAPONS, SPECIALS, SUBS, TOWER, BAZOOKARP } from '../config.js';
import { makeContacts, Hit, GroundHit, WALKABLE } from './physics.js';
import { WeaponRunner } from './weapons.js';
import { MAIN_KITS } from './kits/registry.js';
import { holdMark, holdOut } from './bubbleHold.js';   // [b5-caldera] an enemy bubble is a wall to every move
import { sjFlightDur } from './jumpMarks.js';   // [b5-jumpui] the flight time the landing countdown predicts

const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _fwd = new THREE.Vector3();
const DOWN = new THREE.Vector3(0, -1, 0);
const TAU = Math.PI * 2;
const _rxO = new THREE.Vector3(), _rxD = new THREE.Vector3(), _rxH = new Hit(), _rxA = new THREE.Vector3();   // [b5-int3] (_roofExitDist, _roofSlide)
const _RX_W0 = [0.5, 1.1], _RX_WH = [0.37, 0.5, 1.1];   // [b5-caldera] (_roofExitDist's wall rays over the feet; a hazard stage's also at a lip over a step)
const _ZERO_MOVE = Object.freeze(new THREE.Vector3());   // move input while planted after a dualies dodge roll

// Local-player gamepad rumble (subtle, scaled by settings.rumble, no-op without a pad).
export function rumble(actor, strong, weak, ms) {
  if (!actor || !actor.isLocal || actor.isBot) return;
  G.input?.rumble?.(strong, weak, ms);
}

const _dodgeV = new THREE.Vector3();
const _dashV = new THREE.Vector3();   // [b5-sub-dash]
export class Actor {
  constructor({ team, name, weapon = 'shooter', sub = null, special = null, isLocal = false, isBot = false, style = { hair: 0, skin: 0 }, slot = 0, CharacterClass }) {
    this.team = team; this.name = name; this.isLocal = isLocal; this.isBot = isBot; this.slot = slot;
    this.weaponId = weapon;
    this.weapon = WEAPONS[weapon];
    this.subId = SUBS[sub] ? sub : (this.weapon.sub || 'bomb');
    this.sub = SUBS[this.subId];
    this.specialId = SPECIALS[special] ? special : (this.weapon.special || 'slam');
    // status effects: tracking (visible to trackTeam), poison (slow + ink drain), sonar reveal (slow + ink burn) —
    // all in seconds; `shield` is a Bubble Guard force field on this player (seconds left)
    this.status = { track: 0, trackTeam: -1, poison: 0, reveal: 0, revealTeam: -1, shield: 0 };
    this.pos = new THREE.Vector3();
    this.vel = new THREE.Vector3();
    this.yaw = 0; this.aimYaw = 0; this.aimPitch = 0;
    this.aimDir = new THREE.Vector3(0, 0, 1);
    this.aimPoint = new THREE.Vector3();
    this.intent = { move: new THREE.Vector3(), jump: false, squid: false, fire: false, sub: false, special: false };
    this._prevIntent = { fire: false, sub: false, jump: false, special: false, squid: false };
    this._squidPressT = -1; this._firePressT = -1; this._subPressT = -1;
    this.contacts = makeContacts();
    this.groundHit = new Hit();
    this.wallHit = new Hit();
    this.ground = new GroundHit();
    this.groundN = new THREE.Vector3(0, 1, 0);
    this.wallN = new THREE.Vector3(0, 0, 1);
    this._ledgeHit = new Hit();
    this.character = new CharacterClass({ color: G.teamColors[team], weapon, style, name, isLocal });
    this.character.setSub?.(this.sub.kind);
    // Character → game bus: character.js calls this.onEvent(name, data) (e.g. 'footstep' at each foot plant) and it is
    // re-emitted as 'actor:<name>' with the actor and the surface under it (0 dry, 1 own ink, 2 enemy ink). See docs/EVENTS.md.
    this.character.onEvent = (name, data) => emit('actor:' + name, { actor: this, surface: this.groundTeam, ...(data || {}) });
    this.weaponRunner = new WeaponRunner(this);
    this.stats = { turf: 0, splats: 0, deaths: 0, specials: 0, assists: 0 };   // (assists: src/game/assists.js)
    this.anim = {
      time: 0, speed: 0, localMove: { x: 0, z: 0 }, grounded: true, vy: 0, aimPitch: 0, firing: false, charge: 0, rolling: false,
      form: 'kid', wallNormal: new THREE.Vector3(), ink: 1, lowInk: false, special: 0, invuln: false,
      turnRate: 0, hp: 1, inEnemyInk: false, surface: 0, subAim: false,
      carry: new THREE.Vector3(),   // how far something carried us this frame (Tower Command's tower): not our own walking
    };
    this.reset();
  }

  get color() { return G.teamColors[this.team]; }
  get enemyTeam() { return 1 - this.team; }

  reset() {
    this.alive = true;
    this.hp = PLAYER.hp;
    this.ink = PLAYER.inkMax;
    this.special = 0;            // points toward special
    this.specialActive = null;   // { id, t, phase }
    this.form = 'kid';           // desired form
    this.submerged = false;
    this.climbing = false;
    this.grounded = false;
    this.groundTeam = 0;         // 0 none, 1 own, 2 enemy
    this.respawnTimer = 0;
    this.invuln = 0;
    this.lastDamage = 99; this.lastFire = 99; this.inkIdle = 0;
    this.damageFromInk = 0;
    this.hurtFlash = 0;
    this.lastAttacker = null;
    this.fireFacing = 0;
    this.airTime = 0;
    this.landSpeed = 0;
    this.landT = 99;             // time since the last landing
    this.hardLand = 0;           // 0..1 recovery weight after a hard landing
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.roofT = 0; this.roofDir = null; this.roofHeld = this.roofHeldSum = 0;   // [b5-caldera] (a spawn / teleport onto a roof starts its own slide: a kept roofDir slid it the old way unchecked)
    this.fireBuffer = 0;
    this.kidT = 99;              // time since becoming a kid (emerge delay for the first shot)
    this.climbExit = 0;
    this.climbV = 0;
    this.inkWarnCd = 0;
    this.superJumpState = null;
    this.yawVel = 0; this._faceTarget = null;
    this.smoothY = 0; this.smoothYV = 0;
    this.onEnemy = false;
    this._evSub = false; this._evEnemy = false; this._evClimb = false; this._evForm = 'kid';
    if (this.status) { this.status.track = 0; this.status.poison = 0; this.status.reveal = 0; this.status.shield = 0; }
    this._jumpBeacon = null;
    this.carry = null;   // [b5-karp] carrying the Bazookarp: { since, sp, gun, kick, j } (set and cleared by bazookarp.js)
    this.weaponRunner?.reset();
    G.match?.stage?.actorReset(this);   // [b5-stagehooks] (a stage module's own per-actor state: a pipe ride, its cooldown)
  }

  setSub(id) {
    if (!SUBS[id]) return;
    this.subId = id; this.sub = SUBS[id];
    this.character.setSub?.(SUBS[id].kind);
  }

  setWeapon(id) {
    this.weaponId = id; this.weapon = WEAPONS[id];
    this.character.setWeapon(id);
    this.weaponRunner.reset();
  }
  setSpecial(id) { if (SPECIALS[id]) this.specialId = id; }

  specialCost() { return this.weapon.specialCost; }
  specialFrac() { return clamp(this.special / this.specialCost(), 0, 1); }
  specialReady() { return this.special >= this.specialCost() && !this.specialActive && !this.carry && !(this.isLocal && G.match?.karp?.lockT > 0); }   // [b5-karp] no special while carrying (or while a pick-up claim is out)

  addTurf(area) {
    if (area <= 0) return;
    this.stats.turf += area;
    emit('turf', { actor: this, area });
    if (!this.specialActive) {
      const was = this.specialReady();
      this.special = Math.min(this.specialCost(), this.special + area * PLAYER.specialChargeRate);
      if (!was && this.specialReady()) emit('special:ready', { actor: this });
    }
  }

  spawnAt(p, yaw) {
    this.reset();
    this.pos.copy(p);
    this.vel.set(0, 0, 0);
    this.yaw = this.aimYaw = yaw;
    this.aimPitch = 0;
    this.invuln = PLAYER.spawnInvuln;
    this.character.root.position.copy(p);
    this.character.root.rotation.y = yaw;
    this.character.setVisible(true);
    this.character.setHurt(0, G.teamColors[this.enemyTeam]);
    // settle onto whatever is under the spawn point
    const gh = G.physics.groundProbe(p.x, p.y, p.z, 0.3, 0.3, PLAYER.footRadius, this.ground, false);
    if (gh.hit && Math.abs(gh.y - p.y) < 0.3) { this.pos.y = gh.y; this.grounded = true; this.groundN.copy(gh.normal); }
  }

  // Drop in from above the spawn pad (respawn), landing with a splash.
  respawn() {
    const pad = G.level.spawnPads[this.team];
    const a = (this.slot / 4) * Math.PI * 2 + 0.6;
    const p = _v.set(pad.x + Math.cos(a) * 1.1, pad.y + 4.5, pad.z + Math.sin(a) * 1.1);
    const yaw = this.team === 0 ? 0 : Math.PI;
    const special = this.special;      // the share kept through the splat (spawnAt → reset() would zero it)
    this.spawnAt(p, yaw);
    this.special = special;
    this.netTp = (this.netTp || 0) + 1;     // online: a genuine teleport — proxies snap instead of gliding across the map
    this.grounded = false;
    this.vel.set(0, -4, 0);
    this.character.trigger('spawn');
    G.fx?.spawnFlash(_v2.set(p.x, pad.y, p.z), this.color);
    if (this.isLocal) G.audio?.play('respawn');
    emit('respawn', { actor: this });
  }

  // ------------------------------------------------------------------ damage
  damage(amount, attacker, source = 'weapon') {
    if (!this.alive || amount <= 0) return false;
    if (this.invuln > 0) return false;
    if (G.match?.stage?.damageGuard(this, amount, attacker, source)) return false;   // [b5-stagehooks] (inside a pipe)
    if (this.specialActive && this.specialActive.armor) amount *= 0.25;
    if (G.specials) { amount = G.specials.filterDamage(this, amount, attacker, source); if (!(amount > 0)) return false; }
    { const K = MAIN_KITS[this.weapon?.kind]; if (K?.damageTaken) { amount = K.damageTaken(this.weaponRunner, amount, attacker, source); if (!(amount > 0)) return false; } }   // kit armour (e.g. the mitts' leap)
    this.hp -= amount;
    this.lastDamage = 0;
    this.hurtFlash = Math.min(1, this.hurtFlash + amount / 60);
    if (attacker) this.lastAttacker = attacker;
    if (source !== 'ink') {
      // flinch toward the attacker: direction in the character's local frame (+z forward, +x to the character's left
      // in world terms = root space x). The object also coerces to the old numeric amplitude (valueOf) so an older
      // character.js that expects a number keeps working.
      let dx = 0, dz = 1;
      const src = attacker && attacker !== this ? attacker.pos : null;
      if (src) { dx = src.x - this.pos.x; dz = src.z - this.pos.z; }
      const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw);
      let lx = dx * cy - dz * sy, lz = dx * sy + dz * cy;
      const l = Math.hypot(lx, lz) || 1; lx /= l; lz /= l;
      const amp = clamp(amount / 60, 0.4, 1.2);
      this.character.trigger('hit', { x: lx, z: lz, amp, valueOf() { return amp; } });
      if (this.isLocal) rumble(this, clamp(amount / 110, 0.18, 0.7), clamp(amount / 80, 0.25, 0.8), 90 + Math.min(120, amount));
    }
    emit('damage', { victim: this, attacker, amount, source });
    if (this.hp <= 0) { this.splat(attacker, source); return true; }
    return false;
  }

  // (cutLeft: [b5-sprules] the share of the gauge a special ended just before this splat had left — specials.js body(),
  // the sea — else null)
  splat(attacker, cause = 'weapon', cutLeft = null) {
    if (!this.alive) return;
    this.alive = false;
    this.hp = 0;
    this.respawnTimer = PLAYER.respawnTime;
    this.stats.deaths++;
    // keep a share of the gauge (PLAYER.specialKeepOnSplat); [b5-sprules] a special cut short by the splat restarts the
    // gauge from that share of what was LEFT of it (G.specials.splatShare: its gauge as the HUD shows it, less what
    // carries on without you), not of a full one. Carried through respawn() (reset() zeroes it).
    const keep = PLAYER.specialKeepOnSplat ?? 0.5;
    const left = this.specialActive ? (G.specials?.splatShare?.(this) ?? 1) : cutLeft;
    this.special = left != null ? this.specialCost() * left * keep : Math.min(this.specialCost(), this.special) * keep;
    G.specials?.onSplat(this);
    this.specialActive = null;
    this.climbing = false;
    this.weaponRunner.onDeath();
    const col = attacker ? attacker.color : G.teamColors[this.enemyTeam];
    _v.copy(this.pos); _v.y += 0.6;
    G.fx?.splatted(_v, col);
    if (attacker) {
      attacker.stats.splats++;
      // burst into the attacker's ink
      _v.copy(this.pos); _v.y += 0.35;
      attacker.addTurf(G.paint.splat(_v, 1.7, attacker.team, { seed: Math.random() }));
    }
    this.character.setVisible(false);
    if (this.isLocal) rumble(this, 0.8, 0.6, 260);
    // assists (src/game/assists.js): judged here, where the splat is; the event carries the helpers (online `as`: their
    // net ids, so every screen credits the same players)
    const assists = G.assists ? G.assists.judge(this, attacker) : null;
    if (assists && assists.length) emit('splatted', { victim: this, attacker, cause, assists, as: G.assists.pack(assists) });
    else emit('splatted', { victim: this, attacker, cause });
  }

  // ------------------------------------------------------------------ update
  update(dt) {
    this.anim.time = G.time;
    // safety net: a non-finite position/velocity must never poison the camera or physics
    if (!Number.isFinite(this.pos.x + this.pos.y + this.pos.z + this.vel.x + this.vel.y + this.vel.z + this.yaw + this.smoothY)) {
      console.warn('[inkwave] non-finite actor state recovered', this.name);
      this.superJumpState = null; this.specialActive = null; this.yaw = 0; this.yawVel = 0; this.smoothY = 0; this.smoothYV = 0;
      if (this.alive) this.respawn(); else { this.pos.copy(G.level.spawnPads[this.team]); this.vel.set(0, 0, 0); }
    }
    if (!this.alive) {
      this.respawnTimer -= dt;
      if (this.respawnTimer <= 0 && G.match?.canRespawn()) this.respawn();
      return;
    }
    const SM = G.match?.stage;   // [b5-stagehooks] a stage module may own the body this frame (a pipe ride): it moved us
    if (SM && SM.ownsBody(this, dt)) { this._finishFrame(dt); return; }
    holdMark(this);   // [b5-caldera] where it stands before its own moves (bubbleHold.js)
    const P = PLAYER;
    const intent = this.intent;
    const prev = this._prevIntent;
    const firePressed = intent.fire && !prev.fire;
    const jumpPressed = intent.jump && !prev.jump;
    const subReleased = !intent.sub && prev.sub;
    const subPressed = intent.sub && !prev.sub;   // [b5-sub-dash] (onPress subs: trySubPress below)
    const specialPressed = intent.special && !prev.special;
    if (intent.squid && !prev.squid) this._squidPressT = G.time;
    if (firePressed) this._firePressT = G.time;
    if (intent.sub && !prev.sub) this._subPressT = G.time;
    prev.fire = intent.fire; prev.jump = intent.jump; prev.sub = intent.sub; prev.special = intent.special; prev.squid = intent.squid;

    this.invuln = Math.max(0, this.invuln - dt);
    this.lastDamage += dt; this.lastFire += dt; this.landT += dt; this.kidT += dt;
    this.hurtFlash = Math.max(0, this.hurtFlash - dt * 0.6);
    this.inkWarnCd -= dt;
    const wr = this.weaponRunner, dashing0 = wr.dashT > 0 && this.grounded;   // [b5-sub-dash] a jump pressed mid ground dash waits for its end
    this.jumpBuffer = jumpPressed ? P.jumpBuffer : dashing0 ? this.jumpBuffer : Math.max(0, this.jumpBuffer - dt);
    this.fireBuffer = firePressed ? P.fireBuffer : Math.max(0, this.fireBuffer - dt);
    this.hardLand = Math.max(0, this.hardLand - dt / P.hardLandTime);

    // aim vector from yaw/pitch
    const cp = Math.cos(this.aimPitch);
    this.aimDir.set(Math.sin(this.aimYaw) * cp, Math.sin(this.aimPitch), Math.cos(this.aimYaw) * cp);

    // ---- super jump / specials in progress own the body
    if ((this.roofT || this.roofHeld) && (this.superJumpState || this.specialActive?.body || this.specialActive?.pin || this.specialActive?.hang > 0)) this._roofOff();   // [b5-caldera] (review 9: the hold ends)
    if (this.superJumpState) { this._updateSuperJump(dt); this._finishFrame(dt); return; }
    const spx = this.specialActive;
    if (spx && spx.body) { if (wr.dashT > 0) wr.endDash();   // [b5-sub-dash] a body phase ends a dash (never paused, then resumed)
      this._updateSpecial(dt); if (this.alive && !(SM && SM.kill(this))) this._finishFrame(dt); return; }   // [b5-stagehooks] kill: the lava
    if (specialPressed && this.specialReady()) { this._startSpecial(); this._finishFrame(dt); return; }
    if (this.carry && (specialPressed || (intent.sub && this._subPressT === G.time))) emit('sub:cantuse', { actor: this, kind: 'karp' });   // [b5-karp] "Can't use your kit while carrying"

    // ---- form: squid while the swim button is held. Swim + fire / sub held together → the most recent press wins, so
    // diving mid-spray and popping out of the ink to shoot or throw both work instantly (the pop-out shot is buffered,
    // never lost). Swim pressed over a busy weapon — charging, a stream, a wind-up, a sub held to throw — drops it and
    // dives (a dodge roll / the post-roll turret still finish first).
    const fireWins = (intent.fire || this.fireBuffer > 0) && this._firePressT >= this._squidPressT;
    const subWins = (intent.sub || subReleased) && this._subPressT >= this._squidPressT;   // (the release frame throws, then dives)
    const swimWins = intent.squid && !fireWins && !subWins && !(spx && spx.noSquid);
    if (swimWins && this.form !== 'squid') this.weaponRunner.cancelForSwim();
    const wantSquid = swimWins && !this.weaponRunner.busy();
    if (wantSquid !== (this.form === 'squid')) {
      this.form = wantSquid ? 'squid' : 'kid';
      if (!wantSquid) this.kidT = 0;
      if (this.isLocal || this._nearCamera()) G.audio?.play(wantSquid ? 'squid_in' : 'squid_out', { pos: this.pos, volume: this.isLocal ? 0.8 : 0.5 });
      if (wantSquid && this.groundTeam === 1) G.fx?.burst(_v.copy(this.pos).setY(this.pos.y + 0.1), _v2.set(0, 1, 0), this.color, { count: 8, speed: 2.5, size: 0.07 });
    }
    const isSquid = this.form === 'squid';

    // ---- surface under feet (from last frame's ground probe; position hasn't moved since)
    this._surface();
    this.submerged = isSquid && this.grounded && this.groundTeam === 1;
    // enemy ink: slows and hurts — unless a special makes you ink-proof (kraken, crab tank, force field)
    const onEnemy = this.grounded && this.groundTeam === 2 && !this.submerged && !(spx && spx.inkProof);
    this.onEnemy = onEnemy;

    // ---- wall climb (squid on own-ink wall, pushing into it)
    this._updateClimb(dt, isSquid);

    // ---- horizontal movement (a dodge roll owns it while it lasts: twins override the velocity here, dualies inside
    // _horizontal via dodgeVel)
    if (spx) G.specials.move?.(this, spx, dt);
    if (!this.climbing) this._horizontal(dt, isSquid, onEnemy);
    const dv = this.weaponRunner.dodgeVelocity(_dodgeV);
    if (dv) { this.vel.x = dv.x; this.vel.z = dv.z; }
    const kick = this.carry && this.carry.kick && (this.carry.kick.x || this.carry.kick.z) ? this.carry.kick : null;   // [b5-karp] the Carp Shot's knockback, after the movement model
    if (kick) { this.vel.x += kick.x; this.vel.z += kick.z; }

    // ---- dodge roll (twin pistols / dualies): jump pressed while firing and moving rolls instead of jumping. The
    // runner's tryDodge dispatches by weapon kind (it spends the ink, triggers the character's roll, emits the FX events)
    // (not while a special holds the weapon: the runner isn't updated then, so a roll would never run out)
    // [b5-zipcheer] a special that makes ink go further (its def.inkUse — the Zipline's 0.7; not sonar's inkMul, which is for its victims): the weapon runs on a tank 1 / inkMul
    // as big, so every cost and every "enough ink?" check comes to inkMul of what it was (here and round the weapon below)
    const inkMul = spx?.def?.inkUse || 1;
    if (inkMul !== 1) this.ink /= inkMul;
    // [b5-sub-dash] an onPress sub (the Dash Pellet, SPEC §0.5): the press acts here, before the move, so the press frame
    // already moves; while a dash runs it owns the horizontal velocity (enemy ink never slows it)
    wr.trySubPress(intent.sub, subPressed);
    { const dsv = wr.dashVelocity(_dashV, dt); if (dsv) { this.vel.x = dsv.x; this.vel.z = dsv.z; } }
    const dashing = wr.dashT > 0;
    if (this.jumpBuffer > 0 && !isSquid && !this._spWeapon && !this.carry && this.weaponRunner.tryDodge(intent)) this.jumpBuffer = 0;   // [b5-karp] (no roll while carrying)
    // kit weapons (kits/*.js) may take the jump press instead: MAIN_KITS[kind].jump(runner, intent) → true swallows it
    // (Sponge Mitts: fire + jump charges a leap; jump lets go of a wall)
    const onRoof = this.grounded && this.ground.hit && this.ground.block >= 0 && this.isRoofFor(G.level.blocks[this.ground.block]);   // [b5-karp] isRoofFor
    if (this.jumpBuffer > 0 && !isSquid && !dashing && !this.carry && !onRoof && MAIN_KITS[this.weapon.kind]?.jump?.(this.weaponRunner, intent)) this.jumpBuffer = 0;   // [b5-karp] (no Mitts leap while carrying) [b5-caldera] (nor off a roof: the roof gate below holds for a kit's jump too)
    if (inkMul !== 1) this.ink *= inkMul;

    // ---- jump (buffered, with coyote time). An off-limits top (a roof) is no ground to jump from: you slide off it, and
    // no coyote jump carries off its edge either (perches, railings and swim-jumps are ground as usual)
    // ([b5-sub-dash] none during a dash, and no coyote jump off a dash: it never gains height)
    this.coyote = this.grounded && !onRoof ? P.coyoteTime : onRoof || (dashing && !this.grounded) ? 0 : this.coyote - dt;
    let jumped = false;
    if (this.jumpBuffer > 0 && ((this.grounded && !onRoof) || this.coyote > 0) && !this.climbing && !dashing) {
      let jv = this.submerged ? P.swimJumpVel : P.jumpVel;
      if (onEnemy) jv *= 0.72;
      this.vel.y = jv;
      this.grounded = false; this.coyote = 0; this.jumpBuffer = 0;
      jumped = true;
      this.character.trigger('jump');
      if (this.submerged) G.fx?.burst(_v.copy(this.pos), _v2.set(0, 1, 0), this.color, { count: 10, speed: 3.5, size: 0.08 });
      if (this.isLocal || this._nearCamera()) G.audio?.play(this.submerged ? 'swim_splash' : 'jump', { pos: this.pos, volume: 0.6 });
      emit('actor:jump', { actor: this, surface: this.groundTeam, swim: this.submerged });
    }

    // ---- integrate + collide (feet + body). [b5-sub-dash] a dash moves in substeps of ≤ 0.2 m (SPEC D1.3), so no wall,
    // curtain, canopy, bubble, shell or spawn barrier is ever passed through at any frame rate
    const fastN = dashing ? 0 : this._fastN(dt);   // [b5-int3] DECISIONS #22: a Twinfire roll / a Mitts leap in the dash's steps
    if (dashing) this._dashSteps(dt, isSquid, jumped);
    else if (fastN > 1) this._fastSteps(dt, isSquid, jumped, fastN);
    else this._integrate(dt, isSquid, jumped);
    if (kick) { this.vel.x -= kick.x; this.vel.z -= kick.z; const k = Math.exp(-dt / BAZOOKARP.gun.kickTau); kick.x *= k; kick.z *= k; if (Math.abs(kick.x) + Math.abs(kick.z) < 0.02) kick.set(0, 0, 0); }   // [b5-karp]
    if (!dashing && !(fastN > 1)) {   // (the substep loops ran these in every substep)
      G.subs?.blockActor(this);
      this._spawnBarrier();
    }
    if (wr.dashT <= 0 && (this.grounded || this.climbing)) wr.airDashUsed = false;   // [b5-sub-dash] the air dash comes back on landing / a climb

    // ---- ink / hp
    if (onEnemy) {
      if (this.damageFromInk < P.enemyInkDamageCap && this.invuln <= 0 && !(this.status.shield > 0)) {
        const d = Math.min(P.enemyInkDps * dt, P.enemyInkDamageCap - this.damageFromInk);
        this.damageFromInk += d;
        this.hp = Math.max(1, this.hp - d);
        this.hurtFlash = Math.min(1, this.hurtFlash + dt * 0.5);
      }
      this.lastDamage = Math.min(this.lastDamage, 0.4);
    } else {
      this.damageFromInk = Math.max(0, this.damageFromInk - dt * 30);
    }
    if (this.lastDamage > P.regenDelay && this.hp < P.hp) {
      this.hp = Math.min(P.hp, this.hp + (this.submerged ? P.regenRateSwim : P.regenRate) * dt);
    }
    const wasFull = this.ink >= P.inkMax;
    const st = this.status;
    if (st.track > 0) st.track = Math.max(0, st.track - dt);
    if (st.reveal > 0) st.reveal = Math.max(0, st.reveal - dt);
    if (st.poison > 0) { st.poison = Math.max(0, st.poison - dt); this.ink = Math.max(0, this.ink - SUBS.mist.inkDrain * dt); }
    // a weapon's ink recovery delay (the Tideline Bow's 0.33 s): that long after a shot the tank doesn't refill at all,
    // in any form (swimming too); then the usual rules (the kid's idle delay still counts from the shot).
    // poisoned: no idle refill at all and half-speed refill while swimming, so the drain is felt
    if (this.lastFire < (this.weapon?.inkRecoveryDelay || 0)) { /* the tank waits */ }
    else if (this.submerged || this.climbing) this.ink = Math.min(P.inkMax, this.ink + P.inkRefillSwim * (st.poison > 0 ? 0.5 : 1) * dt);
    else if (st.poison > 0) { /* drain only */ }
    else if (!isSquid && this.lastFire > P.inkRefillDelay && !this.weaponRunner.busy()) this.ink = Math.min(P.inkMax, this.ink + P.inkRefillKid * dt);
    else if (isSquid) this.ink = Math.min(P.inkMax, this.ink + P.inkRefillKid * 0.5 * dt);
    if (!wasFull && this.ink >= P.inkMax && this.isLocal) G.audio?.play('refill_full', { volume: 0.5 });

    // ---- weapons (a squid → kid pop-out holds the first shot for emergeDelay; a tap during it is buffered, not lost)
    let fire = false, pressed = false;
    if (!isSquid && this.kidT >= P.emergeDelay) {
      const buffered = this.fireBuffer > 0;
      fire = intent.fire || buffered;
      pressed = firePressed || buffered;
      this.fireBuffer = 0;
    }
    const winp = { fire, firePressed: pressed, sub: intent.sub && !isSquid, subReleased: subReleased && !isSquid };
    const inkBefore = this.ink;
    if (inkMul !== 1) this.ink /= inkMul;   // [b5-zipcheer] (see above)
    // specials that replace the main weapon (zooka, stamp, blower, crab …) take the trigger; others may take the sub
    this._spWeapon = !!(spx && G.specials.weapon(this, spx, dt, winp));
    if (this.carry) this._spWeapon = !!G.karpGun?.update(this, dt, winp) || true;   // [b5-karp] the trigger drives the Carp Shot; no main, no sub
    if (!this._spWeapon) this.weaponRunner.update(dt, winp);
    else if (this.weaponRunner.dodgeT > 0 || this.weaponRunner.dodge) this.weaponRunner.endDodge();   // (never a roll frozen mid-slide)
    if (inkMul !== 1) this.ink *= inkMul;
    // sonar-revealed players burn ink faster
    if (st.reveal > 0 && this.ink < inkBefore) this.ink = Math.max(0, this.ink - (inkBefore - this.ink) * (SPECIALS.sonar.inkMul - 1));
    if (this.specialActive) G.specials.tick(this, this.specialActive, dt);
    if (!this.alive) return;

    if (SM && SM.kill(this)) return;   // [b5-stagehooks] a stage module's own hazard (the lava) splats first
    // ---- fall into the sea
    // the sea: below the waterline with no deck underneath (dry-dock trenches sit below sea level and are safe)
    if (this.pos.y < P.fallDeathY && G.level.groundHeight(this.pos.x, this.pos.z, this.pos.y + 0.6) === -Infinity) {
      G.fx?.burst(_v.copy(this.pos).setY(P.waterY + 0.05), _v2.set(0, 1, 0), new THREE.Color('#bfe9ff'), { count: 18, speed: 5, size: 0.1 });
      G.audio?.play('splat_big', { pos: this.pos });
      this.splat(this.lastDamage < 4 ? this.lastAttacker : null, (SM && SM.fallCause(this)) || 'water');   // [b5-stagehooks] (a fall into the lava's chutes)
      return;
    }

    this._finishFrame(dt);
  }

  _nearCamera() {
    const c = G.rig?.gameCam || G.camera; if (!c) return false;
    return c.position.distanceToSquared(this.pos) < 30 * 30;
  }

  // Paint under the feet: 0 dry, 1 own ink, 2 enemy ink (only while grounded).
  _surface() {
    const g = this.ground;
    if (this.grounded && g.hit && g.face >= 0) {
      const t = G.paint.sample(g.face, g.u, g.v);
      this.groundTeam = t === 0 ? 0 : (t - 1 === this.team ? 1 : 2);
    } else if (this.grounded && g.hit && this._dynPaint(g.block)) {
      const t = this._dynPaint(g.block).groundTeam(this.pos);   // a moving block's own ink: the tower's deck, a hedge top
      this.groundTeam = t === 0 ? 0 : (t - 1 === this.team ? 1 : 2);
    } else this.groundTeam = 0;
  }
  // the ink of block id when it's a dynamic block that keeps its own (towerPaint.js BoxPaint: Tower Command's platform,
  // a sprout pod's hedge), else null
  _dynPaint(bid) { const b = bid >= 0 ? G.level?.blocks[bid] : null; return (b && b.dynamic && b.inkPaint) || null; }
  // our ink on a wall we raycast (a level face, or a moving block's wall)?
  _wallInk(h) {
    if (h.face >= 0) return G.paint.sample(h.face, h.u, h.v) - 1 === this.team;
    const P = this._dynPaint(h.block);
    return !!P && P.wallTeam(h.point, h.normal) - 1 === this.team;
  }

  // Legacy probe (super jump charge / external callers): refresh ground + surface at the current position.
  _probeGround() {
    const gh = G.physics.groundProbe(this.pos.x, this.pos.y, this.pos.z, 0.4, 0.35, PLAYER.footRadius, this.ground, this.form === 'squid');
    if (gh.hit) {
      const t = gh.face >= 0 ? G.paint.sample(gh.face, gh.u, gh.v) : this._dynPaint(gh.block) ? this._dynPaint(gh.block).groundTeam(this.pos) : 0;
      this.groundTeam = t === 0 ? 0 : (t - 1 === this.team ? 1 : 2);
    }
    else this.groundTeam = 0;
  }

  // ------------------------------------------------------------------ horizontal movement model
  _horizontal(dt, isSquid, onEnemy) {
    const P = PLAYER;
    // while a dualies dodge roll runs, the weapon runner owns horizontal velocity; in the post-roll lock you're a
    // planted turret (twins: dodgeVelocity is applied by update() after this)
    if (this.weaponRunner.dodgeVel(this.vel)) return;
    const mv = this.grounded && this.weaponRunner.lockT > 0 ? _ZERO_MOVE : this.intent.move;
    const mh = Math.hypot(mv.x, mv.z);
    const mag = Math.min(1, mh);
    const vx = this.vel.x, vz = this.vel.z;
    const sp = Math.hypot(vx, vz);
    // ---- airborne: vector steering with light air control (momentum is kept)
    if (!this.grounded) {
      let target, accel, decel;
      if (isSquid) { target = Math.max(P.squidDrySpeed, sp); accel = P.squidAirAccel; decel = P.squidAirDecel; }
      else { target = Math.max(this.carry ? P.runSpeed * BAZOOKARP.speedMul : this.specialActive?.speed ?? this.weaponRunner.moveSpeed(), P.airMinSpeed); accel = P.airAccel; decel = P.airDecel; }   // [b5-karp] (a carrier: PLAYER's speed × 0.8, never the weapon's)
      const tvx = mh > 0.01 ? (mv.x / mh) * target * mag : 0, tvz = mh > 0.01 ? (mv.z / mh) * target * mag : 0;
      const dvx = tvx - vx, dvz = tvz - vz, dl = Math.hypot(dvx, dvz);
      const rate = (mh > 0.01 ? accel : decel) * dt;
      if (dl <= rate) { this.vel.x = tvx; this.vel.z = tvz; } else { this.vel.x += (dvx / dl) * rate; this.vel.z += (dvz / dl) * rate; }
      return;
    }
    // ---- grounded: speed + heading model
    let vt, A, aIn, inKnee, outKnee, D, dMin, dKnee, W;
    if (isSquid && this.submerged) {
      vt = P.swimSpeed; A = P.swimAccel; aIn = P.swimAccelIn; inKnee = 3; outKnee = P.swimOutKnee; D = P.swimDecel; dMin = 0.5; dKnee = 4; W = P.swimTurn;
    } else if (isSquid) {
      vt = P.squidDrySpeed; A = P.squidAccel; aIn = 0.6; inKnee = 1; outKnee = 0.3; D = P.squidDecel; dMin = 0.5; dKnee = 2; W = P.squidTurn;
    } else {
      vt = this.carry ? (G.karpGun?.charging(this) ? BAZOOKARP.chargeWalk : P.runSpeed * BAZOOKARP.speedMul) : this.weaponRunner.moveSpeed(); A = P.runAccel; aIn = P.runAccelIn; inKnee = P.runInKnee; outKnee = P.runOutKnee;   // [b5-karp]
      D = P.runDecel; dMin = P.runDecelMin; dKnee = P.runDecelKnee; W = P.turnRate;
      if (this.hardLand > 0) vt *= 1 - (1 - P.hardLandSlow) * this.hardLand;
    }
    const spx = this.specialActive;
    if (spx && spx.speed != null) { vt = spx.speed; if (spx.accel) { A = spx.accel; aIn = 1; D = Math.max(D, spx.accel); } }
    if (this.carry && isSquid) vt *= BAZOOKARP.speedMul;   // [b5-karp] swimming / squid on dry ground × 0.8
    if (onEnemy) { vt = Math.min(vt, P.enemyInkSpeed * (this.carry ? BAZOOKARP.speedMul : 1)); A = Math.min(A, P.enemyInkAccel); D = Math.max(P.enemyInkDecel, 0); }
    if (this.status.poison > 0) vt *= SUBS.mist.slow;
    if (this.status.reveal > 0) vt *= SPECIALS.sonar.slow;
    if (mh < 0.01) {
      // brake: strong at speed, easing into the stop
      if (sp < 1e-4) { this.vel.x = 0; this.vel.z = 0; return; }
      const d = D * (dMin + (1 - dMin) * smoothstep(0, dKnee, sp)) * dt;
      const k = Math.max(0, sp - d) / sp;
      this.vel.x *= k; this.vel.z *= k;
      return;
    }
    const tx = mv.x / mh, tz = mv.z / mh, vts = vt * mag;
    let dx = tx, dz = tz;
    if (sp > 0.05) { dx = vx / sp; dz = vz / sp; }
    const cosA = clamp(dx * tx + dz * tz, -1, 1);
    const ang = Math.acos(cosA);
    if (sp > 0.5 && ang > P.reverseAngle) {
      // plant-and-reverse: brake through zero toward the new direction
      const tvx = tx * vts, tvz = tz * vts, ex = tvx - vx, ez = tvz - vz, el = Math.hypot(ex, ez);
      const r = Math.max(P.reverseDecel, D) * dt * (onEnemy ? 0.5 : 1);
      if (el <= r) { this.vel.x = tvx; this.vel.z = tvz; } else { this.vel.x += (ex / el) * r; this.vel.z += (ez / el) * r; }
      return;
    }
    // heading slews toward the input (faster when slow) — turns carve at full speed instead of dipping
    const wmax = W * (1 + P.turnRateSlow * (1 - smoothstep(0, vt, sp)));
    const rot = Math.min(ang, wmax * dt);
    if (rot > 1e-6) {
      const s = (dz * tx - dx * tz) >= 0 ? 1 : -1;
      const c = Math.cos(rot * s), sn = Math.sin(rot * s);
      const nx = dx * c + dz * sn, nz = -dx * sn + dz * c;
      dx = nx; dz = nz;
    }
    let ns;
    if (sp < vts) {
      const a = A * (aIn + (1 - aIn) * smoothstep(0, inKnee, sp)) * clamp((vts - sp) / (outKnee * vt), P.runOutMin, 1);
      ns = Math.min(vts, sp + a * dt);
    } else {
      // over speed (swim exit glide, entering enemy ink, starting to fire): shed it at the brake rate
      ns = Math.max(vts, sp - D * (dMin + (1 - dMin) * smoothstep(0, dKnee, sp - vts)) * dt);
    }
    this.vel.x = dx * ns; this.vel.z = dz * ns;
  }

  // ------------------------------------------------------------------ character controller
  _integrate(dt, isSquid, jumped) {
    const P = PLAYER;
    if (this.climbing) {
      this.pos.addScaledVector(this.vel, dt);
      G.physics.collideBody(this.pos, P.radius, P.squidBodyLift, P.squidHeight, this.contacts, false, true);
      if (this.contacts.ceiling && this.vel.y > 0) this.vel.y = 0;
      this.grounded = false;
      this.airTime = 0;
      return;
    }
    const wasGrounded = this.grounded && !jumped;
    // zipline: clinging to where the tether landed (weapon still usable). Kit weapons can hang the kid too: runner.kit.hang
    // (Sponge Mitts: stuck to a wall after a leap) — kid form only, and never while a special runs
    const kitHang = !this.specialActive && this.form === 'kid' && !!this.weaponRunner.kit?.hang;
    // [b5-zipcheer] pin: held up in the air (the Cheer Orb's lift, src/game/sp-cheer.js): the special put the body where it
    // goes this frame (its move hook) and says how fast it went there (pinVel: the animation, the online tick)
    if (this.specialActive && this.specialActive.pin) {
      this.vel.copy(this.specialActive.pinVel || _ZERO_MOVE); this.grounded = false; this.airTime = 0;
      return;
    }
    if ((this.specialActive && this.specialActive.hang > 0) || kitHang) {
      this.vel.set(0, 0, 0); this.grounded = false; this.airTime = 0;
      return;
    }
    // off-limits tops (roofs, crane tops …): nobody can stand there — you slide off
    const rb = wasGrounded && this.ground.hit && this.ground.block >= 0 ? G.level.blocks[this.ground.block] : null;
    if (rb && this.isRoofFor(rb)) this._roofSlide(rb, dt); else if (this.roofT || this.roofHeld) this._roofOff();   // [b5-karp] isRoofFor [b5-caldera] _roofOff
    // balancing on a railing: the feet settle onto its line (unless you're stepping off it)
    if (rb && rb.rail && !isSquid) this._railCentre(rb, dt);
    if (wasGrounded) {
      // follow the ground plane: the vertical component keeps the feet on the surface at the current horizontal speed
      const n = this.groundN;
      this.vel.y = -(this.vel.x * n.x + this.vel.z * n.z) / Math.max(0.35, n.y);
    } else {
      let g = P.gravity;
      if (this.vel.y < 0) g *= P.fallGravityMul;
      if (Math.abs(this.vel.y) < P.apexBand) g *= P.apexGravityMul;
      { const wr = this.weaponRunner; if (this.vel.y < 0 && wr.dashT > 0 && wr.dashAirRule) g *= wr.dashGrav ?? 1; }   // [b5-sub-dash] an air dash flattens the fall (never the rise: no height gain)
      this.vel.y = Math.max(-P.maxFall, this.vel.y - g * dt);
    }
    const prevY = this.pos.y;
    this.pos.addScaledVector(this.vel, dt);
    this._resolve(isSquid, prevY, wasGrounded);
  }

  // [b5-sub-dash] a dash's frame (SPEC D1.3): `_integrate → blockActor → _spawnBarrier` in n = ceil(|v_h| dt / substep)
  // substeps of ≤ 0.2 m — less than the body's radius, a curtain's half-width or a canopy's band, so the body is always
  // pushed back out the side it came from. The velocity is set once, before them (a wall met removes what goes into it,
  // the rest slides on); `jumped` reaches the first only; airTime grows by one frame's 1/60 when it was airborne in every
  // substep (_resolve adds 1/60 a call). From the substep it's off the ground, the air rules: vy clamped to
  // [airVyMin, airVyMax] once, and it counts as the air dash (gravity × airGravMul while falling: _integrate)
  // [b5-int3] DECISIONS #22: the Twinfire roll and the Mitts leap take the dash's sub-step rule. At a low frame rate one
  // frame's move (a roll's opening ~20 m/s, a pounce's up to ~20) carried the body more than its radius past a thin wall's
  // middle, and the push-out finished the crossing on the far side. A frame whose move is over SUBS.dash.substep (0.2 m)
  // runs in that many even substeps — _integrate, blockActor (curtains, canopies, the shell) and the spawn barrier in each
  // — with the jump on the first only and airTime grown by one frame's 1/60 once (as _dashSteps). 0 or 1: one plain step.
  _fastN(dt) {
    const wr = this.weaponRunner, k = wr.kit;
    if (!(wr.dodgeT > 0 || wr.dodge || (k && k.mitts && k.leaping))) return 1;
    return Math.ceil((Math.hypot(this.vel.x, this.vel.z) * dt) / (SUBS.dash?.substep || 0.2));
  }
  _fastSteps(dt, isSquid, jumped, n) {
    const air0 = this.airTime;
    let air = true;
    for (let i = 0; i < n; i++) {
      this._integrate(dt / n, isSquid, jumped && i === 0);
      G.subs?.blockActor(this);
      this._spawnBarrier();
      if (this.grounded) air = false;
    }
    if (air) this.airTime = air0 + 1 / 60;
    this.weaponRunner.fastSteps = n;   // (tests)
  }
  _dashSteps(dt, isSquid, jumped) {
    const wr = this.weaponRunner, D = SUBS.dash;
    const airRule = () => { if (!this.grounded && !wr.dashAirRule) { wr.dashAirRule = true; wr.airDashUsed = true; this.vel.y = clamp(this.vel.y, D.airVyMin, D.airVyMax); } };
    const n = Math.max(1, Math.ceil((Math.hypot(this.vel.x, this.vel.z) * dt) / (D.substep || 0.2)));
    const air0 = this.airTime;
    let air = true;
    this._dashFlat = true;   // (no height from collisions either: pressed into a ledge's corner at 29 m/s, the body's push-out
                             // along the corner's normal would walk it up over the top a little every substep)
    for (let i = 0; i < n; i++) {
      airRule();
      this._integrate(dt / n, isSquid, jumped && i === 0);
      G.subs?.blockActor(this);
      this._spawnBarrier();
      if (this.grounded) air = false;
    }
    this._dashFlat = false;
    airRule();
    if (air) this.airTime = air0 + 1 / 60;
    wr.dashSteps = n;   // (tests)
    wr.tickDash(dt);
  }
  // [b5-sub-dash] an airborne dash substep whose body was pushed UP by a floor-like face (collideBody: a slope gentler than
  // ~17°, or a top's face; steeper ones push it sideways under _dashFlat): it lands on what's under its feet, within the
  // ledge assist as any landing, instead of riding up the face while still airborne. At dash speed that ride raised the
  // feet 0.1–0.25 m over a plain hop's reach before the assist landed them (dash-reach.js: lockgate's cart ramp, 1.93 m
  // over the start; saltpan's pitched shed roof, 2.13 m; a plain hop from the same spots 1.79 / 1.90). False (no ground
  // under the feet in reach): the push stands, as before.
  _dashLand(isSquid, prevY, y0, gh) {
    const P = PLAYER, top = Math.max(prevY, y0);
    G.physics.groundProbe(this.pos.x, y0, this.pos.z, (top - y0) + P.ledgeAssist, 0.02, P.footRadius, gh, isSquid);
    if (!isSquid) this._railFeet(gh, y0 - 0.02, top + P.ledgeAssist);
    if (!gh.hit || gh.y < y0 - 0.02 || gh.y > top + P.ledgeAssist + 1e-3) return false;
    const pop = gh.y - prevY;
    this.pos.y = gh.y;
    if (pop > 0.035) this.smoothY -= pop;
    return true;
  }

  // Standing on a roof block: pushed toward its nearest edge (a pitched top: downhill), picking up speed until you drop
  // off. The direction sticks for the whole slide (adjacent roof boxes would otherwise push back and forth at a seam);
  // blocked by a wall for a moment → turn 90° and try the next way out. Input still steers across the slide.
  // [b5-int3] the way off: the block's nearest edge (a pitched top: downhill) unless that way doesn't get off the roof within
  // 8 m (a wall, or another roof block running on) and another does sooner — then that one (_roofExit). Blocked for a
  // moment: the next nearest way off, else a quarter turn. (dash-reach.js, calamari: a kid on the 2 m wide hill-wall top
  // slid its 'nearest edge' onto the next roof block, into the hill, a quarter turn into a building, then 16 m along the
  // wall — still on it after 3 s; the way off, a 1 m step to the street below, was never tried)
  _roofSlide(b, dt) {
    const n = b.axes[1];
    if (!this.roofDir || !this.roofT) {
      this.roofDir = new THREE.Vector3(); this.roofStall = 0; this.roofP = this.pos.clone();
      if (n.y < 0.995) this.roofDir.set(n.x, 0, n.z).normalize();
      else {
        const ax = b.axes[0], az = b.axes[2], dx = this.pos.x - b.center.x, dz = this.pos.z - b.center.z;
        const lx = dx * ax.x + dz * ax.z, lz = dx * az.x + dz * az.z;
        const s = (b.half.x - Math.abs(lx) < b.half.z - Math.abs(lz)) ? [ax, Math.sign(lx) || 1] : [az, Math.sign(lz) || 1];
        this.roofDir.set(s[0].x * s[1], 0, s[0].z * s[1]);
      }
      // [b5-int3] that way, unless it doesn't get off within 8 m and another does — or, on a flat top, another gets off over
      // 0.3 m sooner (a row of off-limits tops a footprint apart: crossmarket's balconettes 0.75 m apart slid a kid off the
      // end of one onto the next and back, the way off their open front 0.3 m away)
      this._rxHz = false; this.roofHeld = this.roofHeldSum = 0;   // [b5-caldera] (_rxHz: set when a way off is refused for its landing, _roofLandWet)
      const e0 = this._roofExitDist(this.roofDir.x, this.roofDir.z);
      if (e0 === Infinity) { if (this._roofExit(b, null, this.roofDir) === Infinity && this._rxHz) this._roofHold(); }   // [b5-caldera] (every way off lands in the lava)
      else if (n.y >= 0.995 && this._roofExit(b, null, _rxA) < e0 - 0.3) this.roofDir.copy(_rxA);
      this.roofHz = !!G.match?.stage?.h.wet.length;   // [b5-caldera] (a stage with a hazard: the slide owns the move, below)
    }
    const d = this.roofDir;
    if (this.roofHeld > 0) { this._roofHeldStep(b, dt); return; }   // [b5-caldera] (held: _roofHeldStep)
    this.roofT = (this.roofT || 0) + dt;
    const moved = (this.pos.x - this.roofP.x) * d.x + (this.pos.z - this.roofP.z) * d.z;
    this.roofP.copy(this.pos);
    this.roofStall = this.roofT > 0.1 && moved < 0.3 * dt ? this.roofStall + dt : 0;
    if (this.roofStall > 0.25) { this._rxHz = false; if (this._roofExit(b, d, d) === Infinity) { if (!this._rxHz) d.set(-d.z, 0, d.x); else if (d.x || d.z) this._roofHold(); } this.roofStall = 0; }   // [b5-int3] (the next way off) [b5-caldera] (none but into the lava: held)
    const want = Math.min(9, 3 + 14 * this.roofT);
    const along = this.vel.x * d.x + this.vel.z * d.z;
    // [b5-caldera] on a stage with a hazard (the lava) the slide owns the move: along the way off it checked, at its speed or
    // a run's, nothing across it (a landing's drift or a steer across the slide threw kids off a cover's lava side onto a
    // narrow coping and past it, review 7); held (no way off but into the lava): _roofHeldStep
    if (this.roofHz) { if (d.x || d.z) { const v = Math.max(want, Math.min(along, 6.5)); this.vel.x = d.x * v; this.vel.z = d.z * v; } }
    else if (along < want) { this.vel.x += d.x * (want - along); this.vel.z += d.z * (want - along); }
  }
  // [b5-caldera] every way off lands in the lava: held where it is (review 8, the lead's rule: no perch, no fling). The slide's
  // clock stays at its start while held (a re-check judges, and a slide launches, at the slow push 3 m/s); every 0.25 s the
  // ways off are looked at again (one dry now: the slide starts along it), and after 0.6 s (the player sees what happened)
  // the stage rescues the kid (G.match.stage.rescue: the nearest dry node within 6 m, a brief invulnerability; lava.js)
  _roofHold() { this.roofDir.set(0, 0, 0); this.vel.x = 0; this.vel.z = 0; this.roofT = 1e-3; if (!(this.roofHeld > 0)) this.roofHeld = 1e-4; }
  // (review 9) the slide and its hold end together wherever they end — off the roof, a super jump, a special that owns the
  // body: a hold left any other way than the rescue kept roofHeld, and the HUD's line stuck on NO FOOTING → rescued
  _roofOff() { this.roofT = 0; this.roofDir = null; this.roofHeld = this.roofHeldSum = 0; }
  _roofHeldStep(b, dt) {
    const h0 = this.roofHeld, s0 = this.roofHeldSum || 0, q = Math.floor((h0 + dt) / 0.25) > Math.floor(h0 / 0.25);
    this.roofT = 1e-3; this.vel.x = 0; this.vel.z = 0; this.roofHeld += dt; this.roofHeldSum = s0 + dt;
    if (q && this._roofExit(b, null, _rxA) < Infinity) { this.roofDir.copy(_rxA); this.roofHeld = 0; this.roofStall = 0; this.roofP.copy(this.pos); return; }
    if (this.roofHeldSum >= 0.6 && (s0 < 0.6 || q) && G.match?.stage?.rescue(this)) { this.roofHeld = this.roofHeldSum = 0; this.roofT = 0; this.roofDir = null; }   // (0.6 s held in all on this top)
  }

  // [b5-int3] how far along (dx, dz) a kid sliding from here gets off the roof it's on: the first 0.3 m step where no part
  // of its footprint is over an off-limits top (a drop — over 0.6 m down, or none — or a top that isn't off-limits for it)
  // and stays so for the next 0.6 m (it is still sliding on as it drops) — Infinity when a wall (knee or chest high) shuts
  // that way first, or none within 8 m
  _roofExitDist(dx, dz, maxD = 8) {
    const FOOT = PLAYER.footRadius;   // [b5-int3]
    const y = this.pos.y, O = _rxO, D = _rxD, H = _rxH, L = G.level;
    // [b5-caldera] on a stage with a hazard, from the roof top under the feet there (ry: a chain of tops at 7.6–7.9 m walked a kid
    // into a 0.4 m lip unseen from its start's height, which turned it over the outer wall) and from a lip the slide can't step
    const hz = !!G.match?.stage?.h.wet.length, WH = hz ? _RX_WH : _RX_W0;
    const wall = (px, pz) => { D.set(dx, 0, dz); for (const h of WH) if (G.physics.raycast(O.set(px, (hz ? ry : y) + h, pz), D, 0.3 + PLAYER.radius, H).hit && Math.abs(H.normal.y) < 0.5) return true; return false; };
    // (the feet over an off-limits top here: the centre and the footprint's four points — a kid's feet are held by any top
    // the footprint covers, so a gap narrower than it is no way off: crossmarket's row of balconettes 0.75 m apart sent a
    // kid sliding off one onto the next and back for 3 s)
    const over = (px, pz) => {
      D.set(0, -1, 0);
      for (let k = 0; k < 5; k++) {
        const ox = k === 1 ? FOOT : k === 2 ? -FOOT : 0, oz = k === 3 ? FOOT : k === 4 ? -FOOT : 0;
        const g = G.physics.raycast(O.set(px + ox, y + 0.3, pz + oz), D, 8, H);
        if (!g.hit || H.point.y < y - 0.6) continue;
        const gb = L.blocks[H.block];
        if (gb && this.isRoofFor(gb)) { ry = H.point.y; return true; }   // [b5-caldera] ry
      }
      return false;
    };
    let px = this.pos.x, pz = this.pos.z, ry = y;   // [b5-caldera] (ry: the roof top last under the feet — the slide's height at its way off)
    for (let s = 0.3; s <= maxD + 1e-6; s += 0.3) {
      if (wall(px, pz)) return Infinity;
      px += dx * 0.3; pz += dz * 0.3;
      if (over(px, pz)) continue;
      // (and clear for the next 0.6 m — a wall there ends the look: it drops beside it. At 1/24 a kid sliding 3.5 m/s off the
      // end of one balconette crossed the 0.43 m where neither holds its feet in three frames, dropped 2 cm, and the next one's
      // end caught it — back and forth for 3 s, dash-reach.js 1/24)
      let qx = px, qz = pz, clear = true;
      for (let j = 0; j < 2 && clear; j++) { if (wall(qx, qz)) break; qx += dx * 0.3; qz += dz * 0.3; if (over(qx, qz)) clear = false; }
      if (clear) { if (!this._roofLandWet(px, pz, dx, dz, s, ry)) return s; this._rxHz = true; return Infinity; }   // [b5-caldera] (a way off into the lava is none)
    }
    return Infinity;
  }
  // the way off that gets there soonest, of the block's four sides and four corners (not `not`, the way just blocked) →
  // into `out`, its distance; Infinity when none does within 8 m (out untouched)
  _roofExit(b, not, out) {
    const ax = b.axes[0], az = b.axes[2];
    let best = Infinity, bx = 0, bz = 0;
    for (const [u, w] of [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7071, 0.7071], [0.7071, -0.7071], [-0.7071, 0.7071], [-0.7071, -0.7071]]) {
      const x = ax.x * u + az.x * w, z = ax.z * u + az.z * w, l = Math.hypot(x, z) || 1, dx = x / l, dz = z / l;
      if (not && dx * not.x + dz * not.z > 0.95) continue;
      const e = this._roofExitDist(dx, dz);
      if (e < best - 1e-6) { best = e; bx = dx; bz = dz; }
    }
    if (best === Infinity) return Infinity;
    out.set(bx, 0, bz);
    return best;
  }
  // [b5-caldera] would a kid sliding off this way come down where a stage hazard takes it (the lava: G.match.stage.wet)?
  // From the way's exit (px, pz), s m along the slide, it leaves at the slide's speed there (v = √(w² + 28 s): the push w
  // now, 14 m/s² more; held, w is the slow push 3) or at a run's (6.5). In the air (review 8) an idle kid brakes at
  // PLAYER.airDecel (4 m/s²) and one steering back at airAccel (20): the earliest landing is the steer-back arc's (x = v·t −
  // ½·20·t², never behind the exit; falling at 30 m/s², downhill off a pitched top), the latest the fast arc's (6.5 m/s
  // kept, 22 m/s²; a face over that arc in the way — a lip the body meets — refuses the way: it would turn the kid). Every
  // 0.15 m from the earliest landing to 0.6 m past the latest the floor under the footprint (a seam the feet span is no gap)
  // must be floor and dry now and 3 s on (a rise: no slide onto floor about to drown). No hazard on the stage: false.
  // lava-audit rule 47
  _roofLandWet(px, pz, dx, dz, s, y0 = this.pos.y) {
    const S = G.match?.stage;
    if (!S || !S.h.wet.length) return false;
    const P = PLAYER, L = G.level, F = P.footRadius, w = Math.min(9, 3 + 14 * (this.roofT || 0)), n = this.groundN;
    const vLo = Math.min(9, Math.sqrt(w * w + 28 * s)), vHi = Math.max(vLo, 6.5), vy0 = Math.min(0, (-vLo * (dx * n.x + dz * n.z)) / Math.max(0.35, n.y));
    // (the floor under a footprint point, leaving out off-limits tops in the slide's own band — within 0.6 m below its top, as
    // _roofExitDist's over() — : groundHeight and over()'s ray disagree near an edge, and a kid sliding off a vent hood's
    // corner "landed" on the hood itself 0.15 m past its exit, the lava beyond never looked at)
    const qb = (this._rlQ ||= []), gh = (x, z) => {
      let best = -Infinity;
      for (const id of L.queryBlocks(x - 0.01, z - 0.01, x + 0.01, z + 0.01, qb)) {
        const b = L.blocks[id], n = b.axes[1];
        if (!b.solid || n.y < 0.5) continue;
        const y = b.center.y + n.y * b.half.y - (n.x * (x - b.center.x - n.x * b.half.y) + n.z * (z - b.center.z - n.z * b.half.y)) / n.y;
        if (y > y0 + 0.05 || y <= best || (y >= y0 - 0.6 && this.isRoofFor(b)) || !L.pointInBlock(b, _rxO.set(x, y - 0.01, z), 0.001)) continue;
        best = y;
      }
      return best;
    }, fl = (this._rlF ||= []);
    const floor = (k) => { if (fl[k] === undefined) { const x = px + dx * k * 0.15, z = pz + dz * k * 0.15; fl[k] = Math.max(gh(x, z), gh(x + F, z), gh(x - F, z), gh(x, z + F), gh(x, z - F)); } return fl[k]; };
    fl.length = 0;
    let kE = -1, kF = -1;
    for (let t = 1 / 60; t < 2 && kE < 0; t += 1 / 60) {   // (the earliest: steering back)
      const k = Math.floor(Math.max(0, vLo * t - 0.5 * P.airAccel * t * t) / 0.15), y = y0 + vy0 * t - 15 * t * t;
      if (y <= Math.max(floor(k), floor(k + 1))) kE = k;
    }
    const R = P.radius, top = (x, z) => L.groundHeight(x, z, y0 + 1.6);
    for (let k = 1; k <= 80 && kF < 0; k++) {   // (the latest; a face over the arc in the way — a lip the body meets — is no way: it turns the kid)
      const x = px + dx * k * 0.15, z = pz + dz * k * 0.15, y = y0 - 11 * ((k * 0.15) / vHi) ** 2;
      if (Math.max(top(x, z), top(x - dz * R, z + dx * R), top(x + dz * R, z - dx * R)) > y + P.ledgeAssist) return true;
      if (y <= floor(k)) kF = k;
    }
    if (kE < 0 || kF < 0) return true;
    for (let k = Math.min(kE, kF), k1 = kF + 4; k <= k1; k++) {
      const f = floor(k);
      if (!(f > P.waterY) || S.wet(px + dx * k * 0.15, pz + dz * k * 0.15, f, 3)) return true;
    }
    // [b5-caldera] (review 9) off a tall top a kid steering back comes down behind the way off, or beside it — a face it meets
    // on the way down turns the steer along it, and it lands with the speed it steered back at: B = ½·20·t² − v·t past the
    // exit (t its fall to the exit's floor; v 0.85 × the slide's: the push's ramp and a frame's step leave it slower, and B is
    // a difference of two large numbers), and 0.35 m more to stop. Every point within that of the exit that a body can stand
    // at must be over dry floor (under the body's middle, a seam ≤ 0.24 m bridged; now and 3 s on): the outer walls' ends a
    // Mitts leap reaches stand over a lava slot or beside the lake, and a kid steering back off them came down in it
    const yF = floor(0);
    let tL = 0; for (let t = 1 / 60; t < 2 && yF > -Infinity; t += 1 / 60) if (y0 + vy0 * t - 15 * t * t <= yF) { tL = t; break; }
    const B = 0.5 * P.airAccel * tL * tL - 0.85 * vLo * tL;
    if (B > 0.05) {
      const dry = (x, z) => { const f = Math.max(gh(x, z), gh(x + 0.12, z), gh(x - 0.12, z), gh(x, z + 0.12), gh(x, z - 0.12)); return f > P.waterY && !S.wet(x, z, f, 3); };
      if (!dry(px, pz)) return true;
      for (let r = 0.15, rr = B + 0.35; r <= rr + 1e-6; r += 0.15) for (let i = 0, na = Math.max(8, Math.ceil((2 * Math.PI * r) / 0.3)); i < na; i++) {
        const a = (i / na) * 2 * Math.PI, x = px + Math.cos(a) * r, z = pz + Math.sin(a) * r;
        if (!L.pointInside(_rxO.set(x, yF + 0.6, z), 0) && !dry(x, z)) return true;   // (inside a wall: no body there)
      }
    }
    return false;
  }

  // Body (walls/ceilings) then feet (ground stick / landing). `stick` = we were grounded and did not jump.
  _resolve(isSquid, prevY, stick) {
    const P = PLAYER;
    const lift = isSquid ? P.squidBodyLift : P.stepUp;
    const height = isSquid ? P.squidHeight : P.height;
    const y0 = this.pos.y;
    const c = G.physics.collideBody(this.pos, P.radius, lift, height, this.contacts, stick || this._dashFlat, isSquid, 3, prevY);   // [b5-sub-dash] (a dash: walls push it out sideways only, never up over a ledge's corner) [b5-int3] (prevY: never up through a block's top more than a step over the feet)
    if (c.ceiling && this.vel.y > 0) this.vel.y = 0;
    if (c.wall) {
      const n = c.wallNormal;
      const vn = this.vel.x * n.x + this.vel.z * n.z;
      if (vn < 0) { this.vel.x -= n.x * vn; this.vel.z -= n.z * vn; }
    }
    const gh = this.ground;
    const up = isSquid ? P.squidStepUp : P.stepUp;
    const wasGrounded = this.grounded;
    let grounded = false;
    if (stick) {
      G.physics.groundProbe(this.pos.x, this.pos.y, this.pos.z, up, P.stepDown, P.footRadius, gh, isSquid);
      if (!isSquid) this._railFeet(gh, this.pos.y - P.stepDown, this.pos.y + up);
      if (gh.hit) {
        const dy = gh.y - this.pos.y;
        this.pos.y = gh.y;
        grounded = true;
        // discontinuities (curbs, steps up / down) are eased visually; slope following and ramp creases stay exact
        if (Math.abs(dy) > 0.06) this.smoothY -= dy;
      }
    } else if (this._dashFlat && c.ground && this.pos.y > y0 + 1e-4 && this._dashLand(isSquid, prevY, y0, gh)) {
      grounded = true;   // [b5-sub-dash] an airborne dash's body met a gentle slope or a top: it lands (_dashLand)
    } else if (this.vel.y <= 0.5) {
      // landing: probe from the highest point this frame passed through (never tunnels), with ledge assist
      const top = Math.max(prevY, this.pos.y);
      const assist = isSquid ? P.squidStepUp : P.ledgeAssist;
      G.physics.groundProbe(this.pos.x, this.pos.y, this.pos.z, (top - this.pos.y) + assist, 0.02, P.footRadius, gh, isSquid);
      if (!isSquid) this._railFeet(gh, this.pos.y - 0.02, top + assist);
      if (gh.hit && gh.y >= this.pos.y - 0.02 && (this.vel.y <= 0 || gh.y - this.pos.y < 0.02)) {
        // touching down from above is continuous; only a ledge-assist pop (feet were already below the top last
        // frame) is a visual step to ease
        const pop = gh.y - prevY;
        this.pos.y = gh.y;
        grounded = true;
        if (pop > 0.035) this.smoothY -= pop;
      }
    }
    if (grounded) {
      this.groundN.copy(gh.normal);
      if (!wasGrounded) this._onLand(isSquid);
      this.vel.y = 0;
    }
    this.grounded = grounded;
    this.airTime = grounded ? 0 : this.airTime + 1 / 60;
  }

  // Railings are only a few cm thick, so the ground probe's discrete footprint ring can straddle one and miss it. A kid's
  // feet are also held by any level rail top the flat footprint (a circle of footRadius) overlaps, within [lo, hi]:
  // hopping onto a railing lands wherever the feet cover it, and standing / walking along it holds. Squids fall through
  // rails (never called for them). Overwrites the probe result `gh` when the rail top is the higher support.
  _railFeet(gh, lo, hi) {
    const L = G.level;
    if (!L.hasRails) return;
    const x = this.pos.x, z = this.pos.z, fr = PLAYER.footRadius;
    const ids = L.queryBlocks(x - fr - 0.05, z - fr - 0.05, x + fr + 0.05, z + fr + 0.05, this._railIds || (this._railIds = []));
    let best = null, bestY = gh.hit ? gh.y + 1e-3 : -Infinity;
    for (let i = 0; i < ids.length; i++) {
      const b = L.blocks[ids[i]];
      if (!b.rail || !b.solid || b.axes[1].y < 0.999) continue;
      const topY = b.center.y + b.half.y;
      if (topY < lo || topY > hi || topY <= bestY) continue;
      const dx = x - b.center.x, dz = z - b.center.z;
      const ex = Math.max(0, Math.abs(dx * b.axes[0].x + dz * b.axes[0].z) - b.half.x), ez = Math.max(0, Math.abs(dx * b.axes[2].x + dz * b.axes[2].z) - b.half.z);
      if (ex * ex + ez * ez > fr * fr) continue;   // the footprint misses its top
      best = b; bestY = topY;
    }
    if (!best) return;
    gh.hit = true; gh.y = bestY; gh.normal.set(0, 1, 0); gh.block = best.id; gh.face = -1; gh.u = 0; gh.v = 0; gh.center = false; gh.grate = true;
  }

  // Standing on a railing with the feet off its line: ease onto it (≤ 1.1 m/s across) — reads as balancing on the rail
  // instead of hovering beside it. Pushing the stick further off the line steps off as usual.
  _railCentre(b, dt) {
    const alongX = b.half.x >= b.half.z, ax = alongX ? b.axes[2] : b.axes[0], hw = alongX ? b.half.z : b.half.x;   // across the rail
    const off = (this.pos.x - b.center.x) * ax.x + (this.pos.z - b.center.z) * ax.z;
    const out = Math.abs(off) - Math.max(0, hw - 0.02);
    if (out <= 0) return;
    const mv = this.intent.move, sg = Math.sign(off);
    if ((mv.x * ax.x + mv.z * ax.z) * sg > 0.25) return;
    const s = Math.min(out, 1.1 * dt) * sg;
    this.pos.x -= ax.x * s; this.pos.z -= ax.z * s;
  }

  _onLand(isSquid) {
    const P = PLAYER;
    const speed = Math.max(0, -this.vel.y);
    this.landSpeed = speed;
    this.landT = 0;
    if (speed > P.hardLandSpeed) this.hardLand = clamp((speed - P.hardLandSpeed) / 6 + 0.5, 0, 1);
    if (speed > 3) {
      this.character.trigger('land', speed);
      this.grounded = true; this._surface();
      const swim = isSquid && this.groundTeam === 1;
      if ((!this.specialActive || this.specialActive.free) && (this.isLocal || this._nearCamera())) G.audio?.play(swim ? 'swim_splash' : 'land', { pos: this.pos, volume: clamp(speed / 14, 0.25, 0.9) });
      emit('actor:land', { actor: this, speed, surface: this.groundTeam, pos: this.pos.clone() });
      if (this.isLocal && speed > 7) rumble(this, clamp((speed - 7) / 14, 0.05, 0.5), clamp(speed / 22, 0.1, 0.55), 70 + Math.min(90, speed * 4));
    }
  }

  // [b5-karp] an off-limits top for this actor: a roof, or (carrying the Bazookarp) a Treehills hedge (SPEC §2.9)
  isRoofFor(b) { return !!b && (!!b.roof || (!!this.carry && !!b.tag && b.tag.startsWith('plant:'))); }

  _spawnBarrier() {
    if (this.carry) { const k = this._padBarrier(G.level.spawnPads[this.team]) | this._padBarrier(G.level.spawnPads[this.enemyTeam]); if (k && this.isLocal) G.match?.karp?.refuse?.(this, 'spawn'); G.match?.karp?.field.pushOutBlock(this); return; }   // [b5-karp] a carrier enters neither spawn, nor a carrierBlock ([karp-face] "You can't take it into a spawn")
    this._padBarrier(G.level.spawnPads[this.enemyTeam]);
  }
  // (true when it pushed)
  _padBarrier(pad) {
    const R = G.level.spawnBarrier;
    const dx = this.pos.x - pad.x, dz = this.pos.z - pad.z;
    const d = Math.hypot(dx, dz);
    if (d < R && this.pos.y > pad.y - 1.0) {
      const k = (R - d) / Math.max(d, 0.01);
      this.pos.x += dx * k; this.pos.z += dz * k;
      const vn = (this.vel.x * dx + this.vel.z * dz) / Math.max(d, 0.01);
      if (vn < 0) { this.vel.x -= (dx / d) * vn * 1.6; this.vel.z -= (dz / d) * vn * 1.6; }
      return true;
    }
    return false;
  }

  // ------------------------------------------------------------------ wall climb
  _updateClimb(dt, isSquid) {
    const P = PLAYER;
    this.climbExit = Math.max(0, this.climbExit - dt);
    if (!isSquid || this.climbExit > 0) { if (this.climbing) this._setClimb(false); return; }
    const mv = this.intent.move;
    const mh = Math.hypot(mv.x, mv.z), mag = Math.min(1, mh);
    const dir = _fwd;
    if (this.climbing) dir.set(-this.wallN.x, 0, -this.wallN.z);
    else { if (mh < 0.2) return; dir.set(mv.x, 0, mv.z); }
    if (dir.lengthSq() < 1e-6) return;
    dir.normalize();
    _v.copy(this.pos); _v.y += 0.3;
    const h = G.physics.raycast(_v, dir, P.radius + 0.35, this.wallHit);
    const isWall = h.hit && Math.abs(h.normal.y) < 0.5;
    const inked = isWall && this._wallInk(h);
    const into = isWall && mh > 0.01 ? -(mv.x * h.normal.x + mv.z * h.normal.z) / mh : 0;
    if (!this.climbing) {
      if (!(inked && into > P.climbAttachDot)) return;
      this.wallN.copy(h.normal);
      this.climbV = Math.max(0, this.vel.y);
      this._setClimb(true);
    }
    if (!h.hit) { this._ledgePop(dir); return; }                       // over the top
    if (!inked) {                                                        // ink ran out under us: let go
      this._setClimb(false); this.vel.y = Math.min(this.vel.y, 1.5);
      this.vel.x += h.normal.x * 1.2; this.vel.z += h.normal.z * 1.2; this.climbExit = 0.2;
      return;
    }
    if (into < P.climbDetachDot) {                                       // pushing away: hop off the wall
      this._setClimb(false);
      this.vel.set(h.normal.x * 3.2, 3.2, h.normal.z * 3.2); this.climbExit = 0.3;
      return;
    }
    this.wallN.copy(h.normal);
    // is there more of our ink above? (stop at the ink line instead of flying past it)
    _v.copy(this.pos); _v.y += 0.85;
    const hu = G.physics.raycast(_v, dir, P.radius + 0.45, this._ledgeHit);
    const capped = hu.hit && Math.abs(hu.normal.y) < 0.5 && !this._wallInk(hu);
    // climb speed eases in (no instant 0 → 7.5 m/s snap), cling when the stick is neutral, and eases toward the
    // ledge-pop speed as the top comes into reach (so the pop never yanks the squid's vertical speed)
    let want = capped ? 0 : P.climbSpeed * (this.carry ? BAZOOKARP.speedMul : 1) * clamp(into, 0, 1) * mag;   // [b5-karp]
    if (!hu.hit && want > 0) want = Math.min(want, Math.sqrt(2 * P.gravity * P.apexGravityMul * (P.ledgePopClear + 0.3)));
    const a = P.climbAccel * dt * (want > this.climbV ? 1 : 1.6);
    this.climbV = this.climbV < want ? Math.min(want, this.climbV + a) : Math.max(want, this.climbV - a);
    this.vel.y = this.climbV;
    // hug the wall, slide sideways along it
    const n = h.normal;
    const side = _v2.set(mv.x, 0, mv.z);
    side.addScaledVector(n, -side.dot(n));
    const css = P.climbSideSpeed * (this.carry ? BAZOOKARP.speedMul : 1);   // [b5-karp]
    this.vel.x = side.x * css - n.x * 1.2;
    this.vel.z = side.z * css - n.z * 1.2;
    this.anim.wallNormal.copy(n);
  }

  _setClimb(on) {
    if (this.climbing === on) return;
    this.climbing = on;
    if (!on) this.climbV = 0;
    emit('actor:climb', { actor: this, on });
  }

  // Reached the top of the wall: a controlled hop that clears the ledge by ledgePopClear and carries onto it.
  _ledgePop(dir) {
    const P = PLAYER;
    _v.copy(this.pos).addScaledVector(dir, P.radius + 0.32); _v.y = this.pos.y + 1.4;
    const t = G.physics.raycast(_v, DOWN, 2.0, this._ledgeHit, true);
    const top = t.hit && t.normal.y > WALKABLE ? t.point.y : this.pos.y + 0.3;
    const g = P.gravity * P.apexGravityMul;
    const rise = Math.max(0.25, top + P.ledgePopClear - this.pos.y);
    const cv = this.climbV;             // (read before _setClimb clears it) — keeps the vertical speed continuous
    this._setClimb(false);
    this.vel.y = Math.max(Math.sqrt(2 * g * rise), Math.min(cv, 6.5));
    this.vel.x = dir.x * P.ledgePopCarry; this.vel.z = dir.z * P.ledgePopCarry;
    this.climbExit = 0.3;
    this.grounded = false;
    G.fx?.burst(_v2.copy(this.pos).setY(this.pos.y + 0.3), _v.set(0, 1, 0), this.color, { count: 7, speed: 2.6, size: 0.07 });
    if (this.isLocal || this._nearCamera()) G.audio?.play('swim_splash', { pos: this.pos, volume: 0.45 });
  }

  // ------------------------------------------------------------------ super jump
  // Where a teammate super jumping to this actor lands: here — or, mid Ink Jet / Zipline, the take-off point; or, while
  // this actor is itself in a super jump's flight, where that jump comes down (never a point up in the sky)
  jumpAnchor() {
    const sa = G.match?.stage?.jumpAnchor(this); if (sa) return sa;   // [b5-stagehooks] (a pipe rider: its exit's landing)
    const s = this.specialActive;
    if (s && s.jumpBack && s.origin) return s.home || s.origin;   // [b5-caldera] fix round A5: where the return will land (specials.js _homeWatch)
    const j = this.superJumpState;
    if (j && j.phase === 'flight' && j.to) return j.to;   // [b5-jumpui] (a remote jump before its flight record: here)
    // [b5-int1] held up in the air by a Cheer Orb (b5-zipcheer: up to 2.2 m over the ground, a ghost's too): the floor
    // under them — a jump to them lands beside them there (as on Splatoon's Booyah Bomb), not up where they hang
    if (s && (s.kind || s.id) === 'booyah' && !s.thrown) {
      const gy = G.level?.groundHeight?.(this.pos.x, this.pos.z, this.pos.y + 0.1);
      if (gy > -Infinity && this.pos.y - gy > 0.3) return (this._anchor || (this._anchor = new THREE.Vector3())).set(this.pos.x, gy, this.pos.z);
    }
    return this.pos;
  }
  canSuperJump() { return this.alive && !this.carry && !(this.isLocal && G.match?.karp?.lockT > 0) && !this.superJumpState && (!this.specialActive || this.specialActive.free) && G.match?.playing() && !(G.match.stage && !G.match.stage.canSuperJump(this)); }   // [b5-stagehooks] (not mid-pipe)   // ([drainbow] free: a special that leaves you be)

  // Launch toward an ally (or a fixed point). Charge in place as a glowing squid, then arc through the sky.
  // opts.instant: skip the ~0.75 s crouch charge and launch on the next frame; opts.home: an Ink Jet / Zipline jump
  // back to its take-off beacon (the beacon itself marks the landing, so no separate landing marker)
  superJump(target, opts) {
    if (!this.canSuperJump()) return false;
    this.superJumpState = { phase: 'charge', t: opts && opts.instant ? 0.75 : 0, target, from: new THREE.Vector3(), to: new THREE.Vector3(), marker: 0, home: !!(opts && opts.home) };
    this.form = 'squid';
    this._setClimb(false);
    this.weaponRunner.reset();
    G.audio?.play('super_jump', { pos: this.isLocal ? undefined : this.pos, volume: this.isLocal ? 0.9 : 0.6 });
    emit('superjump', { actor: this, phase: 'charge', target, home: this.superJumpState.home, instant: !!(opts && opts.instant) });   // [b5-jumpui] target / home / instant: online, every screen's marks + alert
    return true;
  }

  _updateSuperJump(dt) {
    const s = this.superJumpState;
    s.t += dt;
    if (s.phase === 'charge') {
      this.vel.set(0, 0, 0);
      this.form = 'squid';
      this._probeGround();
      if (s.t > 0.75) {
        const tgt = s.target;
        const isActor = !!(tgt && tgt.pos && tgt.pos.isVector3);
        if (isActor && !tgt.alive) { this.superJumpState = null; return; }
        s.from.copy(this.pos);
        if (isActor) {
          // land just short of the teammate (on their side facing us) instead of on top of them — or, while they're up
          // on an Ink Jet / Zipline, at the point they took off from (where they'll jump back to)
          const tp = tgt.jumpAnchor();
          s.to.copy(tp);
          const dx = this.pos.x - tp.x, dz = this.pos.z - tp.z, d = Math.hypot(dx, dz) || 1;
          _v2.set(tp.x + (dx / d) * 1.1, tp.y + 0.6, tp.z + (dz / d) * 1.1);
          const g = G.physics.raycast(_v2, DOWN, 2.5, this.groundHit);
          if (g.hit && g.normal.y > 0.6 && !G.level.pointInside(_v.copy(g.point).setY(g.point.y + 0.5), 0.3)) s.to.copy(g.point);
          // a teammate riding Tower Command's tower: land on its deck beside the pillar (our side), following it as it moves
          const T = G.match?.tower;
          if (T && T.riderList.includes(tgt)) {
            const ox = this.pos.x - T.pos.x, oz = this.pos.z - T.pos.z, ol = Math.hypot(ox, oz) || 1, r0 = TOWER.pillarW / 2 + PLAYER.radius + 0.2;
            s.tower = T; s.towerOff = new THREE.Vector3((ox / ol) * r0, T.top - T.pos.y, (oz / ol) * r0);
            s.to.copy(T.pos).add(s.towerOff);
          }
        } else s.to.copy(tgt);
        s.phase = 'flight'; s.t = 0;
        s.dur = sjFlightDur(s.from, s.to);   // [b5-jumpui] (1.15 s + up to 0.6 s with the distance)
        // [b5-stagehooks] (lava: a landing that will be under it moves; it reads s.dur, so after it; the 'superjump'
        // event below carries the moved s.to to the landing marks)
        if (!s.tower) G.match?.stage?.superJumpLanding(this, s);
        this.invuln = Math.max(this.invuln, s.dur + 0.2);
        G.fx?.burst(_v.copy(this.pos), _v2.set(0, 1, 0), this.color, { count: 16, speed: 6, size: 0.1 });
        rumble(this, 0.35, 0.5, 140);
        emit('superjump', { actor: this, phase: 'flight', to: s.to.clone(), home: s.home, from: s.from.clone(), dur: s.dur });   // [b5-jumpui] from / dur
      }
      return;
    }
    if (s.phase === 'flight') {
      if (s.tower) { if (G.match?.tower === s.tower) s.to.copy(s.tower.pos).add(s.towerOff); else s.tower = null; }
      const k = Math.min(1, s.t / s.dur);
      // horizontal: ease-in-out; vertical: a quick launch and a steeper, faster drop onto the target
      const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      const apex = 11 + s.from.distanceTo(s.to) * 0.08;
      const kv = Math.pow(k, 0.86);
      _v.lerpVectors(s.from, s.to, e);
      _v.y += Math.sin(Math.PI * kv) * apex;
      this.vel.copy(_v).sub(this.pos).multiplyScalar(1 / Math.max(dt, 1e-3));
      this.pos.copy(_v);
      this.form = k > 0.82 ? 'kid' : 'squid';
      s.marker += dt;
      if (s.marker > 0.12) { s.marker = 0; G.fx?.ring(_v2.copy(s.to).setY(s.to.y + 0.05), _v.set(0, 1, 0), this.color, { radius: 1.6, life: 0.5 }); }
      if (k >= 1) {
        this.superJumpState = null;
        this.vel.set(0, -12, 0);          // lands through _onLand (squash, land event, audio)
        this.form = 'kid'; this.kidT = 0.05;
        this.grounded = false;
        this._resolve(false, this.pos.y + 0.4, false);
        if (!this.grounded) { this.grounded = true; this._resolve(false, this.pos.y, true); if (!this.grounded) this.vel.y = -6; }
        this.addTurf(G.paint.splat(_v.copy(this.pos).setY(this.pos.y + 0.3), 1.4, this.team, { seed: Math.random() }));
        G.fx?.burst(this.pos, _v2.set(0, 1, 0), this.color, { count: 14, speed: 5, size: 0.09 });
        if (this.isLocal) emit('shake', { amount: 0.35 });
        rumble(this, 0.55, 0.45, 170);
        emit('superjump:land', { actor: this, pos: this.pos.clone() });
      }
    }
  }

  // ------------------------------------------------------------------ specials
  _startSpecial() {
    const id = SPECIALS[this.specialId] ? this.specialId : 'slam';
    this.special = 0;
    this.stats.specials++;
    this.ink = PLAYER.inkMax;          // every special refills your tank
    this.form = 'kid';
    this._setClimb(false);
    this.weaponRunner.endDodge();      // a twins / dualies roll (or its planted lock) never carries into the special
    emit('special:use', { actor: this, id });
    G.audio?.play('special_activate', { pos: this.isLocal ? undefined : this.pos, volume: this.isLocal ? 1 : 0.7 });
    rumble(this, 0.25, 0.45, 120);
    if (id !== 'slam' && id !== 'storm') { G.specials.start(this, id); return; }
    if (id === 'slam') {
      this.specialActive = { id, t: 0, phase: 'rise', armor: true, body: true, startY: this.pos.y };
      this.vel.set(this.vel.x * 0.3, 11.5, this.vel.z * 0.3);
      this.grounded = false;
      this.character.trigger('special_leap');
    } else if (id === 'storm') {
      this.specialActive = { id, t: 0, phase: 'throw', armor: false, body: true };
      this.character.trigger('throw');
      G.projectiles.throwStorm(this);
    }
  }

  _updateSpecial(dt) {
    const s = this.specialActive;
    if (s.id !== 'slam' && s.id !== 'storm') { G.specials.body(this, s, dt); return; }
    s.t += dt;
    const sp = SPECIALS[s.id];
    if (s.id === 'storm') {
      // brief throw animation, then control returns
      if (s.t > 0.35) this.specialActive = null;
      this.vel.x *= Math.exp(-6 * dt); this.vel.z *= Math.exp(-6 * dt);
      const stick = this.grounded;
      if (!stick) this.vel.y -= PLAYER.gravity * dt; else this.vel.y = 0;
      const py = this.pos.y;
      this.pos.addScaledVector(this.vel, dt);
      this._resolve(false, py, stick);
      return;
    }
    // slam
    const mv = this.intent.move;
    if (s.phase === 'rise') {
      this.vel.y -= PLAYER.gravity * 0.9 * dt;
      this.vel.x = damp(this.vel.x, mv.x * 2.5, 6, dt); this.vel.z = damp(this.vel.z, mv.z * 2.5, 6, dt);
      if (s.t > sp.rise) { s.phase = 'hang'; s.t = 0; this.vel.set(0, 0.6, 0); }
    } else if (s.phase === 'hang') {
      this.vel.y = 0.4;
      if (s.t > sp.hang) { s.phase = 'fall'; s.t = 0; this.vel.set(0, -34, 0); this.character.trigger('special_slam'); }
    } else if (s.phase === 'fall') {
      this.vel.y = -34;
    }
    const py = this.pos.y;
    this.pos.addScaledVector(this.vel, dt);
    this.grounded = false;
    this._resolve(false, py, false);
    if (s.phase === 'fall' && (this.grounded || s.t > 1.2)) {
      this._slamImpact(sp);
      this.specialActive = null;
      this.invuln = 0.3;
    }
  }

  _slamImpact(sp) {
    const c = this.pos;
    let area = 0;
    area += G.paint.splat(_v.copy(c).setY(c.y + 0.3), sp.radius * 0.72, this.team, { seed: Math.random() });
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + Math.random() * 0.3;
      const r = sp.radius * (0.55 + Math.random() * 0.3);
      _v.set(c.x + Math.cos(a) * r, c.y + 0.6, c.z + Math.sin(a) * r);
      area += G.paint.splat(_v, 1.1 + Math.random() * 0.6, this.team, { seed: Math.random() });
    }
    this.addTurfNoSpecial(area);
    G.fx?.explosion(_v.copy(c).setY(c.y + 0.3), this.color, sp.radius);
    G.audio?.play('special_slam', { pos: c });
    emit('shake', { pos: c.clone(), amount: 1.0 });
    emit('special:slam', { actor: this, pos: c.clone(), radius: sp.radius });
    rumble(this, 0.9, 0.7, 320);
    for (const a of G.actors) {
      if (a.team === this.team || !a.alive) continue;
      const d = a.pos.distanceTo(c);
      if (d > sp.radius) continue;
      const dmg = d < sp.killRadius ? sp.damageMax : sp.damageMin + (sp.damageMax - sp.damageMin) * 0.3 * (1 - (d - sp.killRadius) / (sp.radius - sp.killRadius));
      _v.copy(a.pos); _v.y += 0.8;
      if (G.physics.los(_v2.copy(c).setY(c.y + 0.8), _v)) G.projectiles.applyHit(this, a, dmg, 'slam');
    }
    G.subs?.damageArea(_v.copy(c).setY(c.y + 0.5), sp.radius, 60, this.team, this);   // [b5-deploy] enemy devices (and special objects) in the slam
    G.objTargets?.splash(this, _v.copy(c).setY(c.y + 0.5), sp.radius, sp.damageMax, sp.damageMin, 'slam');   // [b5-karp] the Roe Shell (a special: × 0.5)
  }

  addTurfNoSpecial(area) { if (area > 0) { this.stats.turf += area; emit('turf', { actor: this, area }); } }

  // ------------------------------------------------------------------ facing
  // Critically-damped angular spring with a rate cap: small corrections are quick, big turns sweep with a smooth
  // ease-in/out instead of an exponential snap. yawVel doubles as the animation's turnRate.
  _face(dt, isSquid) {
    const P = PLAYER;
    const a = this.anim;
    const mv = this.intent.move;
    const mh = Math.hypot(mv.x, mv.z);
    const hs = Math.hypot(this.vel.x, this.vel.z);
    this.fireFacing = Math.max(0, this.fireFacing - dt);
    let target = null, omega = P.faceOmega, maxRate = P.faceMaxRate, maxAcc = P.faceMaxAcc;
    const spx = this.specialActive;
    if (spx && spx.faceYaw != null) {
      target = spx.faceYaw; omega = 30; maxRate = 30; maxAcc = 400;
    } else if ((spx && (spx.body || spx.faceMove)) || this.superJumpState) {
      if (hs > 0.6) target = Math.atan2(this.vel.x, this.vel.z);
    } else if (this.weaponRunner.firingPose() || this.fireFacing > 0 || this.intent.sub || (spx && spx.aimFace)) {
      target = this.aimYaw; omega = P.aimFaceOmega; maxRate = P.aimFaceMaxRate; maxAcc = P.aimFaceMaxAcc;
    } else if (this.climbing) {
      target = Math.atan2(-this.wallN.x, -this.wallN.z); omega = 26; maxRate = 18;
    } else {
      if (mh > 0.2) target = Math.atan2(mv.x, mv.z);
      else if (hs > 0.6) target = Math.atan2(this.vel.x, this.vel.z);
      if (isSquid) { omega = P.squidFaceOmega; maxRate = this.submerged ? P.swimFaceMaxRate : P.squidFaceMaxRate; maxAcc = P.squidFaceMaxAcc; }
    }
    // feed-forward the target's own angular velocity (mouse turning while firing, carving runs) so the body tracks a
    // smoothly moving target with no steady-state lag; discrete jumps (new stick/key direction) get no kick
    let targetRate = 0;
    if (target !== null && this._faceTarget !== null) {
      const d = angleDiff(this._faceTarget, target);
      if (Math.abs(d) < 0.12) targetRate = clamp(d / Math.max(dt, 1e-4), -maxRate, maxRate);
    }
    this._faceTarget = target;
    let acc;
    if (target === null) acc = -2 * omega * this.yawVel;
    else acc = omega * omega * angleDiff(this.yaw, target) + 2 * omega * (targetRate - this.yawVel);
    // angular acceleration is capped too: turns spin up over a few frames instead of snapping to full rate
    this.yawVel = clamp(this.yawVel + clamp(acc, -maxAcc, maxAcc) * dt, -maxRate, maxRate);
    if (Math.abs(this.yawVel) < 1e-5) this.yawVel = 0;   // no denormal tails
    this.yaw += this.yawVel * dt;
    if (this.yaw > Math.PI) this.yaw -= TAU; else if (this.yaw < -Math.PI) this.yaw += TAU;
    a.turnRate = this.yawVel;
  }

  // ------------------------------------------------------------------ visuals
  _finishFrame(dt) {
    if (!this.remote) holdOut(this, true);   // [b5-caldera] (a special's own body moves: they pass no blockActor)
    const a = this.anim;
    const isSquid = this.form === 'squid';
    // online proxies arrive already facing the owner's way (net/netmatch.js applyRemote)
    if (this.remote) a.turnRate = this.netTurnRate || 0;
    else this._face(dt, isSquid);
    const hs = Math.hypot(this.vel.x, this.vel.z);
    const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw);
    a.speed = hs;
    const inv = 1 / Math.max(hs, 0.001);
    const lmx = hs > 0.1 ? (this.vel.x * cy - this.vel.z * sy) * inv : 0;
    const lmz = hs > 0.1 ? (this.vel.x * sy + this.vel.z * cy) * inv : 0;
    a.localMove.x = -lmx; a.localMove.z = lmz;
    a.grounded = this.grounded;
    a.vy = this.vel.y;
    a.aimPitch = this.aimPitch;
    a.firing = this.weaponRunner.firingPose() || !!(this.specialActive && this.specialActive.firing > 0);
    a.charge = this.weaponRunner.charge;
    a.rolling = this.weaponRunner.rolling;
    a.subAim = !!this.weaponRunner.aimingSub || !!(this.specialActive && this.specialActive.raise);      // bomb cocked / orb held up
    { const s = this.specialActive; a.hover = !!(s && s.kind === 'booyah' && !s.thrown && s.def.lift > 0 && !this.grounded); }   // [b5-zipcheer] held up by a Cheer Orb (a ghost's too): the legs hang
    a.form = !isSquid ? 'kid' : this.climbing ? 'climb' : this.submerged ? 'swim' : 'squid';
    if (this.specialActive && (this.specialActive.body || this.specialActive.noSquid)) a.form = 'kid';
    a.specialId = this.specialActive ? this.specialActive.id : null;
    a.ink = this.ink / PLAYER.inkMax;
    a.lowInk = this.ink < 18;
    a.special = this.specialFrac();
    a.invuln = this.invuln > 0;
    a.hp = clamp(this.hp / PLAYER.hp, 0, 1);
    a.inEnemyInk = !!this.onEnemy;
    a.surface = this.grounded ? this.groundTeam : 0;
    // visual step smoothing (critically damped, ~0.12 s) — proxies already carry the owner's smoothed height
    if (this.remote) { this.smoothY = 0; this.smoothYV = 0; }
    const w = 24;
    const acc = -w * w * this.smoothY - 2 * w * this.smoothYV;
    this.smoothYV += acc * dt; this.smoothY += this.smoothYV * dt;
    if (Math.abs(this.smoothY) > 0.7) { this.smoothY = Math.sign(this.smoothY) * 0.7; }
    if (Math.abs(this.smoothY) < 1e-4 && Math.abs(this.smoothYV) < 1e-3) { this.smoothY = 0; this.smoothYV = 0; }
    const ch = this.character;
    ch.root.position.copy(this.pos);
    ch.root.position.y += this.smoothY + (this.specialActive?.seat || 0);   // riding the crab tank
    ch.root.rotation.y = this.yaw;
    ch.setHurt(Math.max(this.hurtFlash, 1 - this.hp / PLAYER.hp) * (this.hp < PLAYER.hp ? 1 : 0), G.teamColors[this.enemyTeam]);
    ch.update(dt, a);
    a.carry.set(0, 0, 0);
    this._events(a);
    // swim wake
    if (a.form === 'swim' && hs > 2 && G.fx) {
      this._wakeT = (this._wakeT || 0) + dt;
      if (this._wakeT > 0.05) { this._wakeT = 0; G.fx.wake(this.pos, _v.set(this.vel.x, 0, this.vel.z).normalize(), this.color, hs); }
    }
  }

  // state-change events for the FX / HUD / audio streams (docs/EVENTS.md)
  _events(a) {
    const kidForm = this.form === 'squid' ? 'squid' : 'kid';
    if (kidForm !== this._evForm) { this._evForm = kidForm; emit('actor:form', { actor: this, form: kidForm, surface: this.groundTeam }); }
    const sub = a.form === 'swim' || a.form === 'climb';
    if (sub !== this._evSub) {
      this._evSub = sub;
      const speed = Math.hypot(this.vel.x, this.vel.z);
      emit(sub ? 'actor:dive' : 'actor:emerge', { actor: this, pos: this.pos.clone(), speed });
    }
    if (!!this.onEnemy !== this._evEnemy) { this._evEnemy = !!this.onEnemy; emit('actor:enemyInk', { actor: this, on: this._evEnemy }); }
  }

  // Visual (smoothed) world position of the feet — cameras and name tags should follow this, not the raw pos.
  visualPos(out) { return out.set(this.pos.x, this.pos.y + this.smoothY, this.pos.z); }
}
