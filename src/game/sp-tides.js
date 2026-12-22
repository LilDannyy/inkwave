// Eel Beam, Mussel Launcher and The Super Suck. Held tools use special moments,
// launched payloads have their own timeline so a swap or splat cannot cancel them.
import * as THREE from 'three';
import { G, clamp, emit } from '../core/ctx.js';
import { SPECIALS, PLAYER } from '../config.js';
import { rayCapsule } from './deployables.js';
import { Physics, Hit } from './physics.js';
import { registerSpecial, tickDamage, blast } from './specials.js';
import { KIT_GHOSTS, netId, netRec } from './kits/registry.js';
import { SPECIAL_START } from '../audio/cues.js';
import { silhouettes, stream, payload } from '../fx/tides.js';
import { vortex, cleanFloor } from './vortex.js';

const V = () => new THREE.Vector3();
const UP = V().set(0, 1, 0), DOWN = V().set(0, -1, 0);
const hit = new Hit(), res = {}, delta = V(), step = V(), axis = V();
const xyz = v => v.toArray().map(x => +x.toFixed(3));
const rec = (a, ...d) => netRec(a, 'sp', [4, ...d]);
const chest = (a, out) => out.copy(a.pos).addScaledVector(UP, a.form === 'squid' ? 0.32 : 0.95);
const muzzle = (a, s) => G.projectiles._muzzle(a, s.origin);
function equip(a, s) {
  s.aimFace = true;
  s.noSquid = s.kind !== 'eel';
  s.origin = V(); s.dir = a.aimDir.clone(); s.length = 0;
  this._swapWeapon(a, 'sp_' + s.kind);
}
function stow(a, s) {
  if (s.scans) silhouettes(s, []);
  s.look?.dispose();
  this._restoreWeapon(a);
}
function continuousHit(a, s, dt) {
  // Boss and objective damage are judged on the attacker's screen, once per target.
  if (s.ghost || !s.live) return;
  for (const target of G.objTargets?.targets || []) {
    if (!target.hittable()) continue;
    const damage = s.deviceDamage(target.center(), target.radius());
    if (damage) {
      G.objTargets.hit(a, damage * dt, s.id, null, { special: true, target });
      s.beamHit?.(damage === s.def.dps);
    }
  }
  if (G.boss?.visible && !G.boss.dead) {
    for (const h of G.boss.model.hitShapes) {
      if (!h.active) continue;
      const damage = s.deviceDamage(h.pos, h.r);
      if (damage) {
        if (!G.boss.invuln) s.beamHit?.(damage === s.def.dps);
        G.boss.hit(a, damage * dt, h, s.id, null);
        break;
      }
    }
  }
}

// A wall takes its own 0.7 s, even when sweeping a running beam onto new cover.
// Raycast ignores the block containing the new origin, so a small step through the
// entry face finds the next layer without assuming a particular wall thickness.
function bore(s, dt) {
  const d = s.def;
  let distance = 0, i = 0;
  while (distance < d.range) {
    step.copy(s.origin).addScaledVector(s.dir, distance);
    G.physics.raycast(step, s.dir, d.range - distance, hit, true);
    if (!hit.hit) break;
    distance += hit.dist;
    if (s.layers[i]?.id !== hit.block) {
      s.layers.length = i;
      s.layers.push({ id: hit.block, left: d.delay });
    }
    const layer = s.layers[i++];
    if (layer.left > dt + 1e-8) { layer.left -= dt; return distance; }
    dt = Math.max(0, dt - layer.left);
    layer.left = 0;
    distance += 0.002;
  }
  s.layers.length = i;
  return d.range;
}
function beamRate(s, p, r) {
  delta.copy(p).sub(s.origin);
  const t = delta.dot(s.dir);
  if (t < 0 || t > s.length) return 0;
  const off = delta.addScaledVector(s.dir, -t).length() - r;
  return off <= s.def.radius ? s.def.dps : off <= s.radius ? s.def.dps / 2 : 0;
}
function beamStep(a, s, dt) {
  const d = s.def;
  s.live = s.held + 1e-8 >= d.delay;
  s.radius = s.held + 1e-8 >= d.delay + d.widen ? d.wave : d.radius;
  s.speed = s.held ? 2.4 : null;
  if (s.held) s.firing = 0.12;
  if (s.live) {
    if (!s.ghost) s.length = bore(s, Math.min(dt, Math.max(0, s.held - d.delay)));
    for (const e of G.actors) {
      if (e.remote || !e.alive || e.team === a.team) continue;
      const r = e.hitR || PLAYER.radius, h = e.hitH || (e.form === 'squid' ? PLAYER.squidHeight : PLAYER.height);
      const base = step.copy(e.pos).addScaledVector(UP, Math.min(r, h / 2));
      const { d: off } = rayCapsule(s.origin, s.dir, s.length, base, Math.max(0, h - r * 2));
      if (off > s.radius + r || delta.copy(e.pos).sub(s.origin).dot(s.dir) > s.length) continue;
      const rate = off <= d.radius + r ? d.dps : d.dps / 2;
      const hp = e.hp;
      tickDamage(a, e, rate * dt, s.id);
      if (e.hp < hp) s.beamHit(rate === d.dps, e);
    }
    continuousHit(a, s, dt);
  }
  s.look.draw(s);
  if (a.isLocal) silhouettes(s, s.live ? [] : G.actors.filter(e =>
    e.alive && e.team !== a.team && !e.submerged && e.pos.distanceTo(a.pos) >= d.scanMin &&
    !G.physics.los(G.camera.position, chest(e, step))));
}
registerSpecial('eel', {
  start(a, s) {
    equip.call(this, a, s);
    s.look = stream(this, a, false);
    s.scans = new Map(); s.layers = []; s.held = 0;
    s.deviceDamage = (p, r) => beamRate(s, p, r);
    // One pulse per contact type every 100 ms, even when piercing a crowd.
    // Victim screens confirm remote hits. Only the firing player hears them.
    const next = [0, 0];
    s.beamHit = (direct, victim) => {
      if (!s.live || G.match?.attract || (!a.isLocal && !s.ghost)) return;
      const core = +direct;
      if (s.t + 1e-8 < next[core]) return;
      next[core] = s.t + 0.1;
      if (a.isLocal) G.audio?.play(core ? 'eel_hit_core' : 'eel_hit_wave');
      else netRec(victim || G.local, 'tides', ['tap', a.nid, core]);
    };
  },
  weapon(a, s, dt, inp) {
    const was = s.held, d = s.def;
    muzzle(a, s);
    // Aim down the camera line through cover, independent of the main gun's wall hit.
    const cam = G.rig?.gameCam || G.camera;
    const aim = a.isLocal && !a.bot ? cam.getWorldDirection(step).multiplyScalar(32).add(cam.position).sub(s.origin).normalize() : a.aimDir;
    if (!inp.fire || !was || a.form === 'squid') s.dir.copy(aim);
    else {
      const angle = s.dir.angleTo(aim);
      if (angle <= dt * d.turn) s.dir.copy(aim);
      else {
        axis.crossVectors(s.dir, aim);
        if (axis.lengthSq() < 1e-10) axis.copy(UP);
        s.dir.applyAxisAngle(axis.normalize(), dt * d.turn);
      }
    }
    s.held = inp.fire && a.form !== 'squid' ? was + dt : 0;
    if (!s.held) { s.layers.length = 0; s.length = 0; }
    const live = s.live;
    beamStep(a, s, dt);
    if (!!was !== !!s.held || live !== s.live || (s.held && s.t >= s.sendAt)) {
      rec(a, 'beam', +s.held.toFixed(4), +s.length.toFixed(3), ...xyz(s.origin), ...xyz(s.dir));
      s.sendAt = s.t + 0.06;
    }
    return true;
  },
  end: stow,
  prompt(a, s) {
    if (!s.held) return 'Hold ZR / LMB to fire · Release to scan and turn';
    if (!s.live) return 'Charging Eel Beam…';
    return s.radius > s.def.radius ? 'Shockwaves active · Release to re-aim' : 'Keep firing to widen the beam';
  }
}, {
  event(a, s, d) {
    if (d[1] !== 'beam') return;
    s.held = d[2]; s.length = d[3]; s.origin.fromArray(d, 4); s.dir.fromArray(d, 7).normalize();
  },
  tick: beamStep
});

// Stable keys identify an objective even on a screen with a different actor order.
function targets(a) {
  const list = [];
  for (const e of G.actors) if (e.team !== a.team && e.alive)
    list.push({ key: 'p' + (e.nid ?? G.actors.indexOf(e)), actor: e, at: () => chest(e, V()) });
  const b = G.boss, tower = G.match?.tower;
  if (b?.visible && !b.dead) list.push({ key: 'boss', at: () => b.pos.clone().addScaledVector(UP, 2) });
  for (const t of G.objTargets?.targets || []) if (t.hittable()) list.push({ key: 'shell', at: () => t.center().clone() });
  for (const z of G.match?.zones?.active?.zones || []) list.push({ key: 'z' + z.id, at: () => V().fromArray(z.center) });
  if (tower) list.push({ key: 'tower', at: () => tower.pos.clone().setY(tower.top) });
  return list;
}
function acquire(a, s) {
  const all = targets(a), d = s.def;
  s.locks = s.locks.filter(l => all.some(t => t.key === l.key));
  const cam = G.rig?.gameCam || G.camera;
  for (const t of all) {
    if (s.locks.length >= d.locks) break;
    if (s.locks.some(l => l.key === t.key)) continue;
    const p = t.at();
    if (a.isLocal && !a.bot) {
      p.project(cam);
      if (p.z < -1 || p.z > 1 || Math.hypot(p.x * cam.aspect, p.y) > d.sight * 2) continue;
    } else if (p.sub(a.pos).angleTo(a.aimDir) > 0.36) continue;
    s.locks.push(t);
    if (a.isLocal) G.audio?.play('ui_click', { pitch: 1 + s.locks.length * 0.12 });
  }
}
function volley(sys, a, locks, from, id, ghost) {
  const n = locks.length === 1 ? 10 : locks.length === 2 ? 5 : 4;
  for (const [j, target] of locks.entries()) {
    for (let i = 0; i < n; i++) {
      const w = new Rocket(sys, a, from, target, i, j, ghost);
      w.gid = id; w.index = j * 10 + i;
      sys.world.push(w);
    }
  }
  G.cues?.one('zooka_fire', { at: from, owner: a, kind: 'start' });
}
registerSpecial('mussel', {
  start(a, s) { equip.call(this, a, s); s.locks = []; s.speed = 3.6; s.block = a.intent.fire && !a.bot; },
  weapon(a, s, dt, inp) {
    acquire(a, s);
    if (!inp.fire) s.block = false;
    if (inp.fire && !s.block && s.locks.length) {
      const id = netId(a), from = muzzle(a, s);
      rec(a, 'volley', id, ...xyz(from), s.locks.map(l => [l.key, ...xyz(l.at())]));
      volley(this, a, s.locks, from, id, false);
      this.end(a, 'launch');
    }
    return true;
  },
  end: stow,
  prompt(a, s) { return s.locks.length ? s.locks.length + '/5 locked · ZR / LMB to launch' : 'Sweep the circle over opponents or objectives'; }
}, {
  event(a, s, d) {
    if (d[1] !== 'volley') return;
    const all = targets(a);
    const locks = d[6].map(row => all.find(t => t.key === row[0]) || { key: row[0], at: () => V().fromArray(row, 1) });
    volley(this, a, locks, V().fromArray(d, 3), d[2], true);
  }
});

function detonate(w, damage, edge, kill) {
  const a = w.owner, c = w.to, r = w.radius;
  G.fx?.explosion(c, a.color, r);
  G.cues?.one('shell_boom', { at: c, owner: a, kind: 'boom', vol: w.kind === 'mussel' ? 0.48 : 1 });
  if (w.ghost) return;
  a.addTurfNoSpecial(G.paint.splat(c, r * 0.87, a.team, { seed: Math.random() }));
  blast(a, a.team, c, r, damage, edge, w.kind, kill);
  emit('bomb:explode', { actor: a, pos: c.clone(), team: a.team, radius: r });
}
class Rocket {
  constructor(sys, a, from, target, i, j, ghost) {
    this.kind = 'mussel'; this.team = a.team; this.owner = a; this.target = target; this.ghost = ghost;
    const d = SPECIALS.mussel;
    this.flight = d.flight; this.commit = d.commit;
    this.t = -i * d.interval - j * 0.035;
    this.from = from.clone(); this.pos = from.clone(); this.vel = V(); this.to = V(); this.radius = d.radius;
    const angle = i * 2.4 + j, spread = i % 4 === 0 ? 0 : 0.8 + i % 3 * 0.52;
    this.offset = V().set(Math.sin(angle) * spread, 0, Math.cos(angle) * spread);
    this.look = payload(sys, this, true);
    this.home();
  }
  home() {
    const t = this.target;
    if (t.actor && !t.actor.alive) { this.lost = true; return; }
    const p = t.at().add(this.offset);
    // Resolve the first roof, pillar, or deck along the plunge, including moving objectives.
    step.copy(p); step.y += 14;
    G.physics.raycast(step, DOWN, 30, hit, true);
    this.to.copy(hit.hit ? hit.point : p).addScaledVector(UP, 0.09);
    if (t.key === 'shell' || t.key === 'boss') this.to.y = Math.max(p.y, this.to.y);
  }
  update(dt) {
    const d = SPECIALS.mussel;
    this.t += dt;
    if (!this.locked && !this.lost) this.home();
    if (!this.locked && this.t >= d.flight - d.commit) {
      this.locked = true;
      if (!this.ghost) netRec(this.owner, 'tides', ['land', this.gid, this.index, ...xyz(this.to)]);
    }
    const u = clamp(this.t / d.flight, 0, 1);
    const prev = this.pos.clone();
    this.pos.lerpVectors(this.from, this.to, u * u * (3 - 2 * u));
    this.pos.y += 16 * 4 * u * (1 - u);
    this.vel.subVectors(this.pos, prev);
    this.look.draw();
    if (u > 0 && !this.ghost && G.vortex?.catchShot(this, prev, d.damage)) {
      netRec(this.owner, 'tides', ['caught', this.gid, this.index]);
      return false;
    }
    if (u < 1) return true;
    detonate(this, d.damage, 28, 0.6);
    return false;
  }
  dispose() { this.look.dispose(); }
}

// Suction affects each screen's own players. Only the tank owner counts foes,
// erases floor cells, and commits the size and trajectory of the return shot.
function suction(a, s, dt) {
  const d = s.def;
  s.speed = s.live ? 3.2 - 1.4 * s.tank / d.capacity : 4.5;
  if (s.live) {
    s.firing = 0.12;
    for (const e of G.actors) {
      if (!s.live || !e.alive || e.team === a.team || !vortex.contains(s, chest(e, step), PLAYER.radius)) continue;
      if (!e.remote) { e.ink = Math.max(0, e.ink - d.drain * dt); e._vacSlow = 0.08; }
      if (!s.ghost) vortex.fill(s, d.intake * dt);
    }
    continuousHit(a, s, dt);
    if (!s.ghost && s.live && s.t >= s.cleanAt) {
      s.cleanAt = s.t + 0.12;
      cleanFloor(a, s);
    }
  }
  s.look.draw(s);
}
function syncVac(a, s) {
  rec(a, 'vac', s.gid, +s.live, Math.round(s.tank), s.phase, ...xyz(s.origin), ...xyz(s.dir), +s.length.toFixed(2));
  s.sendAt = s.t + 0.06;
}
function launch(sys, a, s) {
  const d = s.def;
  const p = muzzle(a, s), dir = G.projectiles._aimFrom(a, p, step);
  const radius = d.minR + (d.maxR - d.minR) * s.tank / d.capacity;
  const w = new ReturnShot(sys, a, p, dir, radius, s.gid, false);
  sys.world.push(w);
  rec(a, 'shot', s.gid, radius, ...xyz(p), ...xyz(dir));
  a.character.trigger('shoot');
  sys.end(a, 'launch');
}
registerSpecial('suck', {
  start(a, s) {
    equip.call(this, a, s);
    s.look = stream(this, a, true);
    s.phase = 'suction'; s.tank = 0; s.cleanAt = 0; s.sendAt = 0; s.live = false;
    s.gid = s.ghost ? 0 : netId(a);
    s.deviceDamage = (p, r) => vortex.contains(s, p, r) ? s.def.objectDps : 0;
    G.vortex = vortex;
    s.ready = () => {
      s.phase = 'ready'; s.live = false; s.readyAt = s.t; s.dur = s.t + s.def.ready;
      s.speed = 4.5;
      syncVac(a, s);
      G.cues?.one('zooka_arm', { at: a.pos, owner: a, kind: 'start' });
    };
  },
  weapon(a, s, dt, inp) {
    const was = s.live;
    s.origin.copy(a.pos).y += 1.05;
    s.dir.copy(a.aimDir);
    s.length = G.physics.raycast(s.origin, s.dir, s.def.range, hit, true).dist;
    s.live = s.phase === 'suction' && inp.fire;
    if (s.phase === 'ready' && s.trigger && !inp.fire && !(a.isLocal && G.match?.controller?.mapHeld)) { launch(this, a, s); return true; }
    if (!(a.isLocal && G.match?.controller?.mapHeld)) s.trigger = inp.fire;
    suction(a, s, dt);
    if (s.phase === 'suction' && (s.live !== was || (s.live && s.t >= s.sendAt))) syncVac(a, s);
    return true;
  },
  tick(a, s) {
    if (s.phase === 'suction' && s.t + 1e-8 >= s.def.suction) s.ready();
    if (s.phase === 'ready' && s.t + 1e-8 >= s.dur) launch(this, a, s);
  },
  prompt(a, s) {
    const k = Math.round(100 * s.tank / s.def.capacity) + '%';
    return s.phase === 'ready' ? 'Release ZR / LMB to fire · Auto in ' + Math.ceil(s.dur - s.t) + 's' :
      'Hold ZR / LMB to absorb · Tank ' + k + ' · ' + Math.ceil(s.def.suction - s.t) + 's';
  },
  end(a, s) {
    s.live = false;
    if (!G.actors.some(e => e !== a && e.specialActive?.kind === 'suck')) G.vortex = null;
    stow.call(this, a, s);
  }
}, {
  event(a, s, d) {
    if (d[1] === 'shot') {
      this.world.push(new ReturnShot(this, a, V().fromArray(d, 4), V().fromArray(d, 7), d[3], d[2], true));
    } else if (d[1] === 'vac') {
      s.gid = d[2]; s.live = !!d[3]; s.tank = d[4]; s.phase = d[5];
      s.origin.fromArray(d, 6); s.dir.fromArray(d, 9).normalize(); s.length = d[12];
    }
  },
  tick: suction
});

class ReturnShot {
  constructor(sys, a, from, dir, radius, gid, ghost) {
    this.kind = 'suck'; this.owner = a; this.team = a.team; this.ghost = ghost; this.gid = gid;
    this.pos = from.clone(); this.to = V(); this.vel = dir.clone().multiplyScalar(SPECIALS.suck.speed);
    this.t = 0; this.radius = radius; this.struck = new Set();
    this.look = payload(sys, this, false);
    G.cues?.one('zooka_fire', { at: from, owner: a, kind: 'start' });
  }
  contact(prev) {
    const a = this.owner, d = SPECIALS.suck;
    for (const e of G.actors) {
      if (e.team === this.team || !e.alive || this.struck.has(e)) continue;
      Physics.segmentCapsuleDist(prev, this.pos, e.pos, PLAYER.radius, e.form === 'squid' ? PLAYER.squidHeight : PLAYER.height, res);
      if (res.dist > PLAYER.radius + 0.43) continue;
      this.struck.add(e);
      G.projectiles.applyHit(a, e, d.direct, this.kind, this);
    }
    for (const group of [G.boss, G.objTargets]) {
      if (!group || this.struck.has(group)) continue;
      const h = group.segHit(prev, this.pos, 0.43);
      if (!h) continue;
      this.struck.add(group);
      if (group === G.boss) group.hit(a, d.direct, h.target, this.kind, h.point);
      else group.hit(a, d.direct, this.kind, h.point, { special: true, target: h.target });
    }
    G.subs?.blockShot(prev, this.pos, this.team, d.direct, a);
    G.specials.shotHit(prev, this.pos, this.team, d.direct, a);
  }
  land(p) {
    this.landed = true; this.t = 0; this.pos.copy(p); this.to.copy(p);
    G.cues?.one('orb_land', { at: p, owner: this.owner, kind: 'warn', radius: this.radius });
    if (!this.ghost) netRec(this.owner, 'tides', ['blast', this.gid, ...xyz(p)]);
  }
  update(dt) {
    const d = SPECIALS.suck;
    this.t += dt;
    if (!this.landed) {
      const prev = this.pos.clone();
      this.vel.y -= 15 * dt;
      this.pos.addScaledVector(this.vel, dt);
      const h = G.physics.segment(prev, this.pos, hit, true);
      const land = h.hit && h.point.clone().addScaledVector(h.normal, 0.22);
      if (land) this.pos.copy(land);
      if (!this.ghost && G.vortex?.catchShot(this, prev, d.direct)) {
        netRec(this.owner, 'tides', ['caught', this.gid]);
        return false;
      }
      if (!this.ghost) {
        this.contact(prev);
        if (land) this.land(land);
      }
      if (this.t > 6 || this.pos.y < PLAYER.waterY - 4) return false;
    } else if (this.t >= d.fuse) {
      detonate(this, d.damage, 55, this.radius * 0.55);
      return false;
    }
    this.look.draw();
    return true;
  }
  dispose() { this.look.dispose(); }
}
KIT_GHOSTS.tides = {
  ghost(a, d) {
    if (d[0] === 'tap') {
      const me = G.local, s = me?.specialActive;
      if (me?.nid === d[1] && s?.kind === 'eel') s.beamHit(d[2] === 1);
      return;
    }
    const w = G.specials.world.find(w => w.ghost && w.owner === a && w.gid === d[1] &&
      ((d[0] === 'land' || (d[0] === 'caught' && d.length === 3)) ? w.kind === 'mussel' && w.index === d[2] : w.kind === 'suck'));
    if (!w) return;
    if (d[0] === 'caught') w.dead = true;
    if (d[0] === 'land') { w.to.fromArray(d, 3); w.locked = true; }
    if (d[0] === 'blast') w.land(step.fromArray(d, 2));
  }
};
Object.assign(SPECIAL_START, { eel: 'wail_up', mussel: 'strike_arm', suck: 'zooka_arm' });
