// a whole Boss Battle in plain node: real Match, Actor, BotBrain, weapons, subs, specials, boss, lava, nav, paint grid; no GPU, sound, HUD
const noop = () => {};
// SEED=n: the whole match is replayed (team set-up, bots, spread)
if (process.env.SEED) { let s = +process.env.SEED >>> 0; Math.random = () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export function any(over = {}) {   // a do-nothing object: every property is one too, callable, numbers read 0
  const f = function () {}; const m = new Map(Object.entries(over));
  const p = new Proxy(f, {
    get(t, k) { if (m.has(k)) return m.get(k); if (k === Symbol.toPrimitive) return () => 0; if (k === Symbol.iterator) return function* () {}; if (k === 'then') return undefined; if (k === 'length') return 0; const v = any(); m.set(k, v); return v; },
    set(t, k, v) { m.set(k, v); return true; }, apply: () => p2(), construct: () => any(), has: () => true });
  const p2 = () => any();
  return p;
}
const g2d = () => any({ measureText: () => ({ width: 10 }), getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }), createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }) });
const el = () => any({ getContext: () => g2d(), width: 1, height: 1, style: any(), classList: any(), appendChild: (x) => x, children: [], childNodes: [], querySelectorAll: () => [], querySelector: () => el(), isConnected: false });
globalThis.window = globalThis;
globalThis.document = any({ createElement: el, createElementNS: el, getElementById: el, querySelector: el, querySelectorAll: () => [], body: el(), head: el(), documentElement: el(), hidden: false, addEventListener: noop });
globalThis.innerWidth = 1512; globalThis.innerHeight = 945; globalThis.devicePixelRatio = 1; globalThis.requestAnimationFrame = noop;
globalThis.Image = function () { return el(); }; globalThis.HTMLElement = class {}; globalThis.matchMedia = () => ({ matches: false, addEventListener: noop }); globalThis.OffscreenCanvas = function () { return el(); };
export const W = await import('./world.mjs');
const { world, G, THREE, root } = W, I = (p) => import(root + '/src/' + p);
const { Match } = await I('game/match.js'), { PaintSystem } = await I('world/paint.js'), { NavGraph } = await I('game/nav.js');
const { Projectiles } = await I('game/weapons.js'), { SubSystem } = await I('game/subs.js'), { SpecialSystem } = await I('game/specials.js');
// (what src/main.js imports for its side effects: the kit weapons and subs, the specials with a file of their own. Until 2026-12-23 they were
// missing here: a Mitts kid never leapt, a blade never lunged, a dash sub did nothing in every node match before that)
for (const f of ['game/kits/index.js', 'game/sp-surf.js', 'game/assists.js', 'game/sp-drainbow.js', 'game/sp-barrage.js', 'game/sp-cheer.js', 'game/karpGun.js']) await I(f);
class CharacterStub {   // (the look only: nothing in the sim reads it but where a muzzle is)
  constructor(o) { this.root = new THREE.Group(); this.o = o; return new Proxy(this, { get(t, k) { if (k in t) return t[k]; if (k === 'then') return undefined; return stubFn; }, has: () => true }); }
}
const stubFn = any();
export async function match(id, { mode = 'boss', duration = 180, autopilot = true } = {}) {
  const w = await world(id, mode), L = G.level;
  G.settings = { quality: 'low', fov: 90 }; G.quality = 'low';
  G.renderer = any({ capabilities: any({ getMaxAnisotropy: () => 1, isWebGL2: true, maxTextureSize: 4096 }) });
  G.camera = new THREE.PerspectiveCamera(); G.camera.position.set(0, 400, 0);
  G.audio = null; G.music = null; G.hud = null; G.menus = null; G.input = any(); G.fx = any(); G.env = any(); G.cues = null;
  G.paint = new PaintSystem(G.renderer, L, { atlasSize: 4096, maxDensity: 18 }); w.SW?.attachPaint(G.paint);
  G.nav = w.SW ? w.SW.buildNav(L, G.physics) : new NavGraph(L, G.physics);
  G.projectiles = new Projectiles(G.scene); G.subs = new SubSystem(G.scene); G.specials = new SpecialSystem(G.scene);
  G.game = any({ settings: G.settings }); G.rig = any(); G.post = any(); G.game.mapDef = { id };
  w.SW?.ready?.();
  const m = (G.match = new Match({ attract: false, duration, mode, difficulty: 'normal', weapon: 'shooter', playerName: 'P1', CharacterClass: CharacterStub, rig: G.rig, input: G.input, autopilot, noBots: false }));
  m.setup(); G.mode = 'match'; m.start();
  let ri = 0;
  const frame = (dt) => {   // main.js _frame's simulation part
    G.time += dt; const sub = dt > 1 / 45 ? 2 : 1;
    for (let i = 0; i < sub; i++) m.update(dt / sub);
    G.projectiles.update(dt); G.subs.update(dt); G.specials.update(dt);
    G.paint._q.length = 0; if (G.paint.growing) G.paint.growing.length = 0; G.paint.clock += dt; G.paint.frame++;
  };
  return { ...w, m, frame, G, THREE };
}
