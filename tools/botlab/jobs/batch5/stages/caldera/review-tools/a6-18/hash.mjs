// a seeded Boss match on MAP (180 s, 60 Hz): every actor's and the boss's state in every frame, hashed. ROOT= MAP= SEED= [WEAPON=] [SUB=]
// counts how often a roll / a dash was in the push's hands, how often its line was asked about (Boss._keepLine) and changed
import { createHash } from 'node:crypto';
const { match } = await import('../node/match.mjs'); const env = process.env, { m, frame, G } = await match(env.MAP), B = G.boss, H = createHash('sha256');
for (let i = 0; i < 1200 && m.state !== 'playing'; i++) frame(1 / 60);
for (const a of m.actors) if (a.team === 0 || a.bot) { if (env.WEAPON) a.setWeapon(env.WEAPON); if (env.SUB) a.setSub(env.SUB); }
let asked = 0, changed = 0, touched = 0, f = 0, first = null; const wr = (a) => a.weaponRunner, kl = B._keepLine, po = B._pushOne;
if (kl) B._keepLine = function (a, S, D, ...x) { asked++; const px = D.x, pz = D.z; kl.call(this, a, S, D, ...x); if (D.x !== px || D.z !== pz) { changed++; first ??= f; } };
B._pushOne = function (a, ...x) { if (wr(a).dashT > 0 || wr(a).dodgeT > 0 || wr(a).dodge) touched++; po.call(this, a, ...x); };
const marks = [];
for (; f < 180 * 60 && m.state !== 'finish' && !B.dead; f++) { frame(1 / 60); const L = [B.pos.x, B.pos.z, B.yaw, B.hp]; for (const a of m.actors) L.push(a.pos.x, a.pos.y, a.pos.z, a.vel.x, a.vel.y, a.vel.z, a.hp, a.ink, wr(a).dashT, wr(a).dodgeT, wr(a).dodgeDir?.x, wr(a).dodgeDir?.z, wr(a).dashDir?.x, wr(a).dashDir?.z); H.update(L.join()); if (env.MARK && f === +env.MARK) marks.push(H.copy().digest('hex').slice(0, 12)); }
console.log('HASH', env.MAP, env.SEED, env.WEAPON || '-', env.SUB || '-', H.digest('hex').slice(0, 20), 'frames', f, 'pushOk modules', m.stage?.h?.pushOk?.length ?? 0, 'frames a roll / dash was pushed', touched, 'line asked', asked, 'line changed', changed, 'first at frame', first, marks.join());
process.exit(0);
