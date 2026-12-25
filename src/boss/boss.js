// HULLBREAKER — the boss entity. Owns the replicated state (pos, yaw, hp, phase, current move, stun, crablets …), the
// model, the hazards and the damage the squad deals it. One client simulates it (offline: you; online: the host, like
// the bots) through BossBrain; everyone else follows the host's 20 Hz snapshots on the same playback clock as remote
// squidkids and replays its moves from their records, so what you see — telegraphs, rings, beams — is what hits you.
//
// The boss clock (bt, seconds since the match began, advanced by the sim's frame time) is the timeline every move is
// keyed to; guests read it off the snapshots at their playback time.
import * as THREE from 'three';
import { G, emit, on, clamp, angleDiff } from '../core/ctx.js';
import { BossModel } from './bossModel.js';
import { BossNav, FLOOR_BODY } from './bossNav.js';
import { BossHazards, movePhaseAt, moveTimes, beamAngle, HZ } from './bossHazards.js';
import { BossBrain } from './bossBrain.js';
import { PLAYER, BOSS_PUSH_EASE } from '../config.js';   // [b5-caldera] fix rounds A6.3 – A6.5 (the push)
import { MAIN_KITS } from '../game/kits/registry.js';   // [b5-caldera] fix round A6.24 (a Mitts leap's flight)

export const BOSS = {
  name: 'HULLBREAKER',
  hpPerUnit: 18000,                                     // × squad units (human 1.0, bot 0.6) × difficulty
  hpDiff: { easy: 0.75, normal: 1, hard: 1.3 },
  dmgDiff: { easy: 0.7, normal: 1, hard: 1.2 },         // what its attacks deal
  paceDiff: { easy: 1.25, normal: 1, hard: 0.85 },      // gaps between its moves
  weak: 2.5, stunned: 1.25,                             // damage multipliers (weak point · while stunned)
  weapon: { roller: 0.3, slam: 0.6, bomb: 0.75, sticky: 0.75, seeker: 0.75, burst: 0.75, shaker: 0.75, waddle: 0.75, torpedo: 0.75 },   // area weapons against a target this big
  phases: [0.66, 0.33],
  introAt: 1.8, introLen: 3.4, roarLen: 1.9,
};
const SELF = 'boss';                                    // hit bookkeeping key for "the boss" (vs a crablet)
const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _aim = new THREE.Vector3();
const _hs = { t: 0, target: null, weak: false, point: new THREE.Vector3(), dist: 0 };
// [b5-caldera] fix rounds A6.3, A6.5: a body circle's velocity (_bodyV) is counted up to the fastest charge's; faster than JUMP_V
// it was put there, it did not walk
const BODY_VMAX = Math.max(...HZ.chargeSpeed), JUMP_V = 30, _RING = [...Array(8)].map((_, k) => [Math.cos((k * Math.PI) / 4), Math.sin((k * Math.PI) / 4)]);
const _pvOut = new THREE.Vector3(), _pp = new THREE.Vector3();
// [b5-caldera] fix round A6.4 (_wayOut): the body's push circles along its axis (z ahead of its middle, radius with the
// kid's room), and the points where two of them cross, in the boss's frame [ahead, aside]
const PUSH_C = FLOOR_BODY.map((b) => ({ z: b.z, r: b.r + 0.75 })), NOTCH = [];
PUSH_C.forEach((p, i) => { for (let j = i + 1; j < PUSH_C.length; j++) { const q = PUSH_C[j], l = q.z - p.z, t = (l * l + p.r * p.r - q.r * q.r) / (2 * l), h2 = p.r * p.r - t * t; if (h2 > 0) for (const sg of [1, -1]) NOTCH.push([p.z + t, sg * Math.sqrt(h2), i, j]); } });
const _way = [0, 0, 0], TURN_BACK = 0.1, DEEP = 0.3, CONTACT = 0.04, PASS_BY = 1.6, LONG_T = 0.48, AGAINST = 0.012;   // s a body the push moved is not sent the opposite way; m (_otherWay)
const PUSH_R2 = Math.max(...PUSH_C.map((p) => Math.abs(p.z) + p.r)) ** 2;
const TURN = [...Array(49)].map((_, i) => [Math.cos((i * Math.PI) / 48), Math.sin((i * Math.PI) / 48)]), PASS = [4, 2, 4, 1, 3, 2];   // (every 3.75 degrees)
const _w0 = { x: 0, z: 0, step: 0, len: 0, rest: 0, t: 0 }, _w1 = { ..._w0 }, _w2 = { ..._w0 }, _ov = { m: 0, f: -1 }, _cq = new Float64Array(24), _cx = new Float64Array(24), _cz = new Float64Array(24), _ct = new Float64Array(24);

const offWay = (d, ux, uz) => { const n = d ? d.x * ux + d.z * uz : 0; if (n < 0) { d.x -= n * ux; d.z -= n * uz; } };   // the part of d against (ux, uz) taken out
const offRoll = (wr, ux, uz) => { if (!wr) return; if (wr.dodgeT > 0) offWay(wr.dodgeDir, ux, uz); if (wr.dodge) offWay(wr._dodgeDir, ux, uz); if (wr.dashT > 0) offWay(wr.dashDir, ux, uz); };
// [b5-caldera] fix round A6.18: the line a roll or a dash is on (weapons.js writes the velocity anew from it every frame), and
// how far a whole one (length 1) still carries the body: what is left of the profile there (dashVelocity and dodgeVelocity:
// v0 (1 - 0.6 u); dodgeVel: V (1 - u²)), then what its last speed carries it: on the ground the brake, 0.5 m, in the air 0.25 s of it
const lineOf = (wr) => !wr ? null : wr.dashT > 0 ? wr.dashDir : wr.dodgeT > 0 ? wr.dodgeDir : wr.dodge ? wr._dodgeDir : null;
const lineLeft = (a) => {
  const wr = a.weaponRunner, w = a.weapon;
  if (!(wr.dashT > 0 || wr.dodgeT > 0)) { const T = wr.dodge.dur, u = Math.min(1, wr.dodge.t / T); return 1.5 * w.rollDist * (2 / 3 - u + (u * u * u) / 3) + 0.24; }   // (dualies: planted after it; 0.24 m: its frames' own steps)
  const dash = wr.dashT > 0, t = dash ? wr.dashT : wr.dodgeT, T = dash ? wr.dashDur : w.rollTime, v0 = dash ? wr.dashV0 : w.rollDist / (0.7 * T);
  return v0 * t * (0.4 + (0.3 * t) / T) + (a.grounded ? 0.5 : 0.25 * (dash ? wr.dashEnd : 0.4 * v0));
};

export class Boss {
  constructor(match, { maxHp, difficulty = 'normal', sim = true }) {
    this.match = match;
    this.name = BOSS.name;
    this.difficulty = difficulty;
    this.sim = sim;
    this.dmgMul = BOSS.dmgDiff[difficulty] ?? 1;
    this.nav = G.level._bossNav || (G.level._bossNav = new BossNav(G.level));
    // state (replicated)
    this.bt = 0;
    this.pos = new THREE.Vector3(); this.vel = new THREE.Vector3(); this.yaw = 0; this.turn = 0;
    this.maxHp = maxHp; this.hp = maxHp; this.phase = 1;
    this.dead = false; this.killer = -1; this.stunned = false; this.invuln = false; this.visible = false;
    this.anim = 0; this.animT0 = 0;                     // set pieces: 1 intro, 2 roar
    this.move = null;                                   // the move record being played (null between moves)
    this.target = -1;                                   // nid it's focused on
    this.flashN = 0; this.weakN = 0; this.hurt = 0;
    this.crabs = new Map();                             // id → { id, x, y, z, yaw, hp, model, … }
    this.log = { moves: [], sent: 0, sentDmg: 0, recv: 0, recvDmg: 0 };   // audits (tools/net-test.mjs --mode boss)
    this._spawnPoint();
    // pseudo attacker for squidkid damage ('damage' / 'splatted' events, death cam, kill feed)
    const self = this;
    this.attacker = { name: BOSS.name, team: 1, pos: this.pos, boss: true, isLocal: false, isBot: true, stats: { splats: 0, turf: 0, deaths: 0 }, addTurf() {}, get color() { return G.teamColors[1]; }, _nearCamera: () => true, get vel() { return self.vel; } };
    this.hz = new BossHazards(this);
    this.hz.fx.setColor(G.teamColors[1]);
    this.model = new BossModel({ ink: G.teamColors[1], weak: G.teamColors[0], quality: G.settings?.quality || 'high' });
    this.model.root.visible = false;
    this.model.root.position.copy(this.pos); this.model.root.rotation.y = this.yaw;
    G.scene.add(this.model.root);
    this.model.onFoot = (i, pos, s) => { emit('boss:foot', { pos: pos.clone(), strength: s, leg: i }); if (s > 0.5) emit('shake', { amount: 0.12 * s, pos: pos.clone() }); };
    this.model.onImpact = (socket, pos, s) => { emit('boss:impact', { socket, pos: pos.clone(), strength: s }); emit('shake', { amount: 0.5 * s, pos: pos.clone() }); };
    this.model.onEvent = (name, data) => emit('boss:fx', { name, data });
    this.st = { speed: 0, turn: 0, move: null, moveT: 0, movePhase: null, phaseDur: 0, phase: 1, stunned: false, hurt: 0, dead: false, aim: null };
    this.brain = sim ? new BossBrain(this) : null;
    this.net = { buf: [], err: new THREE.Vector3(), errV: new THREE.Vector3(), prev: null, ready: false, handoff: false };
    this._ev = { key: '', phase: 1, stun: false, dead: false, anim: 0, hp: -1, intro: false };
    this._paintBt = 0;
    this._rain = new Map();
    this.unsubs = [on('special:slam', ({ actor, pos, radius }) => {
      // Tidal Slam is actor.js's; the slammer's own client deals it to the boss (remote slams are replays)
      if (actor && !actor.remote && actor.team === 0) this.splash(actor, pos, radius, 180, 55, 'slam');
    })];
  }

  // spawn: the roomiest floor near the middle of its home ground, facing down the stage toward the squad
  _spawnPoint() {
    const nav = this.nav;
    let sx = 0, sz = 0;
    for (const i of nav.planIds) { const [x, z] = nav.xz(i); sx += x; sz += z; }
    const n = Math.max(1, nav.planIds.length), cx = sx / n, cz = sz / n;
    let best = -1, bs = -Infinity;
    for (const i of nav.planIds) {
      const [x, z] = nav.xz(i);
      const s = Math.min(nav.Dw[i], 6) * 1.5 + Math.min(nav.Dv[i], 5) - Math.hypot(x - cx, z - cz) * 0.25;
      if (s > bs) { bs = s; best = i; }
    }
    const [x, z] = best >= 0 ? nav.xz(best) : [0, 0];
    const pad = nav.pads[0];
    this.pos.set(x, nav.floorAt(x, z), z);
    this.yaw = Math.atan2(pad.x - x, pad.z - z);
    // the facing may not fit here (a pier): take the nearest heading that does
    for (let k = 0; k < 24 && !nav.turnOk(x, z, this.yaw); k++) this.yaw += (k % 2 ? 1 : -1) * k * 0.13;
    this.home = { x, z };
  }

  hpFrac() { return this.maxHp > 0 ? this.hp / this.maxHp : 0; }
  get movePhase() { return this.st.movePhase; }   // the displayed move's phase ('tele' | 'act' | 'rec' | null)
  live() { return this.match.state === 'playing' && !this.dead; }

  // ---------------------------------------------------------------------------------------------- per frame
  update(dt) {
    if (this.match.state === 'init') { this.model.root.visible = false; return; }   // loading: the clock starts with the intro
    const bt0 = this.bt;
    if (this.sim) this.brain.update(dt);
    else this._follow(dt);
    const live = this.live() && this.visible;
    if (!live && this.hz.dead < 0 && (this.dead || this.match.state === 'finish' || this.match.state === 'judge' || this.match.state === 'results')) this.hz.fizzle(this.bt);
    // host: paint the slice of boss time just simulated
    if (this.sim && live && this.bt > bt0) this.hz.paint(Math.max(bt0, this._paintBt), this.bt);
    this._paintBt = this.bt;
    this.hz.update(dt, this.bt, { live });
    this._events();
    this._crabVisuals(dt);
    if (live) this._pushActors(dt);
    this._modelUpdate(dt);
    this._flushRain(dt);
  }

  // what the model plays: the current move and its phase (or a set piece), from state alone — identical everywhere
  _modelUpdate(dt) {
    const st = this.st, m = this.move, root = this.model.root;
    root.visible = this.visible;
    root.position.copy(this.pos); root.rotation.y = this.yaw;
    st.speed = Math.hypot(this.vel.x, this.vel.z); st.turn = this.turn; st.phase = this.phase; st.stunned = this.stunned; st.dead = this.dead;
    st.hurt = this.hurt; this.hurt = 0;
    st.aim = null;
    if (this.anim) {
      st.move = this.anim === 1 ? 'intro' : 'roar'; st.movePhase = 'act'; st.moveT = this.bt - this.animT0; st.phaseDur = this.anim === 1 ? BOSS.introLen : BOSS.roarLen;
    } else if (m && !this.dead) {
      const u = this.bt - m.t0, ph = movePhaseAt(m, u), T = moveTimes(m);
      st.move = ph ? m.id : null; st.movePhase = ph;
      const start = ph === 'tele' ? 0 : ph === 'act' ? T.tele : T.tele + T.act;
      st.moveT = u - start; st.phaseDur = ph === 'tele' ? T.tele : ph === 'act' ? T.act : T.rec;
      st.aim = this._moveAim(m, u, _aim);
    } else { st.move = null; st.movePhase = null; st.moveT = 0; st.phaseDur = 0; }
    if (!st.aim && !this.dead) {
      const t = this.targetActor();
      if (t) st.aim = _aim.set(t.pos.x, t.pos.y + 1, t.pos.z);
    }
    this.model.update(dt, st);
  }

  _moveAim(m, u, out) {
    const p = m.p;
    switch (m.id) {
      case 'slam': return out.set(p.x, p.y, p.z);
      case 'sweep': { const a = u < m.d[0] ? p.a0 : beamAngle(m, u); return out.set(p.ox + Math.sin(a) * 12, p.y, p.oz + Math.cos(a) * 12); }
      case 'charge': return out.set(p.x + Math.sin(p.yaw) * (p.L + 3), p.y + 1, p.z + Math.cos(p.yaw) * (p.L + 3));
      case 'barrage': { const b = p.b.find((x) => x[3] + 0.2 > u) || p.b[p.b.length - 1]; return out.set(b[0], b[1], b[2]); }
      default: return null;
    }
  }

  targetActor() { return this.target >= 0 ? G.actors.find((a) => (a.nid ?? a.slot) === this.target && a.alive) || null : null; }

  // UI / audio events, raised from the displayed state on every client (the host's sim and the guests' replay alike)
  _events() {
    const E = this._ev;
    if (this.anim !== E.anim) {
      E.anim = this.anim;
      if (this.anim === 1 && !E.intro) { E.intro = true; emit('boss:intro', { boss: this, dur: BOSS.introLen }); }
    }
    const m = this.move, ph = m && !this.dead ? movePhaseAt(m, this.bt - m.t0) : null;
    const key = ph ? m.t0 + ph : '';
    if (key !== E.key) {
      E.key = key;
      if (ph) {
        const T = moveTimes(m);
        emit('boss:move', { id: m.id, phase: ph, dur: ph === 'tele' ? T.tele : ph === 'act' ? T.act : T.rec, boss: this });
      }
    }
    if (this.stunned !== E.stun) {
      E.stun = this.stunned;
      if (this.stunned) { const T = m ? moveTimes(m) : null; emit('boss:stun', { dur: T ? Math.max(0.5, m.t0 + T.end - this.bt) : 1.5, boss: this }); }
    }
    if (this.phase !== E.phase) { E.phase = this.phase; this.model.setPhase?.(this.phase); emit('boss:phase', { phase: this.phase, boss: this }); }
    if (Math.abs(this.hp - E.hp) > 0.01) { E.hp = this.hp; emit('boss:hp', { hp: this.hp, max: this.maxHp }); }
    if (this.dead && !E.dead) {
      E.dead = true;
      const by = G.actors.find((a) => (a.nid ?? a.slot) === this.killer) || null;
      for (const c of this.crabs.values()) { if (!c.dead) G.fx?.burst(_v.set(c.x, c.y + 0.3, c.z), undefined, G.teamColors[1], { count: 6, speed: 3, size: 0.08 }); c.dead = true; this._crabPopFx(c, true); }
      emit('boss:defeat', { by, boss: this });
      emit('shake', { amount: 0.9, pos: this.pos.clone() });
    }
  }

  // squidkids can't walk through the boss: owned ones are pushed out of its body (remote ones by their owners).
  // [b5-caldera] fix rounds A5.1, A6.3, A6.4, A6.5: the same on every boss stage. Each frame, for each body inside the push
  // circles:
  // - ONE way out of the whole body: to the nearest point of the outline of its circles together (_wayOut); where that is
  //   refused, the quickest straight way out that is not (_otherWay), kept until the body is out;
  // - a way is refused by a solid on it (_clear: on every stage) or, where the stage answers (Highmark's lava: stageMods
  //   pushOk), by missing floor under it: the push never presses a body into a wall nor carries it off its floor;
  // - one frame moves it no farther than the boss itself came on at it that way (walk, turn or charge: _bodyV) plus
  //   BOSS_PUSH_EASE x dt: in front of the boss it is carried and never sinks in; found deep, it is eased out;
  // - its own velocity into the boss is taken away in every frame it is inside, moved or not, and where every way is
  //   refused what it walked in this frame is taken back: the boss can walk over a body, a body never walks into the boss;
  // - never the opposite way within TURN_BACK s.
  // E.k is what the push did this frame: 1 the nearest way, 2 another way, 0 held (every way refused), 3 waiting (TURN_BACK)
  _pushActors(dt) {
    if (!(dt > 0)) return;
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw), S = this.match.stage;
    const SR = S && S.h?.pushOk?.length ? S : null, idt = 1 / dt;
    this._bodyV(s, c, idt);
    // (held bodies look for a way out in turn: up to two of them each frame, never oftener than every 0.012 s)
    const turns = Math.max(1, Math.ceil((this._heldN || 0) / 2), Math.ceil(0.012 * idt - 0.01)); let i = this._pushN = ((this._pushN || 0) + 1) % 5040, heldN = 0;
    for (const a of G.actors) {
      i++;
      if (a.remote || !a.alive || a.pos.y > this.pos.y + 4.2) continue;
      const E = (a._bossEase ||= { x: 0, z: 0, at: -9, wx: 0, wz: 0, k: -1, mx: 0, mz: 0, bt: -9, look: -9, rev: -9, pass: 0, own: false, lx: 9, lz: 9, ox: 0, oz: 0, uncut: null });   // where it was left and when, its way, its last move, [b5-caldera] A6.18: its roll line (as the push left it; as pressed)
      const x0 = a.pos.x, z0 = a.pos.z, dx = x0 - this.pos.x, dz = z0 - this.pos.z;
      const n = dx * dx + dz * dz < PUSH_R2 ? this._wayOut(x0, z0, s, c, _way) : null;
      const seen = this.bt - E.at < 0.1 && Math.hypot(x0 - E.x, z0 - E.z) < 1.5;   // (put somewhere else since: a respawn, a jump: a new start)
      if (!seen) E.bt = -9;
      if (!seen || !n) { E.k = -1; E.wx = E.wz = 0; }
      const U = E.uncut; E.uncut = null; if (!n && U && SR) this._lateCut(a, SR, U, dt);   // [b5-caldera] A6.24b
      if (!n) { E.x = x0; E.z = z0; E.at = this.bt; continue; }
      this._pushOne(a, SR, n[0], n[1], n[2], seen, s, c, dt, idt, E, i % turns === 0);
      if (E.k === 0) heldN++;
      E.x = a.pos.x; E.z = a.pos.z; E.at = this.bt;
    }
    this._heldN = heldN;
  }
  _pushOne(a, S, ux, uz, near, seen, s, c, dt, idt, E, turn) {
    const x0 = a.pos.x, z0 = a.pos.z, v = a.vel, D = S && lineOf(a.weaponRunner), Dx = D ? D.x : 0, Dz = D ? D.z : 0;   // [b5-caldera] A6.18 (D)
    // in the air over no floor (a jump across the lava past the boss): the push has no floor to keep it on and lets it be
    if (S && !a.grounded && !S.pushOk(a, x0, z0)) { E.k = 0; return; }
    // the velocity into the boss
    const vn = v.x * ux + v.z * uz;
    if (vn < 0) { v.x -= vn * ux; v.z -= vn * uz; }
    // (a dodge roll or a dash sets the velocity anew every frame, along its own direction: the part into the boss is taken out
    // of that, and it runs on along the body as along a wall. A Twinfire roll at 15 m/s stood 1.1 m in it for 0.75 s)
    offRoll(a.weaponRunner, ux, uz);
    const kit = !S || a.grounded ? null : a.weaponRunner?.kit, leap = !!(kit?.mitts && kit.leaping && kit.seen === G.time), vx1 = v.x, vz1 = v.z;   // [b5-caldera] A6.24 (seen: the kit flew it this frame; a special or a super jump that took the body over leaves the bit standing)
    this._overlap(a);
    const recent = this.bt - E.bt < TURN_BACK, on = seen && (E.wx !== 0 || E.wz !== 0); let W = _w0;
    // the way it is on, while it is another way than the nearest or the nearest has swung round since; the nearest; another
    let k = 0; const back = recent && ux * E.mx + uz * E.mz < -0.4;
    if (on && (E.k === 2 || ux * E.wx + uz * E.wz < 0.25) && this._tryWay(a, S, E.wx, E.wz, s, c, dt, W)) {
      k = 2;
      // (still a long way on it: the nearest, should it have opened and be much quicker; now and then a look at all the others)
      if (W.t > 0.05) {
        const t = W.t * 0.75;
        if (!back && this._tryWay(a, S, ux, uz, s, c, dt, _w1) && _w1.t < t) { k = 1; W = _w1; }
        else if (W.t > 0.15 && this.bt - E.look > 0.09) {
          E.look = this.bt;
          // (a way that began short and grew long as the boss turned: back the way it came, once in 0.5 s, for one less than half
          // as long; it stands for the frame it turns round in. By the causeway's edge a kid 0.04 m in, a slide of 0.6 m before it,
          // went 6 m through a turning boss, 1.4 m deep, with 1.9 m open behind it all the while)
          const T0 = W.t, turnRound = recent && T0 > 0.3 && this.bt - E.rev > 0.5;
          if (this._otherWay(a, S, ux, uz, near, recent && !turnRound, s, c, dt, E, _w1, t)) {
            const op = recent && _w1.x * E.mx + _w1.z * E.mz < -0.4;
            if (!op) W = _w1; else if (_w1.t < T0 * 0.5) { W = _w1; W.step = 0; E.rev = this.bt; E.bt = -9; }
          }
          // (and between those directions: in a corner the short way out may be a gap a few degrees wide)
          if (W.t > 0.15 && this._otherWay(a, S, ux, uz, near, recent, s, c, dt, E, _w2, W === _w1 ? W.t * 0.9 : t, 1)) W = _w2;
        }
      }
    }
    if (!k && !back && this._tryWay(a, S, ux, uz, s, c, dt, W)) k = 1;
    if (!k && on && E.k === 1 && this._tryWay(a, S, E.wx, E.wz, s, c, dt, W)) k = 2;
    // (none found: from then on two passes of the looks each time it is its turn: with one or two held, a way that opens is
    // found within 0.05 s)
    const held = E.k === 0 && seen;
    // (in no more than contact, CONTACT m, it stands there as at a wall: no slide for a centimetre)
    if (!k && near > CONTACT && (turn || !held)) {
      // (a step it walked in itself and that was taken back is no move of the push's: the way it walks is as good as any)
      const p = held ? (E.pass = (E.pass + 1) % 6) : -1, rec = recent && !E.own;
      if (this._otherWay(a, S, ux, uz, near, rec, s, c, dt, E, W, Infinity, p) || (held && this._otherWay(a, S, ux, uz, near, rec, s, c, dt, E, W, Infinity, E.pass = (E.pass + 1) % 6))) {
        k = 2; E.look = this.bt;
        // (a long one: is one between those directions quicker?)
        if (W.t > 0.3 && this._otherWay(a, S, ux, uz, near, rec, s, c, dt, E, _w1, W.t * 0.9, 1)) W = _w1;
        // (against the last step taken back: this frame its own step just stands, the push goes on from the next)
        if (recent && E.own && W.x * E.mx + W.z * E.mz < -0.4) { W.step = 0; E.bt = -9; }
      }
    }
    let tx = x0, tz = z0, rx = 0, rz = 0;
    if (k) {
      tx += W.x * W.step; tz += W.z * W.step; rx = W.x * W.rest * 4; rz = W.z * W.rest * 4;   // (rest m in the next 0.25 s)
      // (still on its way out: what it walks against it goes, and as much as its legs put back into it by the next frame, or a
      // kid holding the stick the other way takes a quarter longer)
      const vk = v.x * W.x + v.z * W.z, on1 = vk + (vn < 0 ? vn * (ux * W.x + uz * W.z) : 0) < 0 && W.step < W.len - 1e-4 ? PLAYER.reverseDecel * dt : 0;
      if (vk < on1) { v.x += (on1 - vk) * W.x; v.z += (on1 - vk) * W.z; }
      if (W.step < W.len - 1e-4) offRoll(a.weaponRunner, W.x, W.z);   // (a Twinfire roll against it held a body 0.53 s: JOB-59)
      E.wx = W.x; E.wz = W.z;
      if (W.step > 1e-3) { E.mx = W.x; E.mz = W.z; E.bt = this.bt; E.own = false; }
      if (W.step >= W.len - 1e-4) E.wx = E.wz = 0;   // (out: the next way is a new one)
    } else {
      if (back) k = 3; E.wx = E.wz = 0;
      // held: what it walked into the boss since the last frame is taken back; where that spot is refused, its whole step (it
      // stood there). [b5-caldera] fix round A6.18, ruling 29: that whole step (E.x, E.z below) is not asked of the stage: it is
      // the spot the body stood on by itself one frame before, by the rim of its foot at times, and no push onto a refused one
      const w = seen ? Math.min(-((x0 - E.x) * ux + (z0 - E.z) * uz), near) : 0, most = this._pushV(x0, z0, ux, uz, s, c) * dt;
      if (w > 1e-5 && vn < -0.01) {   // (it walks; an idle one the collision set right is left where it is)
        // (against the push's last move: under what would throw it back)
        const l = Math.min(w, most, recent && !E.own && ux * E.mx + uz * E.mz < -0.4 ? 0.09 : most), hx = x0 + ux * l, hz = z0 + uz * l;
        if (this._fitsNow(a, hx, hz) && (!S || S.pushOk(a, hx, hz))) { tx = hx; tz = hz; } else { const bx = E.x - x0, bz = E.z - z0, bl = Math.hypot(bx, bz); if (bl <= this._pushV(x0, z0, bx / bl, bz / bl, s, c) * dt && this._fitsNow(a, E.x, E.z)) { tx = E.x; tz = E.z; } }
        const q = Math.hypot(tx - x0, tz - z0); if (q > 0.05) { E.mx = (tx - x0) / q; E.mz = (tz - z0) / q; E.bt = this.bt; E.own = true; }
      }
    }
    a.pos.x = tx; a.pos.z = tz; E.k = k;
    if (S) {
      // the velocity it keeps never leads off its floor, by itself or with the rest of its way: where it would, the part toward
      // the missing floor is taken away, and if that is not enough all of it (the way itself has been asked)
      const moving = v.x * v.x + v.z * v.z > 1e-4;
      // [b5-caldera] fix round A6.24 (ruling 54): a Mitts leap in the air is asked for the whole of its flight, not for 0.25 s along a floor it
      // is not on. Dry, it goes on: on the kid's own line but for the part into the boss, or else (it leads against the way out the push
      // is on) as the push left it. Neither dry: in the last frame the boss has it the same two cuts as below, each only where THAT
      // flight is dry; before that, or with nothing dry, as any other body. One aimed AT the boss (within 45 degrees of straight into it where it
      // touches it) is stopped as any other body is, and what is left of it asked and cut in that last frame
      let ruled = false;
      if (leap && !kit.atBoss && kit.leapV.x * ux + kit.leapV.z * uz < -0.7 * kit.leapH) kit.atBoss = true;
      // [b5-caldera] A6.24b (ruling 55 c): nor has one the free pass that flies within 45 degrees of straight against the way the push takes it out, once it
      // has for AGAINST s: the boss turns into it as fast as the push eases it out, and it runs on along the body, deeper and deeper (0.56 m for 0.06 m)
      const bent = v.x !== vx1 || v.z !== vz1, against = leap && bent && vx1 * W.x + vz1 * W.z < -0.7 * Math.hypot(vx1, vz1);
      if (against && kit.against > AGAINST) kit.atBoss = true;
      if (leap && moving && !kit.atBoss) {
        if (this._flies(a, S, tx, tz, vx1, vz1, dt)) { ruled = true; if (against) kit.against += dt; } else ruled = bent && this._flies(a, S, tx, tz, v.x, v.z, dt);
        if (!ruled) { if (this._handNext(a, S, tx, tz, s, c, dt)) E.uncut = kit; else ruled = this._cutLeap(a, S, tx, tz, rx, rz, dt); }
      }
      if (moving && !ruled && !this._keeps(a, S, tx, tz, rx, rz)) {
        this._offMissing(a, S, tx, tz, rx, rz);
        if (!this._keeps(a, S, tx, tz, rx, rz)) { v.x = 0; v.z = 0; }
      }
      if (leap && kit.atBoss && (v.x !== 0 || v.z !== 0)) { if (this._handNext(a, S, tx, tz, s, c, dt)) E.uncut = kit; else if (!this._flies(a, S, tx, tz, v.x, v.z, dt)) this._cutLeap(a, S, tx, tz, rx, rz, dt); }   // [b5-caldera] A6.24, A6.24b (uncut)
      // [b5-caldera] fix rounds A6.18, A6.21 (rulings 28, 43): the same for the line of a roll or a dash, in every frame the boss has
      // the body in hand: whether it bent that line or only shoved the body along it. (E.lx, E.lz: the line as the push left it, so
      // another one is a new press; E.ox, E.oz: as the kid pressed it. A roll the boss never has in hand is the kid's own)
      if (D) {
        if (Dx !== E.lx || Dz !== E.lz) { E.ox = Dx; E.oz = Dz; }
        this._keepLine(a, S, D, tx, tz, ux, uz, E); E.lx = D.x; E.lz = D.z;
      } else E.lx = E.lz = 9;
      const P = (a._bossPush ||= { x: 0, z: 0, bt: -9 });   // for the squad bots' edge guard (pushV): this frame's move as a velocity
      P.x = (tx - x0) * idt; P.z = (tz - z0) * idt; P.bt = this.bt;
    }
  }
  // [b5-caldera] fix rounds A6.18, A6.21: a roll or a dash the boss has in hand never leads off its floor. The whole of what is left of it is
  // asked, for once it is clear of the boss nothing looks at it again. Where it leads onto a spot the stage refuses, the part of it
  // toward the missing floor is taken out: it goes on along the lip, up to 45 degrees off, and no farther that way than the kid's
  // own press would have gone; into the boss by up to 20 degrees (it follows the boss's round side through between it and the lip:
  // else a roll along a lip stopped beside the boss). Where that is not enough it is cut short: it ends at the lip, or where it is
  _keepLine(a, S, D, x, z, ux, uz, E) {
    const L = lineLeft(a) * 4, dx = D.x, dz = D.z, dl = Math.hypot(dx, dz), ask = (kx, kz) => S.pushOk(a, x, z, kx * L, kz * L);   // (pushOk looks 0.25 s ahead, + the foot)
    if (dl < 1e-3 || ask(dx, dz)) return;
    for (let i = 2; i <= 12; i += 2) for (let sg = 1; sg >= -1; sg -= 2) {
      const co = TURN[i][0], si = TURN[i][1] * sg, kx = (dx * co - dz * si) / dl, kz = (dz * co + dx * si) / dl, q = Math.min(dl * co, E.ox * kx + E.oz * kz);
      if (q > 0.05 && kx * ux + kz * uz > -0.35 && ask(kx * q, kz * q)) { D.x = kx * q; D.z = kz * q; return; }
    }
    let q = 0.75; while (q > 0 && !ask(dx * q, dz * q)) q -= 0.25;
    D.x = dx * q; D.z = dz * q;
  }
  // (with the rest of its way only where it turns that way by more than a little: the way alone has been asked)
  _keeps(a, S, x, z, rx, rz) { const v = a.vel; return S.pushOk(a, x, z, v.x, v.z) && ((!rx && !rz) || v.x * v.x + v.z * v.z < 0.25 || S.pushOk(a, x, z, v.x + rx, v.z + rz)); }
  // [b5-caldera] A6.24 (moved out of _pushOne as it was): the part of its velocity toward the missing floor round (tx, tz) taken away
  _offMissing(a, S, tx, tz, rx, rz) {
    const v = a.vel, m = PLAYER.footRadius + 0.25 * Math.max(Math.hypot(v.x, v.z), Math.hypot(v.x + rx, v.z + rz)); let ex = 0, ez = 0;
    for (const [qx, qz] of _RING) if (!S.pushOk(a, tx + qx * m, tz + qz * m) || !S.pushOk(a, tx + qx * m * 0.5, tz + qz * m * 0.5)) { ex += qx; ez += qz; }
    const el = Math.hypot(ex, ez), ve = el > 1e-3 ? (v.x * ex + v.z * ez) / el : 0;
    if (ve > 0) { v.x -= (ve * ex) / el; v.z -= (ve * ez) / el; }
  }
  // [b5-caldera] A6.24: does a's leap come down dry from (x, z) at (vx, vz)? Then that is its velocity. And the two cuts for one that does not
  _flies(a, S, x, z, vx, vz, dt) { if (!MAIN_KITS.mitts.leapDry(S, a, x, z, vx, vz, !a.weaponRunner.kit.atBoss, dt)) return false; a.vel.x = vx; a.vel.z = vz; return true; }
  _handNext(a, S, x, z, s, c, dt) {   // will the push have a in hand again in the next frame (as the boss moves now, and over floor)?
    const nx = x + a.vel.x * dt, nz = z + a.vel.z * dt;
    return PUSH_C.some((p, i) => { const q = this._bodyPrev[i], w = q.jump ? 0 : dt; return Math.hypot(nx - this.pos.x - s * p.z - q.vx * w, nz - this.pos.z - c * p.z - q.vz * w) < p.r - 0.03; }) && S.pushOk(a, nx, nz);
  }
  _cutLeap(a, S, x, z, rx, rz, dt) {
    const v = a.vel, vx = v.x, vz = v.z; this._offMissing(a, S, x, z, rx, rz);
    if (((v.x !== vx || v.z !== vz) && this._flies(a, S, x, z, v.x, v.z, dt)) || this._flies(a, S, x, z, 0, 0, dt)) return true;
    v.x = vx; v.z = vz; return false;
  }
  // [b5-caldera] fix round A6.24b: a leap found wet (or one at the boss, not asked yet) was not cut, for the push was to have it again in this frame, and it
  // did not (E.uncut: the boss stopped short at a pose it cannot stand in): asked and cut now
  _lateCut(a, S, kit, dt) {
    const v = a.vel; if (a.grounded || a.weaponRunner?.kit !== kit || !kit.leaping || kit.seen !== G.time || v.x * v.x + v.z * v.z < 1e-4) return;
    if (!this._flies(a, S, a.pos.x, a.pos.z, v.x, v.z, dt)) this._cutLeap(a, S, a.pos.x, a.pos.z, 0, 0, dt);
  }
  // may the push take the body out along (kx, kz)? → W: this frame's step, the length out, and the way still to go in the next
  // 0.25 s (to the outline, or as far as the boss comes on that way). The whole way is asked: a way that ends at a wall or at
  // the lava before the body is out is no way out
  _tryWay(a, S, kx, kz, s, c, dt, W, still = false, t = -1) {
    const x0 = a.pos.x, z0 = a.pos.z, sp = this._pushV(x0, z0, kx, kz, s, c), ap = sp - BOSS_PUSH_EASE, len = this._exitLen(x0, z0, kx, kz, s, c);
    if (t < 0) t = this._exitT(x0, z0, kx, kz, sp);
    const step = Math.min(len, sp * dt), way = len > step && !still ? Math.max(len, t * sp) : len;
    const rest = Math.max(way - step, ap * 0.25), x = x0 + kx * step, z = z0 + kz * step;
    if ((S && !S.pushOk(a, x, z, kx * rest * 4, kz * rest * 4)) || !this._fitsNow(a, x, z) || !this._clear(a, x0, z0, kx, kz, step, way)) return false;
    W.x = kx; W.z = kz; W.step = step; W.len = len; W.rest = rest; W.t = t;
    return true;
  }
  // the nearest way is refused: the quickest other straight way out, the boss's own motion counted. Past a
  // right angle (over to the far side of the boss) only for a body more than DEEP in it: one that merely touches the boss
  // is never drawn through it, but for less than PASS_BY m by a boss that walks or charges past it (a charge that brushed a kid by a wall
  // rode it along for 17 m instead of leaving it behind), and, while the boss stands, never by a way over LONG_T s (a kid
  // brushing it was led 4.4 m along the inside of it, 1.36 m deep: 0.55 s). Not back the way it came; rather not against the kid's own walk, nor along with the boss's
  // walk beside it (it passes the kid, it does not drag it along the edge)
  _otherWay(a, S, ux, uz, near, recent, s, c, dt, E, W, tMax, only = 0) {
    const x0 = a.pos.x, z0 = a.pos.z, v = a.vel, av = Math.hypot(v.x, v.z), bv = Math.hypot(this.vel.x, this.vel.z);
    const beside = bv > 0.5 && ux * this.vel.x + uz * this.vel.z < 0.5 * bv, side = -uz * (v.x - this.vel.x) + ux * (v.z - this.vel.z) >= 0 ? 1 : -1;
    const stands = bv < 0.5 && Math.abs(this._yawV) < 0.3;
    // (every 15 degrees: 0 as they are, 1 the ones between; 2-5 as if the boss stood still from now on, a quarter of the
    // steps each. only: that pass; -1: 0, 1 and 2)
    for (let pass = Math.max(0, only), end = only < 0 ? 2 : pass; pass <= end; pass++) {
      const N = near > DEEP || (bv > 2 && near > 0.05) ? 48 : 26; let m = 0;
      for (let i = PASS[pass]; i <= N; i += 4) for (let sg = 1; sg >= -1; sg -= 2) {
        if (i === 48 && sg < 0) continue;
        const co = TURN[i][0], si = TURN[i][1] * sg, kx = ux * co - uz * si, kz = uz * co + ux * si;
        if (recent && kx * E.mx + kz * E.mz < -0.4) continue;
        const sp = this._pushV(x0, z0, kx, kz, s, c); let q = this._exitT(x0, z0, kx, kz, sp);
        if (q >= tMax || (near <= DEEP && ((q > LONG_T && stands) || (i > 26 && q * sp > PASS_BY)))) continue;
        const t = q;
        if (sg !== side) q += 0.02;
        if (i > 26 && near <= DEEP) q += 0.15;
        if (av > 1 && kx * v.x + kz * v.z < -0.3 * av) q += 0.15;
        if (beside && kx * this.vel.x + kz * this.vel.z > 0.3 * bv) q += 0.2;
        let j = m++; while (j > 0 && _cq[j - 1] > q) { _cq[j] = _cq[j - 1]; _cx[j] = _cx[j - 1]; _cz[j] = _cz[j - 1]; _ct[j] = _ct[j - 1]; j--; }
        _cq[j] = q; _cx[j] = kx; _cz[j] = kz; _ct[j] = t;
      }
      for (let j = 0; j < m; j++) if (this._tryWay(a, S, _cx[j], _cz[j], s, c, dt, W, pass > 1, _ct[j])) return true;
    }
    return false;
  }
  // the body as the collision sees it (physics.js collideBody: a capsule lifted by a step) at (x, y, z): does it reach into no
  // solid by more than m? feet: the whole of it, from its feet (in the air nothing steps it up)
  _fits(a, x, y, z, m, feet = false) {
    const sq = a.form === 'squid';
    return G.physics.bodyFits(_pp.set(x, y, z), PLAYER.radius, feet ? 0.05 : sq ? PLAYER.squidBodyLift : PLAYER.stepUp, sq ? PLAYER.squidHeight : PLAYER.height, sq, m);
  }
  // how far it may: no farther than it does where it is (+ 5 mm; a free one 15 mm), and its middle never → _ov.m, in the air _ov.f with its feet
  _overlap(a) { _ov.m = this._reach(a, false); _ov.f = a.grounded ? -1 : this._reach(a, true); }
  _reach(a, feet) {
    const R = PLAYER.radius, p = a.pos;
    if (this._fits(a, p.x, p.y, p.z, 0.005, feet)) return 0.015;   // (a face it only brushes by a centimetre does not close a way)
    let lo = 0.005, hi = R; for (let i = 0; i < 7; i++) { const q = (lo + hi) / 2; if (this._fits(a, p.x, p.y, p.z, q, feet)) hi = q; else lo = q; }
    return Math.min(Math.max(hi + 0.005, 0.015), R - 0.005);
  }
  _fitsNow(a, x, z) { return this._fits(a, x, a.pos.y, z, _ov.m) && (_ov.f < 0 || this._fits(a, x, a.pos.y, z, _ov.f, true)); }
  // no solid on the way, from this frame's step to its end, every 0.3 m. A standing body goes with the floor as its feet do: up
  // a ramp or a step, and down again off the far side of it (where the ramp's own flank or a wall may shut it in)
  _clear(a, x0, z0, kx, kz, step, way) {
    const sq = a.form === 'squid', up = (sq ? PLAYER.squidStepUp : PLAYER.stepUp) + 0.05, m = Math.max(_ov.m, 0.02), end = way - 1e-3;
    let y = a.pos.y, low = 0;
    for (let d = step, i = 0; i < 60; i++) {
      const x = x0 + kx * d, z = z0 + kz * d, g = a.grounded ? G.level.groundHeight(x, z, y + up, sq) : -Infinity;
      if (g < y - 0.02 && y - g <= PLAYER.stepDown) {
        // (on the lip itself it still stands on the upper floor; two in a row where it does not fit below: shut in)
        if (this._fits(a, x, g, z, m)) { y = g; low = 0; } else if (++low > 1 || !this._fits(a, x, y, z, m)) return false;
      } else if (g > y + 0.02 && this._fits(a, x, g, z, m)) y = g;
      else if (i && !this._fits(a, x, y, z, m)) return false;
      if (d >= end) break;
      d = Math.min(way, d + 0.3);
    }
    return true;
  }
  // the way out of the body's push circles together, from (x, z): out = [unit x, unit z, length] to the nearest point of
  // their common outline — a circle's rim where no other circle covers it, or where two cross; null outside them all
  _wayOut(x, z, s, c, out) {
    const dx = x - this.pos.x, dz = z - this.pos.z, w = dx * s + dz * c, u = dx * c - dz * s;   // ahead, aside
    let inside = false, bw = 0, bu = 0, best = Infinity;
    for (let i = 0; i < PUSH_C.length; i++) {
      const p = PUSH_C[i], d = Math.hypot(w - p.z, u);
      if (d >= p.r) continue;
      inside = true;
      const nw = d > 1e-3 ? (w - p.z) / d : 0, nu = d > 1e-3 ? u / d : 1, qw = p.z + nw * p.r, qu = nu * p.r;   // (dead centre: aside)
      if (p.r - d < best && !this._covered(qw, qu, i, i)) { best = p.r - d; bw = nw; bu = nu; }
    }
    if (!inside) return null;
    for (const N of NOTCH) {
      const d = Math.hypot(N[0] - w, N[1] - u);
      if (d < best && d > 1e-6 && !this._covered(N[0], N[1], N[2], N[3])) { best = d; bw = (N[0] - w) / d; bu = (N[1] - u) / d; }
    }
    out[0] = bw * s + bu * c; out[1] = bw * c - bu * s; out[2] = best;
    return out;
  }
  _covered(w, u, i, j) { for (let k = 0; k < PUSH_C.length; k++) if (k !== i && k !== j && Math.hypot(w - PUSH_C[k].z, u) < PUSH_C[k].r - 1e-6) return true; return false; }
  // how far it is from (x, z) along (ux, uz) until it is out of every circle
  _exitLen(x, z, ux, uz, s, c) {
    const dx = x - this.pos.x, dz = z - this.pos.z, w = dx * s + dz * c, u = dx * c - dz * s, vw = ux * s + uz * c, vu = ux * c - uz * s;
    let t = 0;
    for (let n = 0; n <= PUSH_C.length; n++) {
      let more = false;
      for (const p of PUSH_C) {
        const pw = w + vw * t - p.z, pu = u + vu * t, q = pw * pw + pu * pu - p.r * p.r;
        if (q >= -1e-6) continue;
        const h = pw * vw + pu * vu; t += -h + Math.sqrt(h * h - q); more = true;
      }
      if (!more) break;
    }
    return t;
  }
  // how fast the push may move a body at (x, z) along (kx, kz): what the circles it is in come on that way (walk and turn), +
  // the easing
  _pushV(x, z, kx, kz, s, c) {
    let ap = 0;
    for (let i = 0; i < PUSH_C.length; i++) {
      const p = PUSH_C[i], q = this._bodyPrev[i];
      if (!q.jump && Math.hypot(x - this.pos.x - s * p.z, z - this.pos.z - c * p.z) < p.r) ap = Math.max(ap, q.vx * kx + q.vz * kz);
    }
    return ap + BOSS_PUSH_EASE;
  }
  // the time it takes to be out along (kx, kz) at sp m/s while the boss moves and turns on as it does now (in 0.04 s steps, the
  // last one cut to where it leaves; 1.2 s: not out)
  _exitT(x, z, kx, kz, sp) {
    const B = this._bodyPrev[1], w = this._yawV, vx = B.jump ? 0 : B.vx, vz = B.jump ? 0 : B.vz, q = 0.04;   // (circle 1 is the boss's middle)
    let px = this.pos.x, pz = this.pos.z, sn = Math.sin(this.yaw), cs = Math.cos(this.yaw), last = 0;
    const sw = Math.sin(w * q), cw = Math.cos(w * q);
    for (let t = 0; t < 1.2; t += q) {
      let d = 0;
      for (let i = 0; i < PUSH_C.length; i++) { const p = PUSH_C[i], dx = x - px - sn * p.z, dz = z - pz - cs * p.z, h = dx * dx + dz * dz; if (h < p.r * p.r) d = Math.max(d, p.r - Math.sqrt(h)); }
      if (d <= 0) return t - q * Math.min(1, Math.max(0, 1 - last / (sp * q)));
      last = d; x += kx * sp * q; z += kz * sp * q; px += vx * q; pz += vz * q;
      const n = sn * cw + cs * sw; cs = cs * cw - sn * sw; sn = n;
    }
    return 1.2;
  }
  // [b5-caldera] fix round A6.3: each body circle's velocity this frame (walk + turn), for pushV's look before contact and
  // (A6.4) the push's bound
  _bodyV(s, c, idt) {
    const y = this._yawP, dy = y && this.bt - y.bt < 0.1 ? angleDiff(y.a, this.yaw) * idt : 0; this._yawV = Math.abs(dy) < 6 ? dy : 0; (this._yawP = y || { a: 0, bt: 0 }).a = this.yaw; this._yawP.bt = this.bt;   // (rad/s; a jump of the yaw is no turn)
    const B = (this._bodyPrev ||= FLOOR_BODY.map(() => ({ x: 0, z: 0, vx: 0, vz: 0, jump: false, bt: -9 })));
    for (let i = 0; i < FLOOR_BODY.length; i++) {
      const x = this.pos.x + s * FLOOR_BODY[i].z, z = this.pos.z + c * FLOOR_BODY[i].z, q = B[i];
      const fresh = this.bt - q.bt < 0.1;
      q.vx = fresh ? (x - q.x) * idt : 0; q.vz = fresh ? (z - q.z) * idt : 0;
      const ql = Math.hypot(q.vx, q.vz); q.jump = ql > JUMP_V;   // (it was put there, it did not walk: no approach to carry a body by)
      if (ql > BODY_VMAX) { q.vx *= BODY_VMAX / ql; q.vz *= BODY_VMAX / ql; }
      q.x = x; q.z = z; q.bt = this.bt;
    }
  }
  // [b5-caldera] fix round A6.3 (3): the push the body gives actor a, as a velocity, while a is within the push radius +
  // pad of the body — the last frame's push if there was one, else the body's approach along its normal; null when the
  // body is not that near, or the stage asks no push query (every stage but Highmark: the edge guard as ever)
  pushV(a, pad = 0.5) {
    if (!this.live() || !this.visible || !this._bodyPrev || a.pos.y > this.pos.y + 4.2) return null;
    const S = this.match.stage; if (!(S && S.h?.pushOk?.length)) return null;
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw);
    let near = false, px = 0, pz = 0;
    for (let i = 0; i < FLOOR_BODY.length; i++) {
      const b = FLOOR_BODY[i], cx = this.pos.x + s * b.z, cz = this.pos.z + c * b.z;
      const dx = a.pos.x - cx, dz = a.pos.z - cz, d = Math.hypot(dx, dz);
      if (d >= b.r + 0.75 + pad) continue;
      near = true;
      const q = this._bodyPrev[i], nx = d > 1e-3 ? dx / d : s, nz = d > 1e-3 ? dz / d : c, ap = q.vx * nx + q.vz * nz;
      if (ap > 0 && ap > px * nx + pz * nz) { px = ap * nx; pz = ap * nz; }
    }
    if (!near) return null;
    const P = a._bossPush;
    if (P && this.bt - P.bt < 0.05 && Math.hypot(P.x, P.z) > Math.hypot(px, pz)) return _pvOut.set(P.x, 0, P.z);
    return _pvOut.set(px, 0, pz);
  }

  // ---------------------------------------------------------------------------------------------- damage intake
  // Nearest hit shape (or crablet) along the segment a→b, within `pad` of its surface → _hs or null.
  segHit(a, b, pad = 0) {
    if (!this.visible || this.dead) return this._segCrabs(a, b, pad, null);
    let best = null;
    const abx = b.x - a.x, aby = b.y - a.y, abz = b.z - a.z, L2 = abx * abx + aby * aby + abz * abz || 1e-9;
    for (const h of this.model.hitShapes) {
      if (!h.active) continue;
      const c = h.pos;
      let t = ((c.x - a.x) * abx + (c.y - a.y) * aby + (c.z - a.z) * abz) / L2;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const px = a.x + abx * t - c.x, py = a.y + aby * t - c.y, pz = a.z + abz * t - c.z;
      const R = h.r + pad, d2 = px * px + py * py + pz * pz;
      if (d2 > R * R) continue;
      // entry point along the segment (back off from the closest point)
      const back = Math.sqrt(Math.max(0, R * R - d2) / L2);
      const te = Math.max(0, t - back);
      // weak spheres sit on the shell: when both are hit, the weak one wins only if it is (nearly) in front
      const key = te - (h.weak ? 0.02 : 0);
      if (!best || key < best.key) best = { key, t: te, target: h, weak: h.weak };
    }
    const crab = this._segCrabs(a, b, pad, best);
    if (crab) return crab;
    if (!best) return null;
    _hs.t = best.t; _hs.target = best.target; _hs.weak = best.weak;
    _hs.point.set(a.x + abx * best.t, a.y + aby * best.t, a.z + abz * best.t);
    _hs.dist = Math.sqrt(L2) * best.t;
    return _hs;
  }
  _segCrabs(a, b, pad, best) {
    let hit = null;
    const abx = b.x - a.x, aby = b.y - a.y, abz = b.z - a.z, L2 = abx * abx + aby * aby + abz * abz || 1e-9;
    for (const c of this.crabs.values()) {
      if (c.dead) continue;
      const cy = c.y + 0.35;
      let t = ((c.x - a.x) * abx + (cy - a.y) * aby + (c.z - a.z) * abz) / L2;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const px = a.x + abx * t - c.x, py = a.y + aby * t - cy, pz = a.z + abz * t - c.z, R = 0.55 + pad;
      if (px * px + py * py + pz * pz > R * R) continue;
      if ((best && t >= best.t) || (hit && t >= hit.t)) continue;
      hit = { t, target: c };
    }
    if (!hit) return null;
    _hs.t = hit.t; _hs.target = hit.target; _hs.weak = false;
    _hs.point.set(a.x + abx * hit.t, a.y + aby * hit.t, a.z + abz * hit.t);
    _hs.dist = Math.sqrt(L2) * hit.t;
    return _hs;
  }
  // a roller's drum (pos + forward): the lowest shapes it can reach — claws, belly — or a crablet → { target, point, boss }
  rollHit(pos, fx, fz, width) {
    const cx = pos.x + fx * 0.8, cz = pos.z + fz * 0.8, cy = pos.y + 0.45, R = width / 2 + 0.35;
    const out = this._roll || (this._roll = { target: null, point: new THREE.Vector3(), boss: false });
    for (const c of this.crabs.values()) {
      if (c.dead || Math.abs(c.y - pos.y) > 1 || Math.hypot(c.x - cx, c.z - cz) > R + 0.4) continue;
      out.target = c; out.boss = false; out.point.set(c.x, c.y + 0.35, c.z); return out;
    }
    if (!this.visible || this.dead) return null;
    let best = null, bd = Infinity;
    for (const h of this.model.hitShapes) {
      if (!h.active || h.pos.y - h.r > cy + 0.7) continue;
      const d = Math.hypot(h.pos.x - cx, h.pos.z - cz) - h.r;
      if (d < R && d < bd) { bd = d; best = h; }
    }
    if (!best) return null;
    out.target = best; out.boss = true; out.point.set(cx, Math.max(cy, best.pos.y - best.r * 0.5), cz);
    return out;
  }

  // exact ray vs the hit spheres (the local player's crosshair) → distance or -1
  rayDist(o, d, max) {
    if (!this.visible || this.dead) return -1;
    let best = -1;
    for (const h of this.model.hitShapes) {
      if (!h.active) continue;
      const ox = o.x - h.pos.x, oy = o.y - h.pos.y, oz = o.z - h.pos.z;
      const bq = ox * d.x + oy * d.y + oz * d.z, cq = ox * ox + oy * oy + oz * oz - h.r * h.r, disc = bq * bq - cq;
      if (disc < 0) continue;
      const t = -bq - Math.sqrt(disc);
      if (t > 0 && t < max && (best < 0 || t < best)) best = t;
    }
    return best;
  }

  // A shot / blob / beam connected (target from segHit). Routing: ghosts never hurt; offline + host apply, guests send
  // the hit to the host (shooter-authoritative) and show the marker now.
  hit(attacker, dmg, target, wid, point) {
    if (!attacker || attacker.remote || dmg <= 0 || this.dead) return;
    if (target && target.hp !== undefined && target.id !== undefined) { this._hitCrab(attacker, target, dmg); return; }
    const weak = !!(target && target.weak);
    const d = dmg * (weak ? BOSS.weak : 1) * (this.stunned ? BOSS.stunned : 1) * (BOSS.weapon[wid] ?? 1);
    if (point) G.fx?.burst(point, _v2.copy(point).sub(this.pos).setY(0.4).normalize(), attacker.color, { count: weak ? 10 : 5, speed: weak ? 5 : 3, size: 0.08 });
    if (this.invuln || !this.visible) { if (attacker.isLocal) emit('boss:hit', { damage: 0, weak, attacker, local: true, blocked: true, pos: point || null }); return; }
    if (G.netm && !G.netm.isHost) {
      G.netm.sendBossHit(attacker, d, weak, wid, -1);
      this.model.flash(clamp(d / 90, 0.25, 1), weak);
      emit('boss:hit', { damage: d, weak, attacker, local: true, predicted: true, pos: point || null });
      return;
    }
    this.applyDamage(attacker, d, weak, point);
  }
  // splash damage (blaster burst, slosh splash, bombs, Tidal Slam): falloff from the nearest body sphere, cover blocks
  splash(attacker, c, R, dmax, dmin, wid, o) {
    if (!attacker || attacker.remote || this.dead) return;
    for (const cr of this.crabs.values()) {
      if (cr.dead) continue;
      const d = Math.hypot(cr.x - c.x, cr.y + 0.3 - c.y, cr.z - c.z);
      if (d < R + 0.4) this._hitCrab(attacker, cr, dmax);
    }
    if (!this.visible || o?.body === false) return;   // [b5-subs] (o.body false: the crablets only — a Chain Bobber's chain hits the body once)
    let best = null, bd = Infinity;
    for (const h of this.model.hitShapes) {
      if (!h.active || h.weak) continue;
      const d = Math.max(0, h.pos.distanceTo(c) - h.r);
      if (d < bd) { bd = d; best = h; }
    }
    if (!best || bd > R) return;
    if (!G.physics.los(_v.copy(c).setY(c.y + 0.3), _v2.copy(best.pos).lerp(c, Math.min(0.9, best.r / Math.max(best.r, best.pos.distanceTo(c)))))) return;
    this.hit(attacker, dmax + (dmin - dmax) * clamp(bd / R, 0, 1), best, wid, null);
  }
  // Ink Tempest rain: small per-frame amounts, batched so a guest sends a few messages a second, not sixty
  rain(owner, cx, cz, R, dmg) {
    if (!owner || owner.remote || this.dead || !this.visible) return;
    if (Math.hypot(this.pos.x - cx, this.pos.z - cz) > R + 2.4) return;
    this._rain.set(owner, (this._rain.get(owner) || 0) + dmg);
  }
  _flushRain(dt) {
    this._rainT = (this._rainT || 0) - dt;
    if (this._rainT > 0 || !this._rain.size) return;
    this._rainT = 0.3;
    for (const [owner, d] of this._rain) this.hit(owner, d, null, 'storm', null);
    this._rain.clear();
  }

  // host / offline: the damage lands
  applyDamage(attacker, d, weak, point) {
    if (this.dead || this.invuln || !this.visible || this.match.state !== 'playing') return 0;
    d = Math.min(d, this.hp);
    this.hp -= d;
    if (attacker?.stats) { attacker.stats.bossDmg = (attacker.stats.bossDmg || 0) + d; if (weak) attacker.stats.weakHits = (attacker.stats.weakHits || 0) + 1; }
    this.brain?.noteDamage(attacker, d);
    this.flashN++; if (weak) this.weakN++;
    this.model.flash(clamp(d / 90, 0.25, 1), weak);
    if (d >= 60) this.hurt = clamp(d / 160, 0.3, 1);
    emit('boss:hit', { damage: d, weak, attacker, local: !!attacker?.isLocal, pos: point || null });
    if (this.hp <= 0.001) { this.hp = 0; this._defeat(attacker); }
    else this.brain?.checkPhase();
    return d;
  }
  // host: a guest's hit arrived ({k:'bhit'})
  remoteHit(d) {
    if (!this.sim) return;
    const atk = G.netm?.byNid.get(d.a);
    if (!atk) return;
    this.log.recv++; this.log.recvDmg += +d.d || 0;
    if (d.c >= 0) { const c = this.crabs.get(d.c); if (c) this._hitCrab(atk, c, d.d, true); return; }
    this.applyDamage(atk, Math.min(+d.d || 0, 2000), !!d.weak, null);
  }

  _defeat(attacker) {
    if (this.dead) return;
    this.dead = true; this.stunned = false; this.anim = 0;
    this.killer = attacker ? (attacker.nid ?? attacker.slot) : -1;
    this.hz.fizzle(this.bt);
    this.brain?.onDefeat();
    this.match.bossMode?.onDefeat(attacker);
  }

  // ---------------------------------------------------------------------------------------------- crablets
  _hitCrab(attacker, c, dmg, fromNet = false) {
    if (c.dead) return;
    if (G.netm && !G.netm.isHost && !fromNet) {
      G.netm.sendBossHit(attacker, dmg, false, 'crab', c.id);
      emit('boss:hit', { damage: dmg, weak: false, attacker, local: !!attacker.isLocal, crab: true, predicted: true, pos: new THREE.Vector3(c.x, c.y + 0.4, c.z) });
      return;
    }
    c.hp -= dmg;
    if (!fromNet) emit('boss:hit', { damage: dmg, weak: false, attacker, local: !!attacker.isLocal, crab: true, pos: new THREE.Vector3(c.x, c.y + 0.4, c.z) });
    if (c.hp <= 0) { if (attacker.stats) attacker.stats.splats++; this.crabPop(c, true); }
  }
  // host: a crablet bursts (killed: harmless, into the squad's ink · otherwise: a boss-ink burst that hurts)
  crabPop(c, killed) {
    if (c.dead) return;
    c.dead = true;
    G.netm?.recBoss(['bc', c.id, r2(c.x), r2(c.y), r2(c.z), killed ? 1 : 0]);
    this._crabBurst(c.id, c.x, c.y, c.z, killed);
  }
  // everyone: the burst itself (guests get it on the host's timeline)
  _crabBurst(id, x, y, z, killed) {
    const c = this.crabs.get(id);
    if (c) { c.dead = true; this._crabPopFx(c, killed); }
    _v.set(x, y + 0.3, z);
    G.fx?.explosion(_v, killed ? G.teamColors[0] : G.teamColors[1], killed ? 1.2 : HZ.crabR);
    emit('boss:crablet', { phase: 'pop', pos: _v.clone(), killed: !!killed });
    if (!killed && this.live()) this.hz.crabBurst(x, y, z, id);
    if (this.sim && (!G.netm || G.netm.isHost)) {
      // painted once, by the host
      const g = G.level.groundHeight(x, z, y + 0.8);
      if (g > -5 && !this.nav.inPad(x, z, 0.3)) G.paint?.splat(_v.set(x, g + 0.1, z), killed ? 1.3 : 1.7, killed ? 0 : 1, { seed: Math.random() });
    }
  }
  _crabPopFx(c, killed) {
    if (c.model && !c.popped) { c.popped = true; c.model.pop?.(); c.popT = 0; }
  }
  // crablet model per live crablet; guests position them from the snapshots
  _crabVisuals(dt) {
    for (const [id, c] of this.crabs) {
      if (!c.model) {
        emit('boss:crablet', { phase: 'spawn', pos: new THREE.Vector3(c.x, c.y + 0.3, c.z) });
        try { c.model = BossModel.makeCrablet({ ink: G.teamColors[1], weak: G.teamColors[0], quality: G.settings?.quality }); G.scene.add(c.model.root); } catch (e) { console.warn('[boss] crablet', e); c.model = { root: new THREE.Group(), update() {}, pop() {}, dispose() {} }; }
      }
      const r = c.model.root;
      r.position.set(c.x, c.y, c.z); r.rotation.y = c.yaw;
      c.model.update(dt, { speed: c.speed || 0, turn: 0, dead: c.dead });
      if (c.dead) { c.popT = (c.popT || 0) + dt; if (c.popT > 1.2) { c.model.dispose?.(); r.removeFromParent(); this.crabs.delete(id); } }
    }
  }

  // ---------------------------------------------------------------------------------------------- netcode (see netmatch.js)
  // host → every tick: [bt, x, y, z, yaw, vx, vz, hp, phase, flags, move t0, anim, turn, flashN, weakN, killer, crabs, maxHp]
  pack(full) {
    let f = 0;
    if (this.stunned) f |= 1; if (this.dead) f |= 2; if (this.invuln) f |= 4; if (this.visible) f |= 8;
    const crabs = [];
    for (const c of this.crabs.values()) if (!c.dead) crabs.push([c.id, r2(c.x), r2(c.y), r2(c.z), r2(c.yaw), Math.round(c.hp)]);
    const s = [r3(this.bt), r2(this.pos.x), r2(this.pos.y), r2(this.pos.z), r3(this.yaw), r2(this.vel.x), r2(this.vel.z), Math.round(this.hp * 10) / 10, this.phase, f,
      this.move ? this.move.t0 : -1, this.anim, r2(this.turn), this.flashN, this.weakN, this.killer, crabs, Math.round(this.maxHp)];
    if (full && this.move) s.push(this.move);
    return s;
  }
  static unpack(s, ts) {
    return { t: ts, bt: s[0], x: s[1], y: s[2], z: s[3], yaw: s[4], vx: s[5], vz: s[6], hp: s[7], phase: s[8], f: s[9], mv: s[10], anim: s[11], turn: s[12], fl: s[13], wk: s[14], killer: s[15], crabs: s[16], maxHp: s[17], move: s[18] || null };
  }
  // a move record from the host's timeline (or a snapshot's copy): idempotent by t0
  onMove(m) { if (m && typeof m.t0 === 'number') this.hz.add(m); }

  // guest: apply this frame's sample (netmatch._sampleBoss fills this.net.cur)
  _follow(dt) {
    const n = this.net, S = n.cur;
    if (!S) return;
    const px = this.pos.x, pz = this.pos.z;
    this.pos.set(S.x + n.err.x, S.y + n.err.y, S.z + n.err.z);
    this.yaw = S.yaw; this.turn = S.turn;
    if (dt > 0) this.vel.set((this.pos.x - px) / dt, 0, (this.pos.z - pz) / dt);
    if (this.vel.lengthSq() > 400) this.vel.set(S.vx, 0, S.vz);
    this.bt = Math.max(this.bt, S.bt);            // the boss clock never runs backwards on screen
    this.hp = S.hp; this.phase = S.phase; if (S.maxHp) this.maxHp = S.maxHp;
    this.stunned = !!(S.f & 1); this.invuln = !!(S.f & 4); this.visible = !!(S.f & 8);
    if (S.f & 2) { if (!this.dead) { this.killer = S.killer; this.dead = true; this.hz.fizzle(this.bt); } }
    if (S.anim !== this.anim) { this.anim = S.anim; this.animT0 = this.bt; }
    if (S.move) this.onMove(S.move);
    this.move = S.mv >= 0 ? this.hz.moves.find((m) => m.t0 === S.mv) || null : null;
    // flashes for everyone's hits (the host counts them)
    if (n.fl !== undefined && S.fl > n.fl) this.model.flash(0.6, false);
    if (n.wk !== undefined && S.wk > n.wk) this.model.flash(0.8, true);
    n.fl = S.fl; n.wk = S.wk;
    this.flashN = S.fl; this.weakN = S.wk;
    // crablets: the sampled set (interpolated per id); ones gone from the snapshots without a burst event are dropped
    const seen = n.crabSeen || (n.crabSeen = new Set());
    seen.clear();
    for (const k of S.crabs || []) {
      seen.add(k[0]);
      let c = this.crabs.get(k[0]);
      if (!c) { c = { id: k[0], x: k[1], y: k[2], z: k[3], yaw: k[4], hp: k[5], dead: false }; this.crabs.set(k[0], c); }
      if (c.dead) continue;
      const sp = Math.hypot(k[1] - c.x, k[3] - c.z) / Math.max(dt, 1e-3);
      c.speed = c.speed === undefined ? 0 : c.speed + (Math.min(sp, 8) - c.speed) * Math.min(1, dt * 8);
      c.x = k[1]; c.y = k[2]; c.z = k[3]; c.yaw = k[4]; c.hp = k[5];
    }
    for (const c of this.crabs.values()) if (!c.dead && !seen.has(c.id)) { c.missT = (c.missT || 0) + dt; if (c.missT > 0.6) { c.dead = true; this._crabPopFx(c, true); } } else c.missT = 0;
  }

  // host migration: this client now runs the boss, from exactly what it was showing
  adopt() {
    if (this.sim) return;
    this.sim = true;
    this.net.err.set(0, 0, 0); this.net.errV.set(0, 0, 0);
    this.brain = new BossBrain(this, { adopt: true });
  }
  // a new host took over: its path starts where it adopted us — keep drawing from here, settle the offset
  handoff() { this.net.buf.length = 0; this.net.handoff = true; }

  warm() { return [this.model.root, this.hz.fx.warm()]; }

  dispose() {
    this.unsubs.forEach((u) => u());
    for (const c of this.crabs.values()) { c.model?.dispose?.(); c.model?.root?.removeFromParent(); }
    this.crabs.clear();
    this.hz.dispose();
    this.model.dispose();
    if (G.boss === this) G.boss = null;
  }
}

const r2 = (x) => Math.round(x * 100) / 100;
const r3 = (x) => Math.round(x * 1000) / 1000;
