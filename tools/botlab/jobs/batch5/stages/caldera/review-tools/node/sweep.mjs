// sweep.mjs <map> [hz,hz] [site,site] : every body circle's places x motions x inputs at open floor, by a solid, at an edge; what went wrong
import { scenes, show } from './scene.mjs';
const map = process.argv[2], HZ = (process.argv[3] || '30,60,144').split(',').map(Number), want = process.argv[4]?.split(',');
const s = await scenes(map), { boss, L, m, run, C0, G, EASE, PLAYER, THREE } = s, nav = boss.nav, Lv = m.lava, _p = new THREE.Vector3(), fy = nav.floorY;
const floor = (x, z, f, sq) => { const g = L.groundHeight(x, z, f + PLAYER.stepUp + 0.05, sq); return g >= f - 0.5 && !(Lv && Lv.covers(x, z, g, 0)) ? g : null; };
// sites
const sites = []; const R = (v) => +v.toFixed(2);
{ let K = null, room = 0; for (const i of nav.planIds) { const [x, z] = nav.xz(i), c = Math.min(nav.wallClear(x, z), nav.floorClear(x, z)); if (c > room) { room = c; K = [x, z]; } } sites.push(['open', K, [0.3]]); }
// by a solid: a kid's spot 0.45 m off a face the boss can stand by; up to 4, apart
const wallAt = (x, z) => [0, 1, 2, 3, 4, 5, 6, 7].map((k) => k * Math.PI / 4).filter((t) => { const px = x + Math.cos(t) * 0.5, pz = z + Math.sin(t) * 0.5; return L.pointInside(_p.set(px, fy + 0.6, pz), 0); });
const okSpot = (x, z) => { const g = floor(x, z, fy, false); return g !== null && Math.abs(g - fy) < 0.3 && !L.pointInside(_p.set(x, g + 0.6, z), 0) && s.pen(x, g, z, false) === 0; };
const pick = (test, n, tag) => { const got = []; const c = [...nav.planIds]; let h = 7; for (let i = c.length - 1; i > 0; i--) { h = (h * 1103515245 + 12345) & 0x7fffffff; const j = h % (i + 1); [c[i], c[j]] = [c[j], c[i]]; }
  for (const i of c) { const [cx, cz] = nav.xz(i); for (let k = 0; k < 24 && got.length < n; k++) for (const d of [2, 2.5, 3, 3.5, 4]) { const t = k * Math.PI / 12, x = cx + Math.cos(t) * d, z = cz + Math.sin(t) * d; if (!okSpot(x, z) || got.some((q) => Math.hypot(q[0] - x, q[1] - z) < 7)) continue; if (test(x, z)) { got.push([x, z, Math.atan2(x - cx, z - cz)]); break; } } if (got.length >= n) break; }
  got.forEach((q, i) => sites.push([tag + (i + 1), [q[0], q[1]], [q[2], q[2] + Math.PI / 2, q[2] + Math.PI]])); };
pick((x, z) => wallAt(x, z).length > 0 && wallAt(x, z).length < 4, 4, 'solid');
if (Lv) { sites.push(['block', [5.5, 3.0], [0, Math.PI / 2, -Math.PI / 2]]); pick((x, z) => { let e = 0; for (let k = 0; k < 8; k++) { const t = k * Math.PI / 4; if (floor(x + Math.cos(t) * 0.45, z + Math.sin(t) * 0.45, fy, false) === null && !L.pointInside(_p.set(x + Math.cos(t) * .45, fy + .6, z + Math.sin(t) * .45), 0)) e++; } return e > 0 && e < 5; }, 5, 'edge'); }
const places = []; C0.forEach(([z, r], i) => { for (const d of [0.02, 0.5, 1.2, 2.1]) for (let k = 0; k < 6; k++) { const t = ((k + 0.25) * Math.PI) / 3; places.push([z + Math.cos(t) * (r - d), Math.sin(t) * (r - d)]); } });
const mots = [['stand', 0, 0], ['walk', 3.8, 0], ['turn', 0, 1.75], ['turn-', 0, -1.75], ['charge', 16, 0]], inputs = [['idle', {}], ['kid>boss', { move: 'boss' }], ['swim>boss', { move: 'boss', squid: true, ink: true }], ['hop>boss', { move: 'boss', jump: true }]];
// an own look for a straight way out (36 ways, stricter margins than the rule's), the boss as it stands
const wayExists = (t) => { const x0 = t.x, z0 = t.z, y0 = t.y; for (let k = 0; k < 36; k++) { const a = k * Math.PI / 18, ux = Math.cos(a), uz = Math.sin(a); let f = y0, ok = false; for (let d = 0.1; d < 9; d += 0.1) { const x = x0 + ux * d, z = z0 + uz * d, g = floor(x, z, f, !!t.sq); if (g === null || s.pen(x, g, z, !!t.sq) > 0) break; f = g; if (s.depth(x, z) === 0) { ok = true; for (let e = 0; e < 0.5; e += 0.1) if (floor(x + ux * e, z + uz * e, f, !!t.sq) === null) ok = false; break; } } if (ok) return R(a); } return null; };
let tot = 0; const T0 = Date.now();
for (const hz of HZ) for (const [site, K, yaws] of sites) { if (want && !want.some((w) => site.startsWith(w))) continue;
  const bad = {}, ex = {}, note = (k, o) => { bad[k] = (bad[k] || 0) + 1; (ex[k] ||= []).push(o); }; let n = 0, slow = 0, held = 0, worst = 0;
  const poses = []; for (let q = 0; q < 24; q++) for (const at of places) { const yaw = q * Math.PI / 12, sn = Math.sin(yaw), cs = Math.cos(yaw); if (nav.poseOk(K[0] - sn * at[0] - cs * at[1], K[1] - cs * at[0] + sn * at[1], yaw)) poses.push([yaw, at]); }
  const NP = +(process.env.NP || 40), stp = Math.max(1, poses.length / NP), use = []; for (let i = 0; i < poses.length; i += stp) use.push(poses[i | 0]);
  for (const [yaw, at] of use) for (const [mo, v, w] of mots) for (const [inp, o] of inputs) {
    const T = run({ kid: K, at, yaw, v, w, hz, T: 1.6, by: Lv ? 1.2 : fy, ...o }); n++; const d0 = T[0].d0 ?? 0, id = [mo, inp, R(yaw), at.map(R)]; let nc = 0, lastm = null, lastn = null, sp = 0, spOpen = 0, spMax = 0, prevD = null, seenOut = false;
    if (T.at(-1).dead) note('DEAD', id);
    for (const t of T) { if (t.dead) break; const len = Math.hypot(t.m[0], t.m[1]), net = [t.m[0] + t.own[0], t.m[1] + t.own[1]], nl = Math.hypot(...net);
      if (t.p1 > t.p0 + 0.02) note('intoSolid', [...id, t.f, R(t.p0), R(t.p1)]);
      if (lastm && len > 0.1 && Math.hypot(...lastm) > 0.1 && (lastm[0] * t.m[0] + lastm[1] * t.m[1]) / (len * Math.hypot(...lastm)) < -0.5) note('fro', [...id, t.f]);
      if (lastn && nl > 0.1 && Math.hypot(...lastn) > 0.1 && (lastn[0] * net[0] + lastn[1] * net[1]) / (nl * Math.hypot(...lastn)) < -0.5) note('netFro', [...id, t.f]);
      if (t.k === 0 && inp === 'idle' && nl > 0.02) note('heldMoved', [...id, t.f, R(nl)]);
      lastn = net;
      lastm = t.m; const k = t.k;
      if (t.d1 > 0.3) { sp++; if (len > 1e-4) spOpen++; if (len < 1e-4) { held++; const e = t.f % 6 === 0 && t.g ? wayExists(t) : null; if (e !== null && (!lastm.w)) note('heldButOpen', [...id, t.f, R(t.d1), e]); } } else { if (sp > hz / 2) note(spOpen ? 'spellOpen' : 'spellHeld', [...id, sp / hz, spOpen]); sp = 0; spOpen = 0; }
      if (seenOut && t.k === 1 && prevD !== null && t.d1 > 0.05 && t.d1 > prevD + 0.005) note('sinksIn', [...id, t.f, R(t.d1)]); prevD = t.d1; if (t.d1 < 1e-3) seenOut = true;
    }
    if (sp > hz / 2) note(spOpen ? 'spellOpen' : 'spellHeld', [...id, R(sp / hz), spOpen]);
    if (v === 0 && w === 0) { const o = T.findIndex((t) => t.d1 < 0.02); slow = Math.max(slow, o < 0 ? 9 : (o + 1) / hz); if (o < 0) note('neverOut', id); }
  } tot += n;
  console.log(map, hz, 'Hz', site, K.map(R), 'poses', poses.length, 'n', n, 'stand slowest out', R(slow), 'held frames', held, JSON.stringify(bad)); for (const k in ex) console.log('     ', k, JSON.stringify(ex[k].filter((_, i) => i % Math.ceil(ex[k].length / 4) === 0).slice(0, 4))); }
console.log(tot, 'runs', ((Date.now() - T0) / 1000).toFixed(0), 's'); process.exit(0);
