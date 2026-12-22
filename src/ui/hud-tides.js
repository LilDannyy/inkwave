import { G } from '../core/ctx.js';
import { SPECIAL_ICONS } from './ui-icons.js';

function glyph(path, detail) {
  return `<svg class="iw-ico" viewBox="0 0 64 64" aria-hidden="true" stroke="#15121c" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
  <path fill="currentColor" d="${path}"/><path fill="none" stroke="#fff" stroke-width="3" d="${detail}"/></svg>`;
}
SPECIAL_ICONS.eel = glyph('M4 41L15 21L30 25L42 6L37 27L61 19L46 39L34 36L21 58L23 36Z', 'M11 35L28 30L27 42L50 26');
SPECIAL_ICONS.mussel = glyph('M7 32L10 18Q14 6 26 5Q33 17 24 32L22 40L14 34L5 37ZM29 42L37 23Q45 9 58 13Q61 28 47 39L44 51L37 45L25 48Z', 'M18 20L21 14M45 27L51 21M14 42L10 51M34 50L29 58');
SPECIAL_ICONS.suck = glyph('M5 35L19 25L26 34L18 42Q27 56 42 39L29 25L56 6L60 42L50 43Q30 72 10 48Z', 'M39 26L51 18M14 38L19 34M24 50Q30 53 36 49');

const TAU = 2 * Math.PI;
function stroke(c, ink, width = 2.5) {
  c.lineWidth = width + 3; c.strokeStyle = '#15121cbd'; c.stroke();
  c.lineWidth = width; c.strokeStyle = ink; c.stroke();
}
function arc(c, r, ink, portion = 1, width = 2.5) {
  c.beginPath(); c.arc(0, 0, r, -Math.PI / 2, TAU * portion - Math.PI / 2); stroke(c, ink, width);
}
function cross(c, target, W, H) {
  const p = target.at().project(G.camera);
  const side = p.z > 1 ? -1 : 1;
  const x = Math.max(34, Math.min(W-34, W * (1 + side * p.x) / 2));
  const y = Math.max(56, Math.min(H-50, H * (1 - side * p.y) / 2));
  c.save(); c.translate(x, y);
  arc(c, 17, '#fff');
  c.beginPath();
  for (let i = 0; i < 4; i++) {
    c.moveTo(10,0); c.lineTo(26,0); c.rotate(TAU / 4);
  }
  stroke(c, '#fff15d', 4); c.restore();
}
function threat(c, me, count, W, H) {
  const p = me.pos.clone(); p.y += 0.75; p.project(G.camera);
  c.save(); c.translate(W * (1 + p.x) / 2, H * (1 - p.y) / 2);
  const r = H * 0.136;
  arc(c, r, '#ff4937', 1, 4);
  c.rotate(G.time * 0.7);
  for (let i = 0; i < count; i++) {
    c.rotate(TAU / count);
    c.beginPath(); c.moveTo(r - 10, 0); c.lineTo(r + 9,-10); c.lineTo(r + 6,0); c.lineTo(r + 9,10); c.closePath();
    c.fillStyle = '#ff4937'; c.fill(); stroke(c, '#fff', 1.5);
  }
  c.restore();
}

export function tidesHud(hud, me) {
  const s = me?.specialActive, world = G.specials?.world;
  const aiming = s?.kind === 'mussel', tank = s?.kind === 'suck', beam = s?.kind === 'eel';
  const tool = aiming || tank || beam;
  if (!!hud.tidesTool !== tool) {
    hud.tidesTool = tool;
    hud.ret.style.display = tool ? 'none' : '';
  }
  let el = hud.tides;
  if (!me?.alive || (!aiming && !tank && !beam && !world?.some(w => w.kind === 'mussel' && (w.owner === me || w.target.actor === me)))) {
    if (el) el.hidden = true;
    return;
  }
  if (!el) {
    el = hud.tides = document.createElement('canvas');
    el.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
    hud.el.insertBefore(el, hud.xh);
  }
  el.hidden = false;
  const W = hud.el.clientWidth, H = hud.el.clientHeight, c = el.getContext('2d');
  if (el.width !== W || el.height !== H) { el.width = W; el.height = H; }
  c.clearRect(0,0,W,H);
  c.save(); c.translate(W/2,H/2);
  if (aiming) {
    const r = H * s.def.sight;
    arc(c, r, '#ffffffdd', 1, 3);
    for (let i = 0; i < 32; i++) {
      c.rotate(TAU/32); c.beginPath(); c.moveTo(r-4,0); c.lineTo(r-(i%4 ? 10 : 20),0);
      stroke(c, i%4 ? '#fff' : '#ffef67', 2);
    }
    for (let i = 0; i < s.def.locks; i++) {
      c.fillStyle = i < s.locks.length ? '#ffef67' : '#25212bce';
      c.fillRect(i * 18 - 43, r + 10, 14, 6);
    }
  }
  if (tool) {
    arc(c, 5, '#fff', 1, 2);
    for (let i = 0; i < 4; i++) {
      c.rotate(TAU / 4); c.beginPath(); c.moveTo(11,0); c.lineTo(17,0); stroke(c, '#fff', 2);
    }
  }
  if (tank || (beam && s.held && !s.live)) {
    const k = tank ? s.tank / s.def.capacity : Math.min(1, s.held / s.def.delay);
    arc(c, 29, '#2b253daa', 1, 4);
    arc(c, 29, s.phase === 'ready' ? '#ffef67' : '#fff', k, 4);
  }
  c.restore();
  const locks = new Set(aiming ? s.locks : []);
  let incoming = 0;
  for (const w of world || []) if (w.kind === 'mussel' && !w.lost) {
    if (w.owner === me) locks.add(w.target);
    if (w.target.actor === me) incoming++;
  }
  for (const target of locks) cross(c, target, W, H);
  if (incoming) threat(c, me, incoming, W, H);
}
