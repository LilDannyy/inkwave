// the real player in plain node: Match without autopilot, its own PlayerController on a scripted input; every actor's state every frame, hashed. ROOT= SEED= MODE=
import { match } from './match.mjs';
import { createHash } from 'node:crypto';
const env = process.env, { m, frame, G, THREE } = await match('caldera', { mode: env.MODE || 'turf', autopilot: false }), root = env.ROOT;
const { on } = await import(root + '/src/core/ctx.js'), { PlayerController } = await import(root + '/src/game/player.js');
const P = m.local, C = m.controller, r = (v) => +v.toFixed(4), H = createHash('sha256'), Hp = createHash('sha256');
const keys = new Set(), mouse = { left: false, right: false, dx: 0, dy: 0 };
C.input = { pad: null, lastDevice: 'mouse', mouse, down: (k) => keys.has(k), wasPressed: () => false, padButton: () => false, padValue: () => 0, padPressed: new Set(), padStick: (a, b, o) => { o.x = o.y = o.mag = 0; } };
const rig = (C.rig = { yaw: 0, pitch: 0 });
G.settings.sensitivity = 1; G.settings.aimAssist = 0; G.settings.aimAssistMouse = false;
const look = () => { const d = new THREE.Vector3(Math.sin(rig.yaw) * Math.cos(rig.pitch), Math.sin(rig.pitch), Math.cos(rig.yaw) * Math.cos(rig.pitch)); G.camera.position.copy(P.pos).addScaledVector(d, -4); G.camera.position.y += 1.8; G.camera.lookAt(G.camera.position.clone().add(d)); G.camera.updateMatrixWorld(true); };
G.rig = { mapK: 0, gameCam: G.camera };
const rows = []; let f = 0, cur = null, showN = 0;
on('mitts:leap', (e) => { if (e.actor === P && cur) { cur.leapFrame = f - cur.f0; cur.charge = r(e.charge); cur.from = e.from.toArray().map(r); cur.v = P.vel.toArray().map(r); cur.kind = e.kind; } });
on('mitts:land', (e) => { if (e.actor === P && cur && cur.leapFrame !== undefined && !cur.land) { cur.landFrame = f - cur.f0; cur.land = P.pos.toArray().map(r); } });
on('mitts:cling', (e) => { if (e.actor === P && cur) (cur.cling ||= []).push([f - cur.f0, !!e.on]); });
const step = () => { look(); m.updateController(1 / 60); frame(1 / 60); mouse.dx = mouse.dy = 0; f++;
  for (const a of m.actors) { const k = a.weaponRunner.kit, L = [r(a.pos.x), r(a.pos.y), r(a.pos.z), r(a.vel.x), r(a.vel.y), r(a.vel.z), a.form, +a.grounded, r(a.ink), r(a.hp), +a.alive, k?.mitts ? [+k.charging, r(k.charge), +k.leaping, +k.cling] : 0].join(); H.update(L); if (a === P) Hp.update(L); } };
for (let i = 0; i < 1500 && m.state !== 'playing'; i++) step();
P.setWeapon('mitts');
const info = { isLocal: P.isLocal, isBot: P.isBot, hasBrain: !!P.bot, controller: C instanceof PlayerController, others: m.actors.filter((a) => a !== P).every((a) => a.isBot && a.bot) };
// presses: {yaw, pitch, run (W held), hold (jump frames), tail (fire kept)}; from the deck, from a run, onto a wall and off it again
let s = (+env.SEED || 1) * 7919 >>> 0; const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const nodes = G.nav.nodes.filter((n) => n.valid !== false && G.nav.valid?.[n.id] !== 0 && !m.stage.wet(n.x, n.z, n.y, 6) && Math.abs(G.level.groundHeight(n.x, n.z, n.y + 0.3) - n.y) < 0.1);
for (let q = 0; q < 60; q++) {
  keys.clear(); mouse.left = false; const n = nodes[(rnd() * nodes.length) | 0];
  if (!P.alive) P.respawn(); P.weaponRunner.reset(); P.superJumpState = null; P.pos.set(n.x, n.y + 0.02, n.z); P.vel.set(0, 0, 0); P.ink = 100; P.hp = 100; P.invuln = 9;
  rig.yaw = rnd() * 6.283; rig.pitch = -0.2 + rnd() * 0.7; const run = rnd() < 0.5, hold = 3 + ((rnd() * 75) | 0);
  cur = { q, f0: f, run, hold }; if (run) keys.add('KeyW');
  for (let i = 0; i < 8; i++) step(); mouse.left = true; for (let i = 0; i < 4; i++) step();
  cur.f0 = f; keys.add('Space'); for (let i = 0; i < hold; i++) { step(); if (P.weaponRunner.kit?.charging && cur.chargeFrame === undefined) cur.chargeFrame = f - cur.f0; }
  keys.delete('Space'); for (let i = 0; i < 70; i++) step();
  if (P.weaponRunner.kit?.cling) { if (rnd() < 0.5) { rig.yaw += Math.PI; cur.off = 'leap'; } else { mouse.left = false; cur.off = 'jump'; } step(); keys.add('Space'); for (let i = 0; i < 20; i++) step(); keys.delete('Space'); for (let i = 0; i < 70; i++) step(); cur.after = P.pos.toArray().map(r); }
  rows.push(cur); cur = null;
}
console.log(JSON.stringify({ info, frames: f, tries: rows.length, charged: rows.filter((x) => x.chargeFrame !== undefined).length, leaps: rows.filter((x) => x.leapFrame !== undefined).length, lands: rows.filter((x) => x.land).length, clings: rows.filter((x) => x.cling?.length).length, wallLeaps: rows.filter((x) => x.off === 'leap').length, letGo: rows.filter((x) => x.off === 'jump').length, playerHash: Hp.digest('hex').slice(0, 16), allHash: H.digest('hex').slice(0, 16) }));
for (const x of rows) console.log(JSON.stringify(x)); process.exit(0);
