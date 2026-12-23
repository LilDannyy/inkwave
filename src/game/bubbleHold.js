// [b5-caldera] fix round A6.6: a Bubble Blower bubble is a WALL to every enemy move, and it never throws anybody.
// Two rules together (the lead's ruling, 2026-12-22):
//   (a) from OUTSIDE — holdOut: no enemy body gets into or across a bubble by a move of its own. Where the body stood before
//       the step is known (holdMark: the start of its frame, then after every step), so only its own way in is taken back:
//       the correction is never longer than the body's own step, which is no throw. ONE hold for every move there is: it
//       reads positions, never which move wrote them. Actor.update marks; subs.blockActor holds after every plain, roll,
//       leap and dash step; Actor._finishFrame holds what moved the body any other way (an Ink Jet, a zip, a slam …).
//   (b) found INSIDE (let go over a body, drifted over it, a respawn or a super jump landing in it) — easeOut: out again no
//       faster than a run plus the bubble's drift, never onto a spot the stage refuses (stageMods pushOk).
//   (c) never where the body does not FIT (A6.15, ruling 21), nor under the floor that carries it: the walls and the floor come
//       before the bubble. Where nothing both fits and is allowed the body stays, the bubble over it if it must.
// "Found inside" (bubble.over) is over RIM (0.2 m, one substep) deep when the bubble is let go, or when the body is put down
// somewhere: it may leave by any side, until it is out. Anybody else is outside, however far a bubble drifting at a corner or
// a wedge between two pressed itself over the body: no own move takes it deeper than it is.
// Not held: a super jump in flight (overhead, it lands where its marker says; a landing in a bubble is rule b), a body a
// stage owns (a pipe ride), a teleport (netTp), a remote player's body (its own client holds it).
import { G } from '../core/ctx.js';
import { PLAYER } from '../config.js';
import * as THREE from 'three';
import { GroundHit } from './physics.js';   // [b5-caldera]

const RIM = 0.2, STEP = 0.2, JUMP = 3, EPS = 1e-6, SLACK = 0.03, SLIDE = 0.1, WAIST = 0.8;
const _p = new THREE.Vector3(), _q = new THREE.Vector3(), _raw = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3();
const walls = (w, team) => w.kind === 'bubble' && !w.dead && !w.held && w.team !== team;

// the bubble as a wall for a body: its sphere, widened by the body's radius all round, met by the body between its waist and
// its feet (whichever is nearer the middle's height: a kid coming over it must clear its top with its feet). rise: how far
// that is over (> 0) or under the bubble's middle; dist: how far it is from the middle in that shape (under w.r: inside);
// neither changes by more than the body moves
const rise = (w, y) => { const f = y - w.pos.y; return f > 0 ? f : Math.min(0, f + WAIST); };
function dist(w, p) {
  const h = Math.max(0, Math.hypot(p.x - w.pos.x, p.z - w.pos.z) - PLAYER.radius);
  return Math.hypot(h, rise(w, p.y));
}

// [b5-caldera] A6.15 (ruling 21): does the body fit at (x, y, z), as the walls judge it (actor.js _resolve: a squid is lower and
// slips through grates)? Physics.collideBody puts a body that does not out on whichever side is nearer: from between two
// pipes of the lookout's crown that was the lava's
const _f = new THREE.Vector3();
function fits(a, x, y, z) {
  const sq = a.form === 'squid';
  return !G.physics || G.physics.bodyFits(_f.set(x, y, z), PLAYER.radius, sq ? PLAYER.squidBodyLift : PLAYER.stepUp, sq ? PLAYER.squidHeight : PLAYER.height, sq);
}

// the lift of the floor under the mark is no move of the body's own, and no bubble takes it back: the mark goes up with it.
// Organ L in the rise (it held a kid down until its feet were 0.73 m under the deck, and the crown threw it out), or a step
// a bubble eased it onto (held 0.3 m under a scree's edge, then set on it 0.37 m aside in one frame). A bubble near only
const _gh = new GroundHit(), _as = new THREE.Vector3(), _ct = { groundNormal: new THREE.Vector3(), wallNormal: new THREE.Vector3() };
function lift(a, m) {
  let near = false;
  for (const w of G.specials.world) if (walls(w, a.team)) { const R = w.r + PLAYER.radius + 0.5, x = a.pos.x - w.pos.x, z = a.pos.z - w.pos.z; if (x * x + z * z < R * R) { near = true; break; } }
  if (!near) return;
  const sq = a.form === 'squid', up = a.pos.y > m.p.y + 1e-4, g = G.physics.groundProbe(m.p.x, m.p.y, m.p.z, sq ? PLAYER.squidStepUp : PLAYER.stepUp, 0.02, PLAYER.footRadius, _gh, sq);
  // [b5-caldera] A6.22 (ruling 46 a): a kerb or lip under the rim of its foot that it did not step onto is no floor of its own: the
  // floor below is asked all the same (a kid stood 0.44 m over a sinking stone). Its own floor risen under its middle still is one
  const lip = g.hit && g.y > m.p.y + EPS;
  if (lip && (up || g.center)) { if (up) m.p.y = g.y; return; }
  // [b5-caldera] A6.19 (ruling 37): and DOWN with it, where it stood on one (Organ L in the fall: it held a kid in the air over the
  // sinking deck, up to a step's height, then the kid dropped in one frame). The floor under the MARK, asked as the feet ask
  // (actor.js _resolve), never where the body's own move had led: that may be off a ledge, past the bubble,
  // or (pressing) up on a kerb beside it, no lower than it stood
  if (!m.g) return;
  if (lip && G.physics.groundProbe(m.p.x, m.p.y, m.p.z, sq ? PLAYER.squidStepUp : PLAYER.stepUp, 0.02, 0, g, sq).hit && g.y > m.p.y + EPS) return;
  if (lip || !g.hit) G.physics.groundProbe(m.p.x, m.p.y, m.p.z, 0.02, PLAYER.stepDown, PLAYER.footRadius, g, sq);
  if (!sq) { _raw.copy(a.pos); a.pos.copy(m.p); a._railFeet(g, m.p.y - PLAYER.stepDown, m.p.y + 0.02); a.pos.copy(_raw); }   // (it asks at the body's own spot)
  if (!g.hit || g.y >= m.p.y - EPS) return;
  if (fits(a, m.p.x, g.y, m.p.z)) m.p.y = g.y; else aside(a, m, g, sq);
}
// [b5-caldera] A6.20 (ruling 40): it does not fit down there (a Pumice stone sinking beside the shore, whose rock its lower body
// meets by a few cm): the wall puts it aside as it does without a bubble, and the mark goes with it. No more than SLIDE a
// frame in all, onto the same floor, where it fits, never onto a spot the stage refuses (off the stone, lava) from one it allows
// [b5-caldera] A6.22 (ruling 46 b): the wall's own way is too far (a kerb's far side) or does not fit (at a kerb's corner it goes up, not
// aside): the nearest spot that will do, of equal ones the one farthest from the nearest bubble's middle
const RSTEP = 0.02, TURN16 = Math.PI / 8;
function aside(a, m, g, sq) {
  const y = g.y, left = SLIDE - m.aside + EPS;
  G.physics.collideBody(_as.set(m.p.x, y, m.p.z), PLAYER.radius, sq ? PLAYER.squidBodyLift : PLAYER.stepUp, sq ? PLAYER.squidHeight : PLAYER.height, _ct, true, sq, 3, m.p.y);
  const x0 = m.p.x, z0 = m.p.z, s = Math.hypot(_as.x - x0, _as.z - z0);
  if (s <= left && settle(a, m, g, sq, _as.x, y, _as.z, s) || m.none) return;
  let th = 0, near = Infinity;
  for (const w of G.specials.world) if (walls(w, a.team)) { const e = dist(w, m.p) - w.r; if (e < near) { near = e; th = Math.atan2(z0 - w.pos.z, x0 - w.pos.x); } }
  const n = Math.floor(left / RSTEP), ux = (k) => Math.cos(th + (k & 1 ? 1 : -1) * ((k + 1) >> 1) * TURN16), uz = (k) => Math.sin(th + (k & 1 ? 1 : -1) * ((k + 1) >> 1) * TURN16);
  let way = 0;   // (the ways where it fits at the far end; none: no spot, and the search is over: 16 looks, not 80)
  if (n) for (let k = 0; k < 16; k++) if (fits(a, x0 + ux(k) * n * RSTEP, y, z0 + uz(k) * n * RSTEP)) way |= 1 << k;
  if (way) for (let i = 1; i <= n; i++) for (let k = 0; k < 16; k++) if (way >> k & 1) {
    const d = i * RSTEP, x = x0 + ux(k) * d, z = z0 + uz(k) * d;
    if ((i === n || fits(a, x, y, z)) && settle(a, m, g, sq, x, y, z, d)) return;
  }
  m.none = true;   // (looked for once a frame)
}
// the mark to (x, z), s aside, if there is the same floor (about height y), it fits on it and the stage does not refuse it
function settle(a, m, g, sq, x, y, z, s) {
  const S = G.match?.stage;
  G.physics.groundProbe(x, y, z, SLIDE, SLIDE, PLAYER.footRadius, g, sq);
  if (!g.hit || g.y >= m.p.y || !fits(a, x, g.y, z)) return false;
  if (S) {
    _raw.copy(a.pos); a.pos.set(m.p.x, y, m.p.z);   // (it asks from the body's own feet)
    const no = S.pushOk(a, m.p.x, m.p.z) && !S.pushOk(a, x, z);
    a.pos.copy(_raw);
    if (no) return false;
  }
  m.aside += s; m.p.set(x, g.y, z);
  return true;
}

// the start of a body's own frame (Actor.update)
export function holdMark(a) {
  const m = a._bub || (a._bub = { p: new THREE.Vector3(), tp: 0, on: false, eased: 0, held: 0, placed: 2, slid: 0, aside: 0, none: false, done: false, ex: 0, ez: 0, et: -9, g: false });   // (ex, ez, et: which way it was eased last, and when; g: it stood on a floor there)
  m.p.copy(a.pos); m.g = a.grounded; m.tp = a.netTp || 0; m.on = !a.superJumpState; m.slid = 0; m.aside = 0; m.none = false;
  if (m.done) { m.eased = 0; m.done = false; }
  if (m.placed > 0) m.placed--;   // (two marks long: a slow frame steps the bodies twice, the bubbles once)
}

// one piece of the way (≤ STEP), p → q, against bubble w: 0 clear, 1 held (q moved to the rim), 2 back to p. Its way up or
// down first, then its way across at that height: each is taken back by no more than itself
function holdPiece(a, w, p, q, m, slack) {
  if (w.over?.has(a)) return 0;   // found inside: rule (b)'s
  const d0 = dist(w, p), rho = Math.min(w.r, d0), lim = Math.min(w.r - slack, d0) - EPS;
  if (dist(w, q) >= lim) return 0;
  if (a.climbing) return 2;
  const v = a.vel, x1 = q.x, z1 = q.z, rim = () => { const dy = rise(w, q.y); return Math.sqrt(Math.max(0, rho * rho - dy * dy)) + PLAYER.radius; };
  let nx = p.x - w.pos.x, nz = p.z - w.pos.z, dh = Math.hypot(nx, nz);
  if (dh > 1e-4) { nx /= dh; nz /= dh; } else { nx = 1; nz = 0; }
  q.x = p.x; q.z = p.z;
  if (dist(w, q) < lim) {
    // risen or fallen into it: aside where its side is steep (a jump at the rim), by no more than SLIDE a step of the body;
    // else held up on it (or under it) and let slide off, no faster than that (a slam's 34 m/s never turned into a throw)
    // (on a ramp: aside, the feet stay on it)
    const out = rim() - dh, left = a.grounded ? Infinity : SLIDE - m.slid;
    if (out > left) {
      const h = Math.max(0, dh - PLAYER.radius), up = q.y < p.y ? 1 : -1;
      q.y = w.pos.y + up * Math.sqrt(Math.max(0, rho * rho - h * h)) - (up < 0 ? WAIST : 0);
      if (up > 0 ? q.y > p.y : q.y < p.y) q.y = p.y;
      if (v.y * up < 0) v.y = 0;
    }
    const s = Math.min(out, left);
    if (s > 0) { q.x += nx * s; q.z += nz * s; if (!a.grounded) { m.slid += s; m.eased += s; } }
    const vn = v.x * nx + v.z * nz;
    if (vn < 0) { v.x -= nx * vn; v.z -= nz * vn; }
  }
  const sx = q.x - p.x, sz = q.z - p.z;
  q.x = x1 + sx; q.z = z1 + sz;
  if (dist(w, q) >= lim) return 1;
  nx = q.x - w.pos.x; nz = q.z - w.pos.z; dh = Math.hypot(nx, nz);
  if (dh > 1e-4) { nx /= dh; nz /= dh; } else { nx = 1; nz = 0; }
  const s = Math.max(0, rim() - dh);
  q.x += nx * s; q.z += nz * s;
  const vn = v.x * nx + v.z * nz;
  if (vn < 0) { v.x -= nx * vn; v.z -= nz * vn; }
  return 1;
}

// rule (a): the body's way since the last mark, in pieces of ≤ STEP, held at every enemy bubble's rim; sliding along it is
// free. last: the end of its frame (no mark stands until the next)
export function holdOut(a, last = false) {
  const m = a._bub, W = G.specials?.world;
  if (!m) return;
  if (!m.on) { if (last) m.placed = 2; return; }             // (a flight, a pipe: where it ends it was put)
  if (last) m.on = false;
  let any = false;
  if (W) for (const w of W) if (walls(w, a.team)) { any = true; break; }
  if (any && a.grounded && !a.climbing && (m.g || a.pos.y > m.p.y + 1e-4) && a.pos.y - m.p.y < 0.5 && (a.netTp || 0) === m.tp) lift(a, m);   // [b5-caldera] A6.15, A6.19 (down too)
  const dx = a.pos.x - m.p.x, dy = a.pos.y - m.p.y, dz = a.pos.z - m.p.z, L = Math.hypot(dx, dy, dz);
  if (!any || L < 1e-9 || L > JUMP || (a.netTp || 0) !== m.tp) { if (L > JUMP || (a.netTp || 0) !== m.tp) m.placed = 2; m.p.copy(a.pos); m.g = a.grounded; m.tp = a.netTp || 0; return; }
  const n = Math.max(1, Math.ceil(L / STEP - EPS)), len = L / n, S = G.match?.stage;
  let held = false, ok = false;   // (ok: the body fits at _p, asked already)
  _p.copy(m.p);
  for (let i = 0; i < n; i++) {
    _q.set(_p.x + dx / n, _p.y + dy / n, _p.z + dz / n); _raw.copy(_q);
    let hit = 0; const vy = a.vel.y;
    for (let k = 0; k < 3; k++) {                            // (two bubbles side by side: held off one may be into the other)
      let r = 0;
      for (const w of W) if (walls(w, a.team)) { r = Math.max(r, holdPiece(a, w, _p, _q, m, k ? SLACK : 0)); if (r === 2) break; }
      if (r) hit = r;
      if (!r) break;
      if (r === 2 || k === 2) { hit = 2; break; }
    }
    // the rim's spot is one the stage refuses (off the floor, lava) where the body's own was not: back to where it stood
    if (hit === 1 && (a.grounded && _q.distanceTo(_raw) > len * 1.02 || S && S.pushOk(a, _raw.x, _raw.z) && !S.pushOk(a, _q.x, _q.z))) hit = 2;   // (nor ever farther than the step itself: two bubbles)
    ok = false;
    if (hit === 1 && !(ok = fits(a, _q.x, _q.y, _q.z))) {   // [b5-caldera] A6.15 (the rim's spot is in a wall)
      hit = 2;
      // (falling between a bubble and a wall: straight down, into the bubble if it must; it hung there in the air until the bubble had gone)
      if (!a.grounded && !a.climbing && _raw.y < _p.y && fits(a, _p.x, _raw.y, _p.z)) { _q.set(_p.x, _raw.y, _p.z); a.vel.y = vy; hit = 3; ok = true; }
    }
    if (hit === 2) {
      _q.set(_p.x, a.grounded || a.climbing ? _p.y : _raw.y, _p.z);   // (in the air it still falls, if that is clear)
      if (_q.y !== _p.y) for (const w of W) if (walls(w, a.team)) { if (!w.over?.has(a) && dist(w, _q) < Math.min(w.r - SLACK, dist(w, _p)) - EPS) { _q.y = _p.y; a.vel.y = 0; break; } }
    }
    if (hit) held = true;
    _p.copy(_q);
  }
  if (held) {
    // (a slide round the rim over more than one piece: never through a wall)
    if (n > 1 && G.physics && !G.physics.los(_a.set(m.p.x, m.p.y + WAIST, m.p.z), _b.set(_p.x, _p.y + WAIST, _p.z))) { _p.copy(m.p); ok = false; }
    // [b5-caldera] A6.15: held where it does not fit: back to its mark; that does not fit either (somebody else's push had pressed
    // it into a wall): the walls' own way out stands
    // (nor when it falls, and the wall itself put it aside: off the edge of a pipe's top)
    if (!ok && !a.climbing && !fits(a, _p.x, _p.y, _p.z)) _p.copy(fits(a, m.p.x, m.p.y, m.p.z) && (a.grounded || n > 1 || a.pos.y >= m.p.y) ? m.p : a.pos);
    a.pos.copy(_p);
    m.held++;
  }
  m.p.copy(a.pos); m.g = a.grounded;
}

// a bubble let go (Bubble.release, a ghost's too): whoever it is over now is found inside
export function letGo(w) {
  w.over = new Set();
  for (const e of G.actors) if (e.team !== w.team && e.alive && w.r - dist(w, e.pos) > RIM) w.over.add(e);
}

// rule (b): bubble w's own push (Bubble.update, once a frame, after everyone moved)
const TURN = [0, Math.PI / 4, Math.PI / 2], REST = 0.5;
export function easeOut(w, e, dt) {
  const d = w.r - dist(w, e.pos), dash = e.weaponRunner?.dashT > 0, deep = d > (dash ? 0 : RIM);   // (a dash: until it is right out)
  if (!deep) w.over.delete(e); else if (d > RIM && e._bub?.placed > 0) w.over.add(e);
  if (e._bub) e._bub.done = true;
  const dy = rise(w, e.pos.y), S = G.match?.stage;
  if (Math.abs(dy) >= w.r || e.superJumpState?.phase === 'flight' || (S && S.noShove(e))) return;
  const R = Math.sqrt(w.r * w.r - dy * dy) + PLAYER.radius;
  let nx = e.pos.x - w.pos.x, nz = e.pos.z - w.pos.z;
  let dh = Math.hypot(nx, nz);
  if (dh >= R) return;
  if (dh > 1e-3) { nx /= dh; nz /= dh; } else { nx = 1; nz = 0; dh = 0; }
  // a dash that started inside goes its own way out, by any side, and no farther than its own dash (the ruling)
  if (dash && w.over.has(e)) return;
  const m = e.remote ? null : e._bub;
  const cap = (PLAYER.runSpeed + Math.hypot(w.vel.x, w.vel.z)) * dt - (m ? m.eased : 0);   // (all its bubbles together, and what it slid off one)
  if (cap <= 0) return;
  // straight out, else 45° to either side, else along either tangent: the first the stage takes; of a pair, the way the
  // body already moves (standing still: always the same one, so it never dithers between the two)
  for (const t of TURN) {
    let best = -Infinity, bx = 0, bz = 0, bs = 0, bu = 0, bw = 0;
    for (const k of t ? [1, -1] : [1]) {
      const c = Math.cos(t), sn = Math.sin(t) * k, ux = nx * c - nz * sn, uz = nz * c + nx * sn;
      // [b5-caldera] A6.15: not back the way it was just eased (in a pocket of the crown one side, then the other, fits: the body
      // shook 0.12 m to and fro every frame): there it rests
      if (t && m && G.time - m.et < REST && ux * m.ex + uz * m.ez < -0.2) continue;
      const s = Math.min(cap, Math.sqrt(R * R - dh * dh * (1 - c * c)) - dh * c), x = e.pos.x + ux * s, z = e.pos.z + uz * s;
      if (!fits(e, x, e.pos.y, z)) continue;   // [b5-caldera] A6.15 (never into a wall: all refused, it stays)
      if (S && !S.pushOk(e, x, z)) continue;
      const score = ux * e.vel.x + uz * e.vel.z;
      if (score > best) { best = score; bx = x; bz = z; bs = s; bu = ux; bw = uz; }
    }
    if (best === -Infinity) continue;
    e.pos.x = bx; e.pos.z = bz;
    if (m) { m.eased += bs; m.ex = bu; m.ez = bw; m.et = G.time; }
    const vn = e.vel.x * nx + e.vel.z * nz;
    if (vn < 0) { e.vel.x -= nx * vn; e.vel.z -= nz * vn; }
    return;
  }
}
