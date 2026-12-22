// INKWAVE — boot, main loop and game-flow orchestration (menus ⇄ attract mode ⇄ matches ⇄ results).
import * as THREE from 'three';
import { G, on, emit, clamp, damp } from './core/ctx.js';
import { Renderer } from './core/renderer.js';
import { Input } from './core/input.js';
import { mapTheme, roomTheme,
  DEFAULT_SETTINGS, QUALITY, TEAM_PALETTES, COLORBLIND_PALETTE, TEAM_NAMES, WEAPONS, WEAPON_ORDER, WEAPON_SUCCESSOR, ZONES, TOWER, SUB, SUBS, SUB_ORDER, SPECIALS, SPECIAL_ORDER,
  MAPS, DIFFICULTY, PLAYER, PROGRESSION, VERSION, MATCH, OFFLINE_MAPS, mapOfflineOk, mapNoBots, mapBossOk,
  mapListed,   // [b5-stages]
  BAZOOKARP, modeListed,   // [b5-karp]
} from './config.js';
import { Level } from './world/level.js';
import { MAP_LAYOUTS } from './world/maps.js';
import { PaintSystem } from './world/paint.js';
import { createLevelMaterial, setLevelLamps } from './world/levelMaterial.js';
import { SwimWake } from './fx/swimWake.js';
import { Decor } from './world/decor.js';
import { createMuralTexture } from './world/murals.js';
import { layoutThumbSVG } from './world/mapThumb.js';
import { dressingFor } from './world/dressing.js';
import { inMode, layoutFor, variantKey } from './world/variants.js';
import './game/kits/index.js';   // kit weapons + subs register themselves (game/kits/registry.js)
import { SUB_KITS, warmKits } from './game/kits/registry.js';   // [b5-sub-glide] (a kit sub's own hint: prompt) [b5-beta1] warmKits
import { Physics, Hit } from './game/physics.js';
import { NavGraph } from './game/nav.js';
import { Projectiles } from './game/weapons.js';
import { SubSystem } from './game/subs.js';
import { SpecialSystem } from './game/specials.js';
import './game/sp-surf.js';   // Surf N' Turf registers itself (specials.js registerSpecial)
import './game/assists.js';   // assists: G.assists (actor.splat asks it; the results show it)
import './game/sp-tides.js';   // [b5-tides]
import './game/sp-drainbow.js';   // [drainbow] the Drainbow special registers itself (specials.js registerSpecial)
import './game/sp-barrage.js';   // [b5-sprules] the Bomb Barrages (+ Waddle / Mystery) register themselves
import './game/sp-cheer.js';   // [b5-zipcheer] the Cheer Orb's lift, cheers and wisps (G.cheerOrb; specials.js hooks)
import { CameraRig } from './game/cameraRig.js';
import { Match } from './game/match.js';
import { podColliders, PodLooks } from './game/pods.js';
import { StageWorld, envCause } from './game/stageMods.js';   // [b5-stagehooks] stage modules (docs/STAGE-MODS.md)
import './game/stageModList.js';   // [b5-stagehooks] … which register themselves
import { Minimap } from './game/minimap.js';
import { revealedTo } from './game/reveal.js';
import { Showcase } from './game/showcase.js';
import { ZoneMarks } from './fx/zoneMarks.js';
import { TowerFx } from './fx/towerFx.js';
import { BazookarpFx } from './fx/bazookarpFx.js';   // [b5-karp]
import { KarpKitFx } from './fx/karpKitFx.js';   // [b5-karp-checker] the NO CARP boards, the carrierBlock shimmer
import './game/karpGun.js';   // [b5-karp] the Carp Shot (G.karpGun, KIT_GHOSTS.karp)
import { InkWipeFx } from './fx/inkWipeFx.js';
import { cues } from './audio/cues.js';   // sfx-cues: sub / special audio cues (the loops, warnings, friend / foe mix)
import { BOSS_MODE } from './boss/bossMode.js';
import { issueLog } from './core/issueLog.js'; // [b5-int4] beta issue capture
const LIGHTMAP_QUIET = new Set();   // [b5-beta1] mode-variant world keys whose missing lightmap was noted (once each)

const params = new URLSearchParams(location.search);
// dev-only: ?devstage lets an online-only stage (config onlineOnly — Cargo Terminal) boot as the backdrop and be walked
// solo offline (never with bots); without it such a stage only ever loads for an online match
const DEV_STAGE = params.has('devstage');
const nextFrame = () => new Promise((r) => requestAnimationFrame(() => r()));
const REFRESH_RATES = [30, 48, 50, 60, 75, 90, 100, 120, 144, 165, 240]; // common display rates (Hz)

// ------------------------------------------------------------------------------------------ persistence
function loadJSON(key, def) { try { const v = JSON.parse(localStorage.getItem(key)); return v ? { ...def, ...v } : { ...def }; } catch { return { ...def }; } }
function saveJSON(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* private mode */ } }
const DEFAULT_PROFILE = { name: 'Player', level: 1, xp: 0, wins: 0, matches: 0, totalTurf: 0, weapon: 'shooter' };

async function loadModule(path, stubName) {
  try { return await import(path); }
  catch (e) {
    console.error(`[inkwave] failed to load ${path} — using stub`, e);
    const stubs = await import('./dev/stubs.js');
    return stubName ? stubs : {};
  }
}

class Game {
  async boot() {
    const t0 = performance.now();
    // real top-down thumbnails for the stage cards, generated from each layout's geometry
    for (const m of MAPS) { try { m.thumb = layoutThumbSVG(MAP_LAYOUTS[m.layout || m.id], m.theme); } catch (e) { console.warn('thumb', m.id, e); } }
    this.settings = G.settings = loadJSON('inkwave.settings', DEFAULT_SETTINGS);
    // desktop app: the window's fullscreen state is owned by the native shell; mirror it into settings for the menu
    if (window.inkwaveNative) {
      this.settings.fullscreen = window.inkwaveNative.isFullScreen();
      window.inkwaveNative.onFullScreenChange((on) => { this.settings.fullscreen = on; });
    }
    // v1.1: fov became horizontal — migrate old vertical values once
    if (this.settings.fovMode !== 'h') { this.settings.fov = DEFAULT_SETTINGS.fov; this.settings.fovMode = 'h'; saveJSON('inkwave.settings', this.settings); }
    this.profile = loadJSON('inkwave.profile', DEFAULT_PROFILE);
    if (WEAPON_SUCCESSOR[this.profile.weapon]) this.profile.weapon = WEAPON_SUCCESSOR[this.profile.weapon];   // retired weapons
    const app = document.getElementById('app');
    this.uiRoot = document.getElementById('ui-root');
    this.fadeEl = document.getElementById('fade');

    // UI first so the loading screen shows immediately
    const [menusMod, hudMod] = await Promise.all([loadModule('./ui/menus.js'), loadModule('./ui/hud.js')]);
    this.menus = G.menus = menusMod.Menus ? new menusMod.Menus(this.uiRoot, this._menuApi()) : null;
    this.hud = G.hud = hudMod.HUD ? new hudMod.HUD(this.uiRoot, { playSound: (n, o) => G.audio?.play(n, o) }) : null;
    // map diorama pins/finish live inside the HUD layer (under every other HUD element)
    try { const { DioramaOverlay } = await import('./ui/diorama.js'); this.diorama = new DioramaOverlay(this.hud ? this.hud.el : this.uiRoot); } catch (e) { console.error('[inkwave] diorama', e); this.diorama = null; }
    this.hud?.setVisible(false);
    this.menus?.show('loading');
    this.bootMarks = [];
    const progress = async (p, label) => { this.bootMarks.push([label, Math.round(performance.now() - t0)]); this.menus?.setLoading(p, label); await nextFrame(); };
    await progress(0.05, 'Mixing ink…');

    // renderer / scene
    this.R = new Renderer(app, this.settings);
    G.renderer = this.R.renderer;
    const scene = (G.scene = new THREE.Scene());
    const camera = (G.camera = new THREE.PerspectiveCamera(this.settings.fov, innerWidth / innerHeight, 0.15, 6500));
    camera.position.set(0, 40, -60);
    this.R.setScene(scene, camera);
    this.input = G.input = new Input(this.R.renderer.domElement);
    this.input.onKey = (e, repeat) => this._onKey(e, repeat);
    this.input.onUnlock = () => this._onPointerUnlock();
    // a non-standard pad (HORI Switch pads in Chrome / Edge …): one toast per pad, ever (settings.padNoticed)
    this.input.onPadNotice = (info) => {
      if (!this.menus?.toast) { this.input._noticed = null; return; }   // (too early: ask again next frame)
      const seen = Array.isArray(this.settings.padNoticed) ? this.settings.padNoticed : [];
      if (seen.includes(info.id)) return;
      this._setSettings({ padNoticed: [...seen, info.id].slice(-12) });
      const what = info.status === 'known' ? `${info.label} — using a fitted layout` : `${info.name} — using a guessed layout`;
      this.menus.toast(`Controller detected: ${what}. Adjust in Settings › Controller setup`, { kind: 'pad', ms: 7000 });
    };
    // after a focus steal while the map was held, the next click on the game takes the mouse back (no pause detour)
    this.R.renderer.domElement.addEventListener('mousedown', () => {
      if (this._relock && G.mode === 'match' && this.match && !this.match.paused && !this.menus?.current) { this._relock = false; this.input.requestLock(); }
    });

    // modules built by other authors
    const [charMod, fxMod, envMod, audioMod, musicMod] = await Promise.all([
      loadModule('./game/character.js', true), loadModule('./fx/fx.js', true), loadModule('./world/environment.js', true),
      loadModule('./audio/audio.js', true), loadModule('./audio/music.js', true),
    ]);
    this.CharacterClass = charMod.Character;
    try { this.PropKit = (await import('./world/props.js')).PropKit; } catch (e) { console.error('[inkwave] prop kit failed to load', e); this.PropKit = null; }
    G.audio = audioMod.audio; G.music = musicMod.music;
    G.cues = cues;   // sfx-cues
    await progress(0.15, 'Building the plaza…');

    // world
    // (old ?map=sunset links = Tidewater at dusk)
    const pm = params.get('map') === 'sunset' ? 'tidewater' : params.get('map');
    let map = this._bootMap(pm);   // [b5-stages]
    this.time = params.get('time') === 'dusk' || params.get('map') === 'sunset' ? 'dusk' : (this.settings.timeOfDay === 'dusk' ? 'dusk' : 'day');
    this.theme = mapTheme(map, this.time);
    const q = QUALITY[this.settings.quality] || QUALITY.high;
    this.murals = await createMuralTexture();
    try {
      const { createTextureLibrary } = await import('./world/texlib.js');
      this.texlib = await createTextureLibrary(G.renderer, { size: q.paintAtlas >= 4096 ? 512 : 256 });
    } catch (e) { console.error('[inkwave] texture library failed — procedural fallback', e); this.texlib = null; }
    await this._buildWorld(map);
    this.zoneMarks = new ZoneMarks(scene);   // Zone Control ground markings: build / clear themselves on 'match:state'
    this.towerFx = new TowerFx(scene);       // Tower Command: the tower, its light pillar, the path glow, checkpoint beacons
    this.karpFx = new BazookarpFx(scene);    // [b5-karp] Bazookarp: the shell, the carp, weirs, Gates (placeholder look)
    this.karpKitFx = new KarpKitFx(scene);   // [b5-karp-checker] (self-driven: built / cleared on match:state)
    this.inkWipe = new InkWipeFx(scene);     // Practice: the clear-all-ink wave's light, steam and sound (paint.startWipe clears)
    await progress(0.4, 'Filling the harbor…');
    const B = G.level.bounds;
    G.env = new envMod.Environment(G.renderer, scene, { bounds: B, theme: this.theme, shadowSize: q.shadowSize, footprint: this._footprint(G.level) });
    if (G.env.envMap) scene.environment = G.env.envMap;
    G.stageWorld?.attachEnv(G.env);   // [b5-stagehooks]
    // sky-fill balance (scene.environmentIntensity, hemisphere) + per-theme exposure are the environment theme's job
    // (Environment.setTheme), so a stage/time looks the same booted into or switched to mid-session
    G.renderer.toneMappingExposure = 0.94;
    await progress(0.55, 'Teaching squids to swim…');
    G.projectiles = new Projectiles(scene);
    G.subs = new SubSystem(scene);
    G.specials = new SpecialSystem(scene);
    G.fx = new fxMod.FX(scene, { quality: q });
    G.fx.setLighting?.(G.env.getSkyColors?.());
    this._applyNight();
    G.fx.setCollider?.((from, to) => { const h = G.physics.segment(from, to, this._fxHit || (this._fxHit = new Hit()), true); return h.hit ? { point: h.point, normal: h.normal } : null; });
    G.fx.onDropletLand = (point, normal, color, size) => {
      if (G.netm) return;   // online: turf only comes from replicated splats, never from local-only cosmetic droplets
      const team = this._teamOfColor(color);
      if (team < 0) return;
      G.paint.splat(this._tmpV.copy(point).addScaledVector(normal, 0.05), clamp(size * 2.4, 0.12, 0.45), team, { seed: Math.random() });
    };
    this._tmpV = new THREE.Vector3(); this._tmpC = new THREE.Color();
    this.rig = new CameraRig(camera);
    G.post = this.R; G.game = this; G.rig = this.rig;
    // optional modules owned by the VFX / screen-FX work streams (absent = skipped)
    try { const m = await import('./fx/fxHooks.js'); this.fxHooks = m.initFxHooks?.(G) || null; } catch (e) { if (!/Failed to fetch|Cannot find module|404/i.test(String(e))) console.error('[inkwave] fxHooks', e); }
    try { const m = await import('./fx/screenfx.js'); this.screenfx = m.ScreenFX ? new m.ScreenFX(this.R, G) : null; } catch (e) { if (!/Failed to fetch|Cannot find module|404/i.test(String(e))) console.error('[inkwave] screenfx', e); }
    this.showcase = new Showcase(G.renderer, this.CharacterClass);
    // online session (G.net) — the menus' online screens and startNetMatch/netMatchGo/netMatchEnd below drive it
    try { (await import('./net/session.js')).installNet(); } catch (e) { console.error('[inkwave] net', e); }
    G.net?.on?.('lobby', ({ lobby }) => this._roomPalette(lobby));
    // online Practice: who comes and goes mid-session, and who's running it
    const inNetPractice = () => !!(G.netm && this._inPractice());
    on('actor:added', ({ actor }) => { if (inNetPractice() && actor && !actor.isBot && !actor.isLocal) this.menus?.toast?.(`${actor.name} joined the practice`, { kind: 'join', color: G.teamHex[actor.team] }); });
    G.net?.on?.('leave', ({ player }) => { if (inNetPractice() && player) this.menus?.toast?.(`${player.name} left the practice`, { kind: 'leave' }); });
    G.net?.on?.('host', ({ hostId }) => {
      if (!inNetPractice()) return;
      if (hostId === G.net.myId) this.menus?.toast?.('You’re the host now — you can clear the ink, swap the stage or end the practice', { kind: 'good', ms: 5200 });
      else { const p = (G.net.lobby?.players || []).find((x) => x.id === hostId); if (p) this.menus?.toast?.(`${p.name} is the host now`, { kind: 'good' }); }
    });
    await progress(0.7, 'Tuning the tentacles…');

    this._setPalette(this._pickPalette());
    this._bindEvents();
    this._startAttract();
    // warm up: compile every shader now so the first shot/splat never hitches
    await progress(0.85, 'Warming up…');
    this._warmup();
    // compile in parallel (KHR_parallel_shader_compile) so the loading screen keeps animating instead of freezing
    // ([b5-beta1] for the composer's target, where the backdrop is drawn: with no target bound this built the screen's
    // variant of every program, never used — the real ones compiled in the 'Warming up…' frames below; review 1, issue 1)
    { const r = G.renderer, rt0 = r.getRenderTarget(); let p = null;
      try { r.setRenderTarget(this.R.composer?.readBuffer || null); p = r.compileAsync(scene, camera); } catch { r.compile(scene, camera); } finally { r.setRenderTarget(rt0); }
      try { await p; } catch { /* (compiled on first use) */ } }
    for (const m of this._warmMeshes || []) { G.scene.remove(m); }
    this._warmMeshes?.[0]?.geometry.dispose(); this._warmMeshes = null;
    await progress(0.93, 'Warming up…');
    for (let i = 0; i < 3; i++) { this._frame(1 / 60); await nextFrame(); }
    await progress(1, 'Ready!');
    await new Promise((r) => setTimeout(r, 250));

    this.timer = new THREE.Timer(); this.timer.connect?.(document);
    this.fpsAcc = 0; this.fpsN = 0; this.fps = 60;
    G.mode = 'menu';
    this.menus?.show(params.has('skipTitle') ? 'main' : 'title');
    // the online hub / lobby set loads in the background once the menus are idle (no arena flash on the first visit)
    // ([b5-beta1] not once a match has started loading: G.mode stays 'menu' while it loads, and the lobby set's build ran in
    // a promise's continuation on top of the match's first frames — a 110–190 ms stall 30 ms in, the first match after boot)
    if (!params.has('autostart')) setTimeout(() => { if (G.mode === 'menu' && !this._startTok) this.showcase.preloadLobby?.(); }, 2500);
    this._applyAudioVolumes();
    requestAnimationFrame((t) => this._loop(t));
    if (params.has('autostart')) {
      const pm = params.get('mode');
      this.api.startMatch({ mapId: map.id, difficulty: params.get('difficulty') || this.settings.difficulty, duration: +params.get('autostart') || undefined, mode: ['boss', 'zones', 'tower'].includes(pm) || (pm === 'bazookarp' && modeListed(pm)) ? pm : 'turf' });   // [b5-karp] (a wip mode: ?wipmodes)
    }
    this.bootMs = Math.round(performance.now() - t0);
    window.__inkwave = this; // debug/audit hook
    window.__G = G;
    this.debug = {
      endMatch: (t = 0.5) => { if (this.match && !this.match.attract) this.match.time = t; },
      paintRandom: (n = 400) => { const v = new THREE.Vector3(); for (let i = 0; i < n; i++) { v.set((Math.random() - 0.5) * 48, 0.4, (Math.random() - 0.5) * 86); G.paint.splat(v, 0.8 + Math.random() * 1.4, Math.random() < 0.5 ? 0 : 1); } },
      // deterministic stepping for audits: freeze(), then step(ms) advances the sim at a fixed 60 Hz and renders once
      freeze: () => { this.frozen = true; },
      unfreeze: () => { this.frozen = false; this.timer.update(this._lastTs); },
      step: (ms = 16.7) => {
        const n = Math.max(1, Math.round(ms / (1000 / 60)));
        this._skipRender = true;
        for (let i = 0; i < n - 1; i++) this._frame(1 / 60);
        this._skipRender = false;
        this._frame(1 / 60);
      },
      key: (code, down) => { if (down) { this.input.keys.add(code); this.input.pressed.add(code); } else this.input.keys.delete(code); },
      fire: (on) => { this.input.mouse.left = on; },
      freezeBots: () => { for (const a of G.actors) if (a.bot && !a.isLocal) a.bot.update = () => { a.intent.move.set(0, 0, 0); a.intent.fire = false; }; },
    };
  }

  // the stage the game boots on (the menu backdrop): ?map=<id>, else the first — never an online-only stage (?devstage
  // aside) or a work-in-progress one (config wip; ?wipstages aside) [b5-stages]
  _bootMap(id) {
    let map = MAPS.find((m) => m.id === id) || MAPS[0];
    if (!mapOfflineOk(map.id) && !DEV_STAGE) { console.info(`[inkwave] ${map.name} is online only — booting ${OFFLINE_MAPS[0].name}`); map = OFFLINE_MAPS[0]; }
    if (!mapListed(map.id)) { console.info(`[inkwave] ${map.name} is a work in progress — booting ${OFFLINE_MAPS[0].name} (?wipstages shows it)`); map = OFFLINE_MAPS[0]; }
    return map;
  }

  // Build (or rebuild) everything that depends on the stage layout: level, collision, paint atlas, surface material,
  // decor, navigation graph and minimap. Environment/FX/projectiles persist across stages.
  // mode: 'turf' | 'zones' — a stage with Zone Control-only pieces (variants.js) builds a separate world for that mode
  async _buildWorld(map, mode = 'turf') {
    // one build at a time: a build awaits (the lightmap fetch) midway, so two overlapping ones (a match started while the
    // menu backdrop was still switching stage) would interleave — the slower one redrawing the stage decals (murals) or
    // swapping the level under the other. Each waits for the one before it, then checks what's built.
    const prev = this._buildChain || Promise.resolve();
    let done;
    this._buildChain = new Promise((r) => { done = r; });
    try {
      await prev;
      const scene = G.scene;
      const layoutId = map.layout || map.id;
      const worldKey = variantKey(layoutId, MAP_LAYOUTS[layoutId], dressingFor(layoutId), mode);
      if (this.worldKey === worldKey) { this.mapDef = map; return; }
      // the rebuild awaits (lightmap fetch) between swapping G.level and G.paint: hold the simulation until every
      // stage-dependent system matches, or a frame in between raycasts the new level and samples the old paint atlas
      this._building = true;
      try { await this._buildWorldNow(map, scene, layoutId, mode, worldKey); } finally { this._building = false; }
    } finally { done(); }
  }
  async _buildWorldNow(map, scene, layoutId, mode = 'turf', worldKey = layoutId) {
    this.zoneMarks?.clear();   // zone markings belong to the old stage's faces
    this.towerFx?.clear();
    this.karpFx?.clear();   // [b5-karp]
    this.inkWipe?.clear(this);   // (its uniforms live on the old stage's material)
    if (this.levelMesh) { scene.remove(this.levelMesh, this.grateMesh); this.levelMesh.geometry.dispose(); this.grateMesh?.geometry.dispose(); this.levelMat.dispose(); this.grateMat?.dispose(); }
    if (this.decor) { scene.remove(this.decor.group); }
    this.podLooks?.dispose(); this.podLooks = null;   // (built with the prop kit: gone before the kit goes)
    G.stageWorld?.dispose(); G.stageWorld = null;     // [b5-stagehooks] the stage modules' world goes with it
    if (this.props) { this.props.dispose?.(); this.props = null; }
    G.paint?.dispose();
    this.layoutId = layoutId; this.worldKey = worldKey;
    this.mapDef = map;
    const q = QUALITY[this.settings.quality] || QUALITY.high;
    // set dressing first: solid props hand back collision boxes that become part of the level (physics, nav, paint)
    const colliders = [];
    const layout = layoutFor(MAP_LAYOUTS[layoutId], mode);
    const SW = (G.stageWorld = StageWorld.plan(layout, { layoutId, worldKey, mode, dressing: dressingFor(layoutId), scene }));   // [b5-stagehooks]
    if (this.PropKit) {
      try {
        this.props = new this.PropKit(scene, { castShadow: true, quality: this.settings.quality });
        for (const it of dressingFor(layoutId)) {
          if (!inMode(it, mode)) continue;
          const r = this.props.add(it.type, SW ? SW.prop(it, this.props) : it);   // [b5-stagehooks]
          if (r && r.colliders) colliders.push(...(SW ? SW.colliders(it, r.colliders, this.props) : r.colliders));
        }
        this.props.build();
        // Overhead scenery such as Coral Arcade's suspended train can hide Super Jump targets on the TAB map.
        this.props.overhead = this.props.group.children.filter(mesh => mesh.userData.tag === 'overhead');
      } catch (e) { console.error('[inkwave] props failed', e); this.props = null; }
    }
    colliders.push(...podColliders(layout));   // sprout pods: the engine's planters, only when the layout asks (pods.js)
    if (SW) colliders.push(...SW.extraColliders());   // [b5-stagehooks]
    const level = (G.level = new Level(layout, colliders));
    SW?.attachLevel(level);   // [b5-stagehooks]
    this.podLooks = new PodLooks(layout);      // the pods' bulbs and hedges (the match's StagePods drives them)
    G.physics = new Physics(level);
    const lightmap = await this._loadLightmap(level, worldKey);
    G.paint = new PaintSystem(G.renderer, level, { atlasSize: q.paintAtlas, maxDensity: q.paintAtlas >= 4096 ? 30 : 18 });
    SW?.attachPaint(G.paint);   // [b5-stagehooks]
    this.murals.userData.setStage?.(layoutId);   // stage decals (murals.js) before the material reads the table
    this.levelMat = createLevelMaterial(G.paint.texture, G.paint.size, this.murals, { lightmap, texlib: this.texlib, ext: SW?.materialExt(false) });   // [b5-stagehooks] ext
    (this.swimWake || (this.swimWake = new SwimWake())).reset();
    this.levelMesh = new THREE.Mesh(level.buildGeometry(G.paint.size, SW?.levelFilter()), this.levelMat);   // [b5-stagehooks] filter
    this.levelMesh.castShadow = true; this.levelMesh.receiveShadow = true;
    this.levelMesh.name = 'level';
    scene.add(this.levelMesh);
    // grates: same surface shader, cut-out holes, no ink (they cast no shadow; the mesh is too fine for the shadow map)
    this.grateMat = createLevelMaterial(G.paint.texture, G.paint.size, this.murals, { grate: true, lightmap, texlib: this.texlib, ext: SW?.materialExt(true) });   // [b5-stagehooks] ext
    const gg = level.buildGeometry(G.paint.size, (b) => b.grate);
    this.grateMesh = new THREE.Mesh(gg, this.grateMat);
    this.grateMesh.receiveShadow = true; this.grateMesh.visible = gg.index.count > 0;
    scene.add(this.grateMesh);
    SW?.afterMeshes({ scene, level, size: G.paint.size, levelMat: this.levelMat, grateMat: this.grateMat, levelMesh: this.levelMesh, grateMesh: this.grateMesh, props: this.props });   // [b5-stagehooks]
    this.decor = new Decor(scene, level);
    G.nav = SW ? SW.buildNav(level, G.physics) : new NavGraph(level, G.physics);   // [b5-stagehooks] (special edges, merged graphs)
    this.minimap = new Minimap(level, G.paint);
    SW?.attachMinimap(this.minimap);   // [b5-stagehooks]
    if (G.env?.rebuildForArena) G.env.rebuildForArena(level.bounds, this._footprint(level));
    else if (G.env?.setFootprint) G.env.setFootprint(this._footprint(level));
    SW?.ready();   // [b5-stagehooks] the world is complete
    if (G.teamColors[0]) this._setPalette(this.palette || this._pickPalette());
  }

  // Baked AO (tools/bake-ao.mjs). Applied only when the bake matches this exact layout.
  async _loadLightmap(level, layoutId) {
    try {
      const meta = await (await fetch(`assets/lightmaps/${layoutId}.json`, { cache: 'no-cache' })).json();
      level.layoutLightmap(meta.ppm, meta.size);
      if (level.layoutHash !== meta.hash) { console.warn(`[inkwave] lightmap for ${layoutId} is stale — re-run tools/bake-ao.mjs`); level.lightSize = 0; for (const f of level.faces) f.light = null; return null; }
      const tex = await new THREE.TextureLoader().loadAsync(`assets/lightmaps/${layoutId}.png?h=${meta.hash}`);
      tex.colorSpace = THREE.NoColorSpace;
      tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter;
      tex.anisotropy = 4;
      return tex;
    } catch (e) {
      // [b5-beta1] a mode variant's own bake ('<id>.bazookarp' while its layout is still moving) may be missing: the world
      // goes unlit there quietly (a debug line once per key, not a warning in the issue log). A stage's own build stays loud.
      if (layoutId.includes('.')) { if (!LIGHTMAP_QUIET.has(layoutId)) { LIGHTMAP_QUIET.add(layoutId); console.debug('[inkwave] no lightmap for the mode variant', layoutId, '(unlit until it is baked)'); } }
      else console.warn('[inkwave] no lightmap for', layoutId, e.message);
      level.lightSize = 0;
      for (const f of level.faces) f.light = null;
      return null;
    }
  }

  // deck slabs (top at deck level, bottom in the sea) for the environment: axis-aligned boxes and boxes turned about Y
  // (obox) as oriented rects — centre (cx, cz), half extents (hx, hz), local x axis (ax, az) — plus their XZ AABB
  _footprint(level) {
    return level.blocks.filter((b) => (b.aligned || Math.abs(b.axes[1].y) > 0.9999) && b.aabbMax.y < 0.01 && b.aabbMax.y > -2.5 && b.aabbMin.y < -1)
      .map((b) => ({ minX: b.aabbMin.x, maxX: b.aabbMax.x, minZ: b.aabbMin.z, maxZ: b.aabbMax.z,
        ...(b.aligned ? {} : { cx: b.center.x, cz: b.center.z, hx: b.half.x, hz: b.half.z, ax: b.axes[0].x, az: b.axes[0].z }) }));
  }

  _warmup() {
    // trigger one of each effect off-screen so shaders + pools exist
    const p = new THREE.Vector3(0, -30, 0), n = new THREE.Vector3(0, 1, 0);
    const c = G.teamColors[0];
    try {
      G.fx.burst(p, n, c, { count: 4 }); G.fx.ring(p, n, c, {}); G.fx.explosion(p, c, 2); G.fx.splatted(p, c);
      G.fx.wake(p, n, c, 5); G.fx.muzzle(p, n, c); G.fx.spawnFlash(p, c);
    } catch (e) { console.warn('fx warmup', e); }
    // materials made lazily on first use (a thrown bomb's) get an off-screen stand-in so the boot compile covers them
    try {
      const g = new THREE.SphereGeometry(0.1, 8, 6);
      this._warmMeshes = [0, 1].map((t) => { const m = new THREE.Mesh(g, G.projectiles._bombMat(t)); m.position.copy(p); m.castShadow = true; G.scene.add(m); return m; });
    } catch (e) { console.warn('bomb warmup', e); }
  }

  // ---------------------------------------------------------------------------------------- palette
  // the room's colours while you're in one (so the lobby line-up and the match agree on every screen)
  _pickPalette() {
    if (this.settings.colorblind) return COLORBLIND_PALETTE;
    const room = G.net && G.net.state !== 'offline' && G.net.state !== 'error' && TEAM_PALETTES[G.net.lobby?.palette];
    if (room) return room;
    const p = TEAM_PALETTES[(Math.random() * TEAM_PALETTES.length) | 0];
    return p;
  }
  paletteIndex() { const i = TEAM_PALETTES.indexOf(this.palette); return i >= 0 ? i : (Math.random() * TEAM_PALETTES.length) | 0; }
  _roomPalette(l) {
    if (this.settings.colorblind || G.mode === 'match' || !l) return;
    const p = TEAM_PALETTES[l.palette];
    if (p && p !== this.palette) this._setPalette(p);
  }
  _setPalette(p) {
    this.palette = p;
    G.teamHex = [p.a, p.b];
    G.teamColors = [new THREE.Color(p.a), new THREE.Color(p.b)];
    this.levelMat.userData.uniforms.uTeamA.value.copy(G.teamColors[0]);
    this.levelMat.userData.uniforms.uTeamB.value.copy(G.teamColors[1]);
    if (this.grateMat) { this.grateMat.userData.uniforms.uTeamA.value.copy(G.teamColors[0]); this.grateMat.userData.uniforms.uTeamB.value.copy(G.teamColors[1]); }
    // warm/low light mutes saturated ink: give it more self-glow at dusk so team colours stay the loudest thing on screen
    // ink self-light: more at dusk, a touch more in golden hour's long shadows
    this.levelMat.userData.uniforms.uInkGlow.value = { sunset: 0.2, golden: 0.1 }[this.theme] ?? 0.07;
    this.decor.setTeamColors(G.teamColors);
    this.props?.setTeamColors?.(G.teamColors[0], G.teamColors[1]);
    G.projectiles.refreshColors();
    for (const a of G.actors) a.character.setColor(G.teamColors[a.team]);
    this.minimap.version = -1;
    this.menus?.setAccent?.(p.a, p.b);
  }
  _teamOfColor(color) {
    const c = color.isColor ? color : this._tmpC.set(color);
    for (let t = 0; t < 2; t++) { const k = G.teamColors[t]; if (Math.abs(k.r - c.r) + Math.abs(k.g - c.g) + Math.abs(k.b - c.b) < 0.05) return t; }
    return -1;
  }

  // ---------------------------------------------------------------------------------------- menus api
  _menuApi() {
    const self = this;
    const api = (this.api = {
      version: VERSION,
      weapons: WEAPONS, weaponOrder: WEAPON_ORDER, specials: SPECIALS, specialOrder: SPECIAL_ORDER, sub: SUB.bomb, subs: SUBS, subOrder: SUB_ORDER, maps: MAPS, difficulties: DIFFICULTY,
      getSettings: () => ({ ...self.settings }),
      setSettings: (partial) => self._setSettings(partial),
      getProfile: () => {
        const p = self.profile;
        return { ...p, played: p.matches, xpToNext: PROGRESSION.xpForLevel(p.level) };
      },
      setProfileName: (n) => { self.profile.name = String(n || 'Player').slice(0, 16); saveJSON('inkwave.profile', self.profile); },
      // locker look ({ hair, skin, outfit, eyes, hat, brows, … } — indices into character-style.js tables)
      setProfileStyle: (st) => { self.profile.style = { ...(st || {}) }; saveJSON('inkwave.profile', self.profile); },
      getLoadout: () => ({ weapon: self.profile.weapon || 'shooter', sub: self._subFor(self.profile.weapon), special: self._specialFor(self.profile.weapon) }),
      setLoadout: ({ weapon, sub, special }) => {
        if (weapon !== undefined) {
          if (!WEAPONS[weapon]) return;
          self.profile.weapon = weapon;
        }
        if (sub !== undefined) self.profile.sub = SUBS[sub] ? sub : null;
        if (special !== undefined) self.profile.special = SPECIALS[special] ? special : null;
        saveJSON('inkwave.profile', self.profile);
        if (self.menus?.current === 'loadout' && weapon !== undefined) self.showcase.showLoadout(weapon, G.teamColors[0], self.profile.style);
        self._applyPracticeLoadout();   // in practice the new kit is in your hands straight away
      },
      startMatch: (o) => self.startMatch(o),
      // practice: solo on a random stage (no enemies, no clock); the loadout can be changed mid-session
      startPractice: (o) => self.startPractice(o),
      isPractice: () => self._inPractice(),
      practiceInfo: () => self._practiceInfo(),
      practiceReset: () => self.practiceReset(),
      practiceNewStage: () => self.startPractice(),
      quitPractice: () => self.quitToMenu('loadout'),
      // the clear-all-ink wave (offline practice, or the host of an online one): false when it can't go now
      practiceClearInk: () => self.practiceClearInk(),
      // online Practice (the host): another stage without going back to the lobby / back to the lobby for everyone
      practiceSwapStage: (map, time) => !!(self._inPractice() && self._roomPractice() && G.net?.isHost && G.net.practiceSwap?.({ map, time })),
      practiceEnd: () => { if (self._inPractice() && self._roomPractice() && G.net?.isHost) { G.netm?.sendEnd(); self.netMatchEnd(); } },
      leaveRoom: () => self.quitToMenu('online'),
      resumeMatch: () => self.resume(),
      // online results: the host can take the room back to the lobby without waiting out the timer
      netBackToLobby: () => { if (G.netm && G.net?.isHost && self.match?.state === 'results') { clearTimeout(self._netEndT); G.netm.sendEnd(); self.netMatchEnd(); } },
      quitMatch: () => self.quitToMenu(),
      rematch: () => self.startMatch(self.lastMatchOpts || {}),
      toMainMenu: () => self.quitToMenu(),
      onScreenChange: (s) => self._onScreen(s),
      playSound: (n) => { G.audio?.init?.(); G.audio?.play(n); },
      cuePreview: () => { G.audio?.init?.(); G.cues?.preview?.(); },   // sfx-loud: the Cues slider plays a cue at its new level
    });
    return api;
  }

  // the loadout's sub: the one picked in the loadout, else the weapon's own default
  _subFor(weapon) { return (SUBS[this.profile.sub] && this.profile.sub) || (WEAPONS[weapon || 'shooter'] || WEAPONS.shooter).sub || 'bomb'; }
  // the loadout's special: the one picked in the loadout, else the weapon's own
  _specialFor(weapon) { return (SPECIALS[this.profile.special] && this.profile.special) || (WEAPONS[weapon || 'shooter'] || WEAPONS.shooter).special || 'slam'; }

  _setSettings(partial) {
    Object.assign(this.settings, partial);
    saveJSON('inkwave.settings', this.settings);
    if ('quality' in partial || 'shadows' in partial || 'bloom' in partial) this.R?.applySettings(this.settings);
    if ('fullscreen' in partial && window.inkwaveNative) window.inkwaveNative.setFullScreen(!!partial.fullscreen);
    if ('master' in partial || 'music' in partial || 'sfx' in partial || 'cues' in partial) this._applyAudioVolumes();
    if ('colorblind' in partial && G.mode !== 'match') this._setPalette(this._pickPalette());
  }
  _applyAudioVolumes() { G.audio?.setVolumes?.({ master: this.settings.master, music: this.settings.music, sfx: this.settings.sfx, cues: this.settings.cues ?? 1 }); }

  _onScreen(s) {
    // the loadout opened mid-practice sits over the live stage: tuck the HUD away while it's up
    if (G.mode === 'match' && this.hud) {
      const hide = s === 'loadout';
      if (hide !== !!this._hudTucked) { this._hudTucked = hide; this.hud.setVisible(!hide); }
    } else this._hudTucked = false;
    if (!this.showcase) return;
    if (s === 'loadout') this.showcase.showLoadout(this.profile.weapon || 'shooter', G.teamColors[0], this.profile.style);
    else if (s !== 'results') { if (this.showcase.mode === 'loadout') this.showcase.hide(); }
    if (G.mode === 'menu') {
      if (s === 'title' || s === 'main' || s === 'setup' || s === 'settings' || s === 'padsetup' || s === 'howto' || s === 'credits' || s === 'loadout' || s === 'locker' || s === 'online' || s === 'lobby') {
        if (this._musicTrack !== (s === 'title' ? 'title' : 'menu')) this._playMusic(s === 'title' ? 'title' : 'menu');
      }
    }
  }
  _playMusic(t) {
    this._musicTrack = t;
    try {
      G.music?.play(t, { fade: 1.2 });
      // asking for the track that's already current is a no-op — if it was left paused, un-pause it (unless we're paused)
      if (t && !this.match?.paused) G.music?.resume?.();
    } catch (e) { /* not initialised yet */ }
  }

  // ---------------------------------------------------------------------------------------- input routing
  _onKey(e, repeat) {
    // first gesture unlocks audio
    if (!this._audioOn) { this._audioOn = true; G.audio?.init?.(); this._applyAudioVolumes(); this._playMusic(this.menus?.current === 'title' || !this.menus ? 'title' : 'menu'); }
    if (G.mode === 'match' && this.match && !this.match.paused && !this.menus?.current) {
      if (e.code === 'Escape' || e.code === 'KeyP') { this.pause(); return true; }
      if (e.code === 'KeyL' && this.match.practice && !repeat) { this.openPracticeLoadout(); return true; }
      if (e.code === 'KeyK' && this.match.practice && !repeat) { this._clearInkKey(); return true; }   // (Practice: clear all ink)
      return false;
    }
    if (this.menus && this.menus.current) return this.menus.handleKey(e) || false;
    return false;
  }
  _onPointerUnlock() {
    // only a live round pauses on focus loss; intro / time's up / judge / results release the mouse on purpose.
    // Holding the map is never a reason to pause (some browsers/embeds steal focus on TAB): relock on the next click.
    if (this.match?.controller?.mapHeld || (this.rig?.mapK ?? 0) > 0) { this._relock = true; return; }
    if (G.mode === 'match' && this.match && !this.match.paused && this.match.state === 'playing' && !this.menus?.current) this.pause();
  }
  // pull the fog back while the view is overhead (the stage is ~150 m away up there), restore it exactly after
  _dioFog() {
    const f = G.scene?.fog, k = this.rig.mapK;
    if (!f || !f.isFog) return;
    if (k > 0) {
      if (!this._fog0) this._fog0 = { near: f.near, far: f.far };
      const e = k * k * (3 - 2 * k);
      f.near = this._fog0.near + 190 * e; f.far = this._fog0.far + 600 * e;
    } else if (this._fog0) { f.near = this._fog0.near; f.far = this._fog0.far; this._fog0 = null; }
  }


  // ---------------------------------------------------------------------------------------- events → HUD/audio
  _bindEvents() {
    const self = this;
    let lastHitSnd = 0, lastHurtSnd = 0;
    on('hit', ({ attacker, victim, damage, killed, weaponId }) => {
      if (!this.match || this.match.attract) return;
      if (attacker?.isLocal) {
        this.hud?.hitMarker(killed ? 'kill' : 'hit');
        if (weaponId !== 'eel' && G.time - lastHitSnd > 0.06) { lastHitSnd = G.time; G.audio?.play('hit_marker', { volume: 0.6 }); }
      }
    });
    on('damage', ({ victim, amount, attacker, source }) => {
      if (!this.match || this.match.attract || !victim.isLocal) return;
      let ang = null;
      if (attacker && attacker !== victim) {
        const v = this._dmgV || (this._dmgV = new THREE.Vector3());
        v.copy(attacker.pos); v.y += 1; v.project(G.camera);
        let dx = v.x, dy = -v.y;
        const behind = v.z > 1;
        if (behind) { dx = -dx; dy = -dy; }
        if (!behind && Math.abs(dx) < 1 && Math.abs(dy) < 1) ang = dx >= 0 ? 0 : Math.PI;   // attacker on screen: ink the nearer side edge, never over them
        else ang = Math.atan2(dy * innerHeight, dx * innerWidth);
      }
      this.hud?.damage(clamp(amount / 80, 0.15, 1), G.teamHex[victim.enemyTeam], ang);
      if (G.time - lastHurtSnd > 0.25) { lastHurtSnd = G.time; G.audio?.play('hurt', { volume: 0.7 }); }
      if (amount >= 40) this.rig.addShake(clamp((amount - 30) / 220, 0, 0.4));   // only heavy hits move the camera; chip damage reads through the HUD
    });
    // a squid dropping back into its own ink (dolphin-jump re-entry, hopping in from dry ground) gets a wet plunge;
    // transform dives already play squid_in
    const formT = new WeakMap();
    on('actor:form', ({ actor }) => formT.set(actor, G.time));
    on('actor:dive', ({ actor, speed }) => {
      if (!actor || !this.match || this.match.attract || G.time - (formT.get(actor) ?? -9) < 0.2) return;
      if (actor.isLocal || actor._nearCamera?.()) G.audio?.play('swim_splash', { pos: actor.isLocal ? undefined : actor.pos, volume: (actor.isLocal ? 0.5 : 0.32) * Math.min(1, 0.55 + (speed || 0) / 16) });
    });
    // online, humans-only stage: a player who left is gone from the match (Match.removeActor) — say so in the feed
    on('actor:removed', ({ actor }) => { if (this.match && !this.match.attract) this.hud?.feed({ text: `${actor.name} left the match`, color: G.teamHex[actor.team], kind: 'info' }); });
    on('splatted', ({ victim, attacker, cause }) => {
      if (!this.match || this.match.attract) return;
      this._addDeathMark(victim);
      const local = this.match.local;
      if (attacker?.isLocal) {
        G.audio?.play('splat_enemy', { volume: 0.9 });
        this.hud?.feed({ text: `You splatted ${victim.name}!`, color: G.teamHex[local.team], kind: 'kill' });
      } else if (victim.isLocal) {
        G.audio?.play('splatted_self');
        G.audio?.duck?.(0.45, 2.2);
        // the card shows what did it (hud.js splatCause): the attacker's main weapon, or the sub / special / the sea
        const ec = envCause(cause);   // [b5-stagehooks] a stage module's cause (the lava) reads like the sea
        const kf = cause === 'karp-fuse';   // [b5-karp] the Carp Blast: nobody did it (its ink is the other team's)
        const by = attacker ? attacker.name : cause === 'water' || ec || kf ? null : 'enemy ink';
        this.hud?.showSplatted({ by, byColor: attacker ? G.teamHex[attacker.team] : kf ? G.teamHex[victim.enemyTeam] : ec?.byColor || '#6fd0ff', respawn: PLAYER.respawnTime, attacker: attacker || null, cause });
        this.rig.mode = 'spectate';
        this.rig.spectate = { actor: attacker && attacker.alive ? attacker : null, pos: victim.pos.clone(), from: victim.pos.clone() };
        this.rig.lookAt.copy(victim.pos);
      } else if (victim.team === local?.team) {
        G.audio?.play('ally_splatted', { volume: 0.5 });
        this.hud?.feed({ text: `${victim.name} was splatted${attacker ? ' by ' + attacker.name : ''}`, color: G.teamHex[victim.enemyTeam], kind: 'death' });
      } else if (attacker && attacker.team === local?.team) {
        this.hud?.feed({ text: `${attacker.name} splatted ${victim.name}`, color: G.teamHex[attacker.team], kind: 'ally' });
      }
    });
    on('respawn', ({ actor }) => {
      if (!this.match || this.match.attract) return;
      if (actor.isLocal) {
        this.hud?.hideSplatted(); this.rig.follow(actor, true); this.rig.yaw = actor.yaw; this.rig.pitch = -0.12;
        // a Super Jump planned on the TAB map while splatted launches now (normal charge + flight)
        this.match.controller?.launchQueuedJump?.();
      }
    });
    on('special:ready', ({ actor }) => {
      if (actor.isLocal && !this.match?.attract) { G.audio?.play('special_ready'); }
    });
    on('special:use', ({ actor, id }) => {
      if (actor.isLocal && !this.match?.attract) this.hud?.banner('special', SPECIALS[id].name.toUpperCase() + '!');
    });
    on('shake', ({ amount, pos }) => { if (!this.match?.attract) this.rig.addShake(amount, pos); });
    on('recoil', ({ amount }) => { if (!this.match?.attract) this.rig.recoil(amount); });
    on('lowink', ({ actor }) => { if (actor.isLocal) this._lowInkFlash = 1.2; });
    // footsteps (character animation → 'actor:footstep'): surface-aware, only for actors near the camera
    on('actor:footstep', ({ actor, surface, pos, speed }) => {
      if (!actor || !actor.alive || actor.form === 'squid') return;
      const p = pos || actor.pos;
      if (!actor.isLocal && G.camera.position.distanceToSquared(p) > 18 * 18) return;
      const name = surface === 1 ? 'step_ink' : surface === 2 ? 'step_enemy' : 'step_dry';
      const vol = (actor.isLocal ? 0.7 : 0.45) * Math.min(1, 0.45 + (speed || actor.anim.speed || 0) / 8);
      G.audio?.play(name, { pos: actor.isLocal ? undefined : p, volume: vol });
    });
    on('match:oneminute', () => { this.hud?.banner('one_minute'); G.audio?.play('one_minute'); if (this.match?.mode !== 'boss') this._playMusic('battle_final'); });
    on('match:count', ({ n }) => { this.hud?.countdown(n); G.audio?.play('final_count'); });
    on('match:state', ({ state, match }) => {
      if (match.attract || match !== this.match) return;
      if (state === 'intro') this._intro();
      if (state === 'playing') {
        if (!match.practice) { this.hud?.banner('go'); G.audio?.play('go_horn'); }
        if (match.mode !== 'boss') this._playMusic('battle');   // boss mode: the boss audio director scores it by phase
        if (this.match.local) { this.rig.follow(this.match.local, true); }
      }
      if (state === 'finish') {
        const bossWon = match.mode === 'boss' && match.boss?.dead;   // the defeat already had its moment (boss:defeat)
        this.hud?.banner('timesup');
        if (!bossWon) G.audio?.play('times_up');
        if (match.mode !== 'boss') {
          // the final-minute recording is timed to ring out just past the horn; anything else stops here
          if (G.music?.fileTrack !== 'battle_final') G.music?.stop?.(0.4);
          this._musicTrack = null;
        }
        this.input.exitLock();
        if (match.boss) this._bossFinishCam(match.boss);
      }
      if (state === 'judge') this._judge();
    });
  }

  // ---------------------------------------------------------------------------------------- death markers
  // A squid-skull in the victim's ink where anyone (either team) was splatted, MATCH.deathMarkLife s, fading out at the
  // end. One fixed pool, reused (no per-frame allocation): the HUD draws the world-view and minimap marks from it
  // (positions filled in _updateHud), the TAB map diorama its own (G.deathMarks).
  _deathPool() {
    return this.deathMarks || (this.deathMarks = G.deathMarks = Array.from({ length: 12 }, () => (
      { on: false, id: 0, x: 0, y: 0, z: 0, team: 0, name: '', ally: false, local: false, t: 0, k: 0, sx: 0, sy: 0, sc: 1, vis: false, mx: 0, my: 0 })));
  }
  _addDeathMark(victim) {
    const pool = this._deathPool();
    let d = pool.find((o) => !o.on);
    if (!d) d = pool.reduce((o, b) => (b.t > o.t ? b : o));   // all showing: recycle the oldest
    const p = victim.pos;
    this._dmId = (this._dmId || 0) + 1;
    d.on = true; d.id = this._dmId; d.t = 0; d.k = 1; d.vis = false;
    d.x = p.x; d.y = Math.max(p.y, PLAYER.waterY + 0.1); d.z = p.z;   // lost at sea: on the water where they went in
    d.team = victim.team; d.name = victim.name || ''; d.local = !!victim.isLocal;
  }
  _ageDeathMarks(dt) {
    const life = MATCH.deathMarkLife ?? 5, fade = MATCH.deathMarkFade ?? 1.3;
    for (const d of this._deathPool()) {
      if (!d.on) continue;
      d.t += dt;
      if (d.t >= life) { d.on = false; continue; }
      d.k = d.t > life - fade ? (life - d.t) / fade : 1;
    }
  }
  _clearDeathMarks() { for (const d of this._deathPool()) d.on = false; }

  // ---------------------------------------------------------------------------------------- attract mode
  _startAttract() {
    if (this.match) this.match.dispose();
    this.rig.dioFlip = false;
    G.projectiles.clear(); G.subs.clear(); G.specials.clear(); G.fx.clear?.(); G.paint.clear(); this._clearDeathMarks();
    // (a humans-only stage — after an online match there — idles with nobody on it; ?devstage stands idle kids there
    // for the render audits)
    const m = (this.match = G.match = new Match({ attract: true, duration: 99999, difficulty: 'normal', CharacterClass: this.CharacterClass, rig: this.rig, input: this.input,
      noBots: mapNoBots(this.mapDef?.id), mannequins: DEV_STAGE }));
    m.setup(); m.start();
    for (const a of m.actors) { a.respawnTimer = 0; }
    this.attractT = 0; this.shotT = 0; this.shotIdx = 0;
    this._attractShot();
    this.hud?.setVisible(false);
  }
  _attractShot() {
    const shots = ['orbit', 'follow', 'orbit2', 'follow'];
    const s = shots[this.shotIdx++ % shots.length];
    this.shotT = s.startsWith('follow') ? 7 : 10;
    if (s === 'orbit') this.rig.orbit(new THREE.Vector3(0, 1, 0), 34, 17, 0.05, Math.random() * 6);
    else if (s === 'orbit2') this.rig.orbit(new THREE.Vector3(0, 2, -8), 18, 7, -0.07, Math.random() * 6);
    else {
      const alive = this.match.actors.filter((a) => a.alive);
      const a = alive[(Math.random() * alive.length) | 0];
      if (a) { this.rig.follow(a, true); this.rig.yaw = a.yaw; this.rig.pitch = -0.28; this._attractFollow = a; }
    }
  }
  _updateAttract(dt) {
    this.attractT += dt; this.shotT -= dt;
    if (this.menus?.current === 'title') { if (this.rig.mode !== 'orbit') this.rig.orbit(new THREE.Vector3(0, 1, 0), 34, 17, 0.05, 0); }
    else if (this.shotT <= 0) this._attractShot();
    if (this.rig.mode === 'follow' && this._attractFollow) {
      const a = this._attractFollow;
      if (!a.alive) this.shotT = Math.min(this.shotT, 0.5);
      this.rig.yaw = G.time > 0 ? this.rig.yaw + (((a.yaw - this.rig.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * (1 - Math.exp(-2 * dt)) : a.yaw;
    }
    const cov = G.paint.coverage();
    if (this.attractT > 110 || cov[0] + cov[1] > 0.72) {
      this._fade(1, 400).then(() => { this._setPalette(this._pickPalette()); this._startAttract(); this._fade(0, 600); });
      this.attractT = -999;
    }
  }

  // ---------------------------------------------------------------------------------------- match flow
  // lamps, signs, lit windows: follow the environment's night factor (0 day / golden … 1 dusk)
  _applyNight() {
    const k = G.env?.getSkyColors?.()?.night ?? 0;
    this.props?.setNight?.(k); this.decor?.setNight?.(k);
    // dusk: lanterns bright enough to bloom, and they pool warm light on the deck around them
    if (this.decor?.bulbMat) this.decor.bulbMat.emissiveIntensity *= 1 + 3.2 * k;
    for (const m of [this.levelMat, this.grateMat]) setLevelLamps(m, G.level, k);
  }

  async startMatch(o = {}) {
    const practice = !!o.practice;
    const opts = {
      mapId: o.mapId === 'sunset' ? 'tidewater' : (o.mapId || this.mapDef.id),
      time: o.mapId === 'sunset' ? 'dusk' : (o.time || this.time || 'day'),
      difficulty: o.difficulty || this.settings.difficulty,
      // Zone Control / Tower Command / Boss Battle from the stage select's MODE; practice is always turf
      mode: o.practice ? 'turf' : ['zones', 'tower', 'boss', 'bazookarp'].includes(o.mode) ? o.mode : 'turf',   // [b5-karp] (by name: the harness; the menus offer it only once listed)
    };
    opts.duration = opts.mode === 'zones' ? (o.duration || ZONES.duration) : opts.mode === 'tower' ? (o.duration || TOWER.duration) : opts.mode === 'bazookarp' ? (o.duration || BAZOOKARP.duration) : opts.mode === 'boss' ? (o.duration || BOSS_MODE.duration)   // [b5-karp]
      : Math.min(MATCH.maxDuration, o.duration || this.settings.matchLength || MATCH.defaultDuration);
    if (!practice) this.lastMatchOpts = opts;
    const tok = (this._startTok = (this._startTok || 0) + 1);   // (a later start / quit while this one builds wins)
    G.audio?.init?.();
    G.audio?.unduck?.(); G.audio?.pauseLoops?.(false);   // a new stage picked from the practice pause menu starts un-ducked, loops live
    this.input.requestLock();
    this.menus?.show(null);
    await this._fade(1, 350);
    if (tok !== this._startTok) return;
    G.music?.stop?.(0.3); this._musicTrack = null;
    // start buffering this round's match song and the final-minute song while the world loads
    G.music?.preload?.('battle'); if (!practice) G.music?.preload?.('battle_final');
    this.showcase.hide();
    if (this.match) this.match.dispose();
    G.projectiles.clear(); G.subs.clear(); G.specials.clear(); G.fx.clear?.(); G.paint.clear(); this._clearDeathMarks(); this.inkWipe?.clear(this);
    let map = MAPS.find((m) => m.id === opts.mapId) || MAPS[0];
    // offline never plays an online-only stage (the menus don't offer one; a stray ?autostart / api call falls back)
    if (!mapOfflineOk(map.id) && !DEV_STAGE) {
      console.warn(`[inkwave] ${map.name} is online only — offline match on ${OFFLINE_MAPS[0].name} instead`);
      this.menus?.toast?.(`${map.name} is online only`);
      map = OFFLINE_MAPS[0];
    }
    if (opts.mode === 'boss' && !mapBossOk(map.id)) opts.mode = 'turf';
    await this._buildWorld(map, opts.mode);   // no-op when this stage (+ mode variant) is already built
    if (tok !== this._startTok) return;
    // (a mock room's practice picks the look itself, like a real room: roomTheme)
    const theme = o.mockRoom ? roomTheme(map, opts.time) : mapTheme(map, opts.time);
    this.time = opts.time === 'dusk' || opts.time === 'sunset' ? 'dusk' : 'day';
    if (theme !== this.theme || G.env.lookStale) {   // (lookStale: a stage with its own look — layout.env — came or went)
      this.theme = theme;
      G.env.setTheme?.(theme);
      if (G.env.envMap) G.scene.environment = G.env.envMap;
      G.fx.setLighting?.(G.env.getSkyColors?.());
    }
    this._applyNight();   // after any stage rebuild too (new prop kit / decor)
    this.mapDef = map;
    this._setPalette(this._pickPalette());
    const m = (this.match = G.match = new Match({
      attract: false, practice, duration: opts.duration, mode: opts.mode, difficulty: opts.difficulty, weapon: this.profile.weapon || 'shooter', sub: this._subFor(this.profile.weapon), special: this._specialFor(this.profile.weapon),
      playerName: this.profile.name || 'Player', CharacterClass: this.CharacterClass, rig: this.rig, input: this.input,
      autopilot: params.has('autopilot'), style: this.profile.style || null, noBots: mapNoBots(map.id),   // (devstage: a solo walk)
      mockRoom: !!o.mockRoom,
    }));
    m.setup();
    await this._warmCharacters(m);
    if (tok !== this._startTok) { if (this.match === m) { m.dispose(); this.match = G.match = null; this._startAttract(); } return; }
    this.minimap.setViewerTeam(0);
    await this._warmStage();   // [b5-beta1] (the first frames' first-time work, behind the faded screen)
    if (tok !== this._startTok) { if (this.match === m) { m.dispose(); this.match = G.match = null; this._startAttract(); } return; }
    G.mode = 'match';
    this.hud?.setVisible(false);
    this.hudPrompt = null; this._hintT = 0; this._hints = {};
    this.hud?.setPractice?.(practice && o.mockRoom ? { online: true, code: G.net?.code } : practice);
    m.start();
    if (practice) {
      // no intro fly-over: straight in, special charged so it can be tried right away
      if (m.local) m.local.special = m.local.specialCost();
      this.hud?.setVisible(true);
    }
    this._fade(0, 500);
  }

  _inPractice() { return !!(this.match && this.match.practice && G.mode === 'match'); }
  // a room's Practice: 'net' (online), 'mock' (?netmock=1: a solo practice dressed as the room's), else null (offline)
  _roomPractice() { return !this._inPractice() ? null : G.netm ? 'net' : this.match.opts.mockRoom && G.net?.isMock ? 'mock' : null; }
  _practiceInfo() {
    if (!this._inPractice()) return null;
    const a = this.match.local, n = G.net, kind = this._roomPractice(), online = !!kind;
    const players = kind === 'net'
      ? this.match.actors.map((x) => ({ name: x.name, team: x.team, weapon: x.weaponId, bot: !!x.isBot, isSelf: !!x.isLocal, alive: x.alive, host: !x.isBot && x.owner === n?.hostId,
        ping: (n?.lobby?.players || []).find((p) => p.id === x.owner && !x.isBot)?.ping || 0 }))
      : kind === 'mock' ? (n.lobby?.players || []).map((p) => ({ name: p.name, team: p.team | 0, weapon: p.you ? a?.weaponId : p.weapon, bot: false, isSelf: !!p.you, alive: true, host: !!p.host, ping: p.ping || 0 })) : null;
    return { map: this.mapDef.name, mapId: this.mapDef.id, time: kind === 'net' ? G.netm.cfg.time : kind === 'mock' ? n.lobby?.live?.time : this.time, weapon: a?.weaponId, sub: a?.subId, special: a?.specialId,
      online, host: online ? !!n?.isHost : true, code: online ? n?.code : null, wiping: !!G.paint?.wiping, players };
  }
  // ?netmock=1: the mock room's Practice — your own practice on the room's stage, shown as the room's
  startMockPractice(live) {
    if (!G.net?.isMock || !live) return null;
    return this.startMatch({ mapId: live.map, time: live.time, practice: true, mockRoom: true });
  }

  // Practice: the clear-all-ink wave, from where you stand (the stage's centre while you're splatted). Offline it's just
  // here; online only the host starts one: its record (netmatch 'w') starts the same wave on every screen. One at a
  // time, with a breath between them.
  practiceClearInk() {
    const P = G.paint;
    if (!this._inPractice() || !P || P.wiping || this.match.state !== 'playing') return false;
    if (this._roomPractice() && !G.net?.isHost) return false;   // (a room's: the host's call)
    const now = performance.now();
    if (now < (this._wipeCdT || 0)) return false;
    const a = this.match.local, B = G.level.bounds;
    const at = a && a.alive ? a.pos : { x: (B.minX + B.maxX) / 2, z: (B.minZ + B.maxZ) / 2 };
    const r2 = (x) => Math.round(x * 100) / 100;   // (the record's precision: every screen sweeps by the same numbers)
    const W = P.startWipe({ k: P.wipeK + 1, cx: r2(at.x), cz: r2(at.z) });
    if (!W) return false;
    W.reach = r2(W.reach);
    W.dur = r2(clamp(W.reach / 42, 1.25, 2.0));   // ≈ 1.2–2 s to cross the stage, whatever its size
    const w = { k: W.k, cx: W.cx, cz: W.cz, dur: W.dur, reach: W.reach };
    G.netm?.recWipe(w);
    this.inkWipe.start(w, this);
    this._wipeCdT = now + (W.dur + 2.5) * 1000;
    return true;
  }
  // …on every other screen: the host's record (netmatch 'w'). A wave this screen already has (its own) is ignored.
  netWipe(w) {
    const W = G.paint?.startWipe(w);
    if (W) this.inkWipe.start({ k: W.k, cx: W.cx, cz: W.cz, dur: W.dur, reach: W.reach }, this);
  }
  _clearInkKey() {
    if (this.practiceClearInk()) return;
    const why = this._roomPractice() && !G.net?.isHost ? 'Only the host can clear the ink' : G.paint?.wiping ? null : 'Clear ink is recharging';
    if (why) this.menus?.toast?.(why, { icon: null });
  }

  // a random stage (a different one from the current, when there's a choice)
  startPractice(o = {}) {
    // (never an online-only stage; never a work-in-progress one unless asked for by id — the harness — [b5-stages])
    const pool = OFFLINE_MAPS.filter((m) => m.id !== this.mapDef?.id && mapListed(m.id));
    const map = (o.mapId && OFFLINE_MAPS.find((m) => m.id === o.mapId)) || pool[(Math.random() * pool.length) | 0] || OFFLINE_MAPS[0];
    return this.startMatch({ mapId: map.id, practice: true });
  }

  // practice: open the loadout screen straight from play (Esc on it drops you back in)
  openPracticeLoadout() {
    const m = this.match;
    if (!this._inPractice() || m.paused || m.state !== 'playing') return;
    this.input.exitLock();
    if (G.netm) { this.menus?.show('loadout', { under: ['pause'], quick: true }); return; }   // online: the session carries on underneath
    m.paused = true;
    this.menus?.show('loadout', { under: ['pause'], quick: true });
    G.audio?.duck?.(0.5, 99);
    G.audio?.pauseLoops?.(true);
    G.music?.pause?.();
  }

  // equip the profile's loadout on the practising player (called whenever the loadout changes)
  _applyPracticeLoadout() {
    if (!this._inPractice()) return;
    const a = this.match.local;
    if (!a) return;
    const w = this.profile.weapon || 'shooter', sub = this._subFor(w), sp = this._specialFor(w);
    if (a.weaponId !== w || a.specialId !== sp) {
      G.specials.end(a, 'swap');
      a.specialActive = null;
      if (a.weaponId !== w) a.setWeapon(w);
      a.setSpecial(sp);
      a.special = a.specialCost();
    }
    if (a.subId !== sub) a.setSub(sub);
    a.ink = PLAYER.inkMax;
    // online: everyone sees the new kit in your hands (its record rides your timeline), and the room's lobby keeps it
    if (G.netm) { G.netm.recLoadout(a); G.net?.setMe?.({ weapon: w, sub: this.profile.sub || null, special: this.profile.special || null }); }
  }

  // practice: wipe the stage clean and drop back in at spawn with full ink and special
  practiceReset() {
    if (!this._inPractice() || G.netm) return;   // (offline only: online, the host's clear-ink wave)
    const a = this.match.local;
    G.projectiles.clear(); G.subs.clear(); G.specials.clear(); G.fx.clear?.(); G.paint.clear(); this._clearDeathMarks(); this.inkWipe?.clear(this);
    if (!a) return;
    this.match.pods?.reset();
    a.respawn();
    a.special = a.specialCost();
    a.stats.turf = 0; a.stats.splats = 0; a.stats.deaths = 0; a.stats.specials = 0; a.stats.assists = 0;
  }

  // ---- online (src/net/session.js drives these) -----------------------------------------------------------------
  // Build the host's match: same stage / time / palette / roster on every client; the intro starts on netMatchGo.
  async startNetMatch(cfg, nm) {
    G.audio?.init?.();
    this.fadeEl?.querySelector('.iw-swapcard')?.remove();
    this.menus?.show(null);
    await this._fade(1, 350);
    G.music?.stop?.(0.3); this._musicTrack = null;
    this.showcase.hide();
    await this._netStage(cfg, nm);
    // hold on the stage (not black) while the others finish loading
    this._fade(0, 450);
  }
  // the room's stage, look, palette and roster → the match (a match start, a Practice stage swap)
  async _netStage(cfg, nm) {
    if (this.match) this.match.dispose();
    G.projectiles.clear(); G.subs.clear(); G.specials.clear(); G.fx.clear?.(); G.paint.clear(); this._clearDeathMarks(); this.inkWipe?.clear(this);
    const map = MAPS.find((m) => m.id === cfg.map) || MAPS[0];
    const gone = () => !!G.net && G.net.match !== nm;   // (the room ended / moved on while this stage was building)
    await this._buildWorld(map, cfg.mode);   // no-op when this stage (+ mode variant) is already built
    if (gone()) return null;
    // (a room picks the look itself: day / golden hour / sunset — 'dusk' from older clients is sunset)
    const theme = roomTheme(map, cfg.time);
    this.time = cfg.time === 'dusk' || cfg.time === 'sunset' ? 'dusk' : 'day';
    if (theme !== this.theme || G.env.lookStale) {   // (lookStale: a stage with its own look — layout.env — came or went)
      this.theme = theme;
      G.env.setTheme?.(theme);
      if (G.env.envMap) G.scene.environment = G.env.envMap;
      G.fx.setLighting?.(G.env.getSkyColors?.());
    }
    this._applyNight();
    this.mapDef = map;
    this._setPalette(this.settings.colorblind ? COLORBLIND_PALETTE : TEAM_PALETTES[cfg.palette] || TEAM_PALETTES[0]);
    const m = (this.match = G.match = new Match({
      attract: false, duration: cfg.duration, difficulty: cfg.difficulty, mode: cfg.mode, practice: !!cfg.practice, CharacterClass: this.CharacterClass, rig: this.rig, input: this.input,
      roster: cfg.roster, myId: G.net.myId, host: G.net.isHost, autopilot: params.has('autopilot'),
      karpCoin: cfg.karpCoin,   // [b5-karp] the host's hidden coin
    }));
    m.setup();
    await this._warmCharacters(m);   // before 'ready': nobody starts until every shader a squidkid can use is compiled
    if (gone()) { if (this.match === m) { m.dispose(); this.match = G.match = null; this._startAttract(); } return null; }
    nm.bind(m);
    this.lastMatchOpts = null;
    this.minimap.setViewerTeam(m.local ? m.local.team : 0);
    await this._warmStage();   // [b5-beta1] (the first frames' first-time work, behind the faded screen)
    if (gone()) { if (this.match === m) { m.dispose(); this.match = G.match = null; this._startAttract(); } return null; }
    G.mode = 'match';
    this.hud?.setVisible(false);
    this.hud?.setPractice?.(cfg.practice ? { online: true, code: G.net?.code } : false);
    this.hudPrompt = null; this._hintT = 0; this._hints = {};
    if (m.local) { this.rig.follow(m.local, true); this.rig.yaw = m.local.team === 0 ? 0 : Math.PI; }
    this.rig.dioFlip = !!(m.local && m.local.team === 1);
    return m;
  }
  // Practice, everyone: the host moved the session to another stage (net/session.js practiceSwap) — a quick card over
  // the screen while it builds, then straight back in at your team's pad with your loadout. A swap that arrives while
  // one is still building wins (the later stage is built after the earlier one: _buildWorld is serialised).
  async practiceSwapStage(cfg, nm) {
    const tok = (this._swapTok = (this._swapTok || 0) + 1);
    const card = this.menus?.stageSwapCard?.({ mapId: cfg.map, time: cfg.time, by: (G.net?.lobby?.players || []).find((p) => p.host)?.name });
    if (card && this.fadeEl) { this.fadeEl.querySelector('.iw-swapcard')?.remove(); this.fadeEl.appendChild(card); }
    if (this.menus?.current === 'pause' || this.menus?.current === 'loadout') this.menus.show(null);   // (everyone heads there now)
    G.audio?.play?.('ui_confirm');
    await this._fade(1, 300);
    if (tok !== this._swapTok || G.net?.match !== nm) return;
    const t0 = performance.now();
    const m = await this._netStage(cfg, nm);
    if (!m || tok !== this._swapTok || G.net?.match !== nm) return;
    m.start();                                   // (Practice: straight to playing)
    if (m.local) m.local.special = m.local.specialCost();
    this.hud?.setVisible(true);
    this.input.requestLock();
    const left = 900 - (performance.now() - t0);   // (the card stays up long enough to be read)
    if (left > 0) await new Promise((r) => setTimeout(r, left));
    if (tok !== this._swapTok) return;
    await this._fade(0, 450);
    card?.remove();
  }
  // [b5-beta1] Everything a match's first frames would do for the first time, done now, while the screen is still faded
  // out (startMatch / _netStage, just before the match is shown; the beta's issue log had 300–520 ms frames at the start of
  // Turf War on six stages, 2 s on Bluestone, 4.9 s on Gulper Aquarium): the stage modules' deferred work (Bluestone's era
  // bases and programs ran from an idle callback in the intro), the world objects the match's kits build on first use (the
  // Sponge Mitts' fists and sponge: kits/registry.js warmKits), the minimap's first full draw, every program the scene
  // draws (hidden objects included: compile walks them all) and the paint atlas's, compiled in parallel, and one frame
  // drawn with nothing culled — every mesh's geometry and textures uploaded, the shadow map, the post stack with the
  // screen FX pass forced on (it is only switched on once something shows: its program was compiled as the intro ended).
  // Programs are compiled FOR THE TARGET THEY DRAW INTO (review 1): three.js keys a program on the bound render target's
  // output (no target: the screen's sRGB + tone mapping; a target: linear, untouched) — the scene draws into the
  // composer's HDR target, the paint into its atlas; with nothing bound every compile here built a variant the game never
  // used and the real one still compiled in play (character.js warmAll binds the composer's target the same way).
  // tools/botlab/first-frames.cjs measures it (programs compiled in the first frames: none).
  async _warmStage() {
    const r = G.renderer, sc = G.scene, cam = G.camera, t0 = performance.now();
    const step = (what, fn) => { try { return fn(); } catch (e) { console.warn('[inkwave] warm ' + what, e); return null; } };
    step('minimap', () => this.minimap?.update(0, true));
    step('stage', () => G.stageWorld?.warm());
    // the mode's own looks (the tower and its path, the zones' markings, Bazookarp's shell, weirs and Gates) were built at
    // the intro's 'match:state' (m.start, after this) and compiled in its first frame (69 ms on Bluestone's Tower Command):
    // built now — each skips its build at the intro for the match it already has
    const m0 = this.match;
    if (m0 && !m0.attract) {
      if (m0.tower) step('tower fx', () => this.towerFx?.build(m0));
      if (m0.zones) step('zone marks', () => this.zoneMarks?.build(m0));
      if (m0.karp) step('karp fx', () => this.karpFx?.build(m0));
    }
    // what the match's kits, shots, subs and screen effects build on first use: made now (into the scene, hidden, or as
    // stand-ins compiled beside it and kept: their programs stay cached) — and their own passes' compiles (thenables)
    const actors = this.match?.actors || [], extra = [];
    const take = (what, fn) => { const out = step(what, fn); if (Array.isArray(out)) extra.push(...out); };
    take('kits', () => warmKits(actors));
    take('shots', () => G.projectiles?.warm?.(actors));
    take('subs', () => G.subs?.warm?.(actors));
    take('specials', () => G.specials?.warm?.(actors));
    take('screen fx', () => this.screenfx?.warm?.());
    const rt0 = r.getRenderTarget(), jobs = extra.filter((o) => o && typeof o.then === 'function');
    const stand = new THREE.Group(); for (const o of extra) if (o && o.isObject3D) stand.add(o);
    try {
      r.setRenderTarget(this.R.composer?.readBuffer || null);
      jobs.push(r.compileAsync(sc, cam));
      if (stand.children.length) jobs.push(r.compileAsync(stand, cam, sc));   // (lit by the stage: the scene's lights)
    } catch (e) { console.warn('[inkwave] warm compile', e); }
    finally { r.setRenderTarget(rt0); }
    jobs.push(step('paint', () => G.paint?.warm?.()));
    for (const j of jobs) { try { await j; } catch (e) { /* (a context without the parallel-compile extension: compiled on first use) */ } }
    stand.clear();   // (the stand-ins go; their materials are never disposed, so the programs stay in three.js's cache)
    const culled = [], fx = this.screenfx?.pass, fxOn = fx ? fx.enabled : false;
    const posts = (this.R.postPasses || []).map((p) => [p, p.enabled]);   // (and the passes after it: the Drainbow's grey wave)
    sc.traverse((o) => { if (o.frustumCulled && (o.isMesh || o.isPoints || o.isLine || o.isSprite)) { o.frustumCulled = false; culled.push(o); } });
    try { if (fx) fx.enabled = true; for (const [p] of posts) p.enabled = true; r.shadowMap.needsUpdate = true; this.R.render(); }
    catch (e) { console.warn('[inkwave] warm render', e); }
    finally { if (fx) fx.enabled = fxOn; for (const [p, on] of posts) p.enabled = on; for (const o of culled) o.frustumCulled = true; }
    this.warmMs = Math.round(performance.now() - t0);
    this.gpuDrainMs = await this._gpuDrain();   // [b5-bluestone]
  }
  // [b5-bluestone] acceptance review 1: the GPU work queued behind the faded screen (this warm's frame, a new time of day's
  // cloud bakes, env maps and looks: eras.js _warmClouds) finished BEFORE the fade lifts — gl.finish() returns at once in
  // Chromium, so the first visible frames paid for it (a 166–850 ms frame as the fade lifted). A fence, polled once a frame
  // (the main thread stays free), then one more black frame; never longer than maxMs.
  async _gpuDrain(maxMs = 2000) {
    const gl = G.renderer?.getContext?.();
    if (!gl || typeof gl.fenceSync !== 'function' || gl.isContextLost?.()) return 0;
    const t0 = performance.now(), tick = () => new Promise((r) => { const id = setTimeout(r, 50); requestAnimationFrame(() => { clearTimeout(id); r(); }); });
    let s = null;
    try { s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); } catch (e) { return 0; }
    if (!s) return 0;
    try {
      while (performance.now() - t0 < maxMs && !gl.isContextLost()) { await tick(); if (gl.getSyncParameter(s, gl.SYNC_STATUS) === gl.SIGNALED) break; }
    } finally { gl.deleteSync(s); }
    await tick();
    return Math.round(performance.now() - t0);
  }

  // Compile every shader variant a squidkid can use this match (all detail tiers, their cross-fades, squid form,
  // weapons) and build every kid's tier meshes while the screen is still faded out, so none of it lands mid-match.
  // Programs are shared, so after the first kid of each weapon the rest are a few ms each.
  async _warmCharacters(m) {
    const jobs = m.actors.map((a) => a.character?.warmAll ? Promise.resolve(a.character.warmAll()).catch((e) => console.warn('[inkwave] warm', e)) : null).filter(Boolean);
    // ([b5-beta1] the boss's programs for the composer's target, as the kids' are: with no target bound they were the
    // screen's variant, never used — review 1, issue 1)
    const inTarget = (o) => { const r = G.renderer, rt0 = r.getRenderTarget(); try { r.setRenderTarget(this.R.composer?.readBuffer || null); return r.compileAsync(o, G.camera, G.scene); } finally { r.setRenderTarget(rt0); } };
    if (m.boss) jobs.push(Promise.resolve(m.boss.model.ready).then(() => Promise.all(m.boss.warm().map(inTarget))).catch((e) => console.warn('[inkwave] boss warm', e)));
    if (jobs.length) await Promise.race([Promise.all(jobs), new Promise((r) => setTimeout(r, 8000))]);   // never hang a load
  }
  netMatchGo() {
    const m = this.match;
    if (!m || m.state !== 'init') return;
    this.input.requestLock();
    m.start();
    if (m.practice) {
      // online Practice: no intro, no clock — straight in, special charged so it can be tried right away
      if (m.local) m.local.special = m.local.specialCost();
      this.hud?.setVisible(true);
      this._fade(0, 300);
    }
  }
  // results done → everyone back in the room's lobby
  async netMatchEnd() {
    if (this._netEnding) return;
    this._netEnding = true;
    clearTimeout(this._netEndT);
    try {
      this.input.exitLock();
      this.menus?.show(null);
      await this._fade(1, 350);
      this.hud?.setVisible(false);
      this.hud?.hideSplatted?.();
      this.showcase.hide();
      G.mode = 'menu';
      this._startTok = (this._startTok || 0) + 1;
      G.net?.endMatch();
      this.inkWipe?.clear(this);
      this.hud?.setPractice?.(false);
      this._swapTok = (this._swapTok || 0) + 1;
      this.fadeEl?.querySelector('.iw-swapcard')?.remove();
      this._startAttract();
      this.menus?.show(this.menus?.hasScreen?.('lobby') === false ? 'main' : 'lobby');
      this._playMusic('menu');
      G.audio?.unduck?.();
      G.audio?.pauseLoops?.(false);
      this._fade(0, 500);
    } finally { this._netEnding = false; }
  }
  // the room went away mid-match (connection lost): back to the menus with the reason
  netMatchAborted(reason) {
    this.quitToMenu().then(() => { if (reason) this.menus?.toast?.(reason); });
  }

  _intro() {
    if (this.match.boss) { this._bossIntro(this.match.boss); return; }
    const L = G.level;
    const local = this.match.local;
    const team = local ? local.team : 0, pad = L.spawnPads[team];
    const sgn = team === 0 ? 1 : -1;     // the layout is a 180° mirror: Bravo's shot is Alpha's rotated about the centre
    // sweep from high over the enemy base down behind the player (a stage can open on its own hero shot instead)
    const I = L.layout?.intro;
    const from = I ? new THREE.Vector3(I.from[0] * sgn, I.from[1], I.from[2] * sgn) : new THREE.Vector3(18 * sgn, 26, 30 * sgn);
    const to = new THREE.Vector3(pad.x, pad.y + 2.6, pad.z - (I?.toBack ?? 5.2) * sgn);
    const lookFrom = I ? new THREE.Vector3(I.lookFrom[0] * sgn, I.lookFrom[1], I.lookFrom[2] * sgn) : new THREE.Vector3(0, 0, 10 * sgn), lookTo = new THREE.Vector3(pad.x, pad.y + 1.6, pad.z + 6 * sgn);
    this.rig.cinematic(from, to, lookFrom, lookTo, 3.6, () => {});
    this.rig.yaw = team === 0 ? 0 : Math.PI; this.rig.pitch = -0.12;
    this.rig.dioFlip = team === 1;
    G.audio?.play('ready');
    setTimeout(() => { if (this.match?.state === 'intro') this.hud?.banner('ready'); }, 1700);
    setTimeout(() => { if (this.match?.state === 'intro') this.hud?.setVisible(true); }, 3000);
    this._playMusic(null);
  }

  pause() {
    if (!this.match || this.match.attract || this.match.paused) return;
    // only a live round (or its intro) can pause — never on top of time's up / judge / results
    if (this.match.state !== 'playing' && this.match.state !== 'intro') return;
    if (G.netm) {   // online: the match carries on underneath the menu
      this.input.exitLock();
      if (this.match.controller) this.match.controller.enabled = false;
      this.menus?.show('pause');
      return;
    }
    this.match.paused = true;
    this.input.exitLock();
    this.menus?.show('pause');
    G.audio?.duck?.(0.5, 99);
    G.audio?.pauseLoops?.(true);   // charge hums, rolls, machinery: silent while the match is frozen
    G.music?.pause?.(); // a recording holds its place so the final-minute song stays in step with the clock
  }
  resume() {
    if (!this.match) return;
    this.menus?.show(null);
    this.match.paused = false;
    if (this.match.controller) this.match.controller.enabled = true;
    this.input.requestLock();
    G.audio?.unduck?.();
    G.audio?.pauseLoops?.(false);
    G.music?.resume?.();
  }
  async quitToMenu(screen = 'main') {
    clearTimeout(this._netEndT);
    this._swapTok = (this._swapTok || 0) + 1;
    this._startTok = (this._startTok || 0) + 1;
    this.inkWipe?.clear(this);
    this.fadeEl?.querySelector('.iw-swapcard')?.remove();   // (a stage swap cut short)
    if (G.net && G.net.state !== 'offline' && G.net.state !== 'error') G.net.leave();
    this.input.exitLock();
    this.menus?.show(null);
    await this._fade(1, 350);
    this.hud?.setVisible(false);
    this.hud?.hideSplatted?.();
    this.showcase.hide();
    G.mode = 'menu';
    this._setPalette(this._pickPalette());
    this._startAttract();
    this.hud?.setPractice?.(false);
    this.menus?.show(screen);
    this._playMusic('menu');
    G.audio?.unduck?.();
    G.audio?.pauseLoops?.(false);
    this._fade(0, 500);
  }

  // Boss Battle intro: sweep in over the arena as HULLBREAKER bursts out of its home ground (boss time 1.8 s), hold on the
  // roar while the title card plays, then swing back down behind the squad's pad for GO. Chained on the rig's own
  // clock (not timers), so it stays in step with the boss under freeze/step audits.
  _bossIntro(b) {
    const pad = G.level.spawnPads[0], B = b.pos, fy = b.yaw;
    const fx = Math.sin(fy), fz = Math.cos(fy), sx = fz, sz = -fx;       // its forward (toward the squad) and a side
    const reveal = new THREE.Vector3(B.x + fx * 15 + sx * 5, B.y + 4.6, B.z + fz * 15 + sz * 5);
    const push = new THREE.Vector3(B.x + fx * 12 + sx * 3.2, B.y + 3.4, B.z + fz * 12 + sz * 3.2);
    const behind = new THREE.Vector3(pad.x, pad.y + 2.6, pad.z - 5.2);
    const chest = new THREE.Vector3(B.x, B.y + 2.6, B.z), head = new THREE.Vector3(B.x, B.y + 3.4, B.z);
    const high = new THREE.Vector3(pad.x + 6, pad.y + 17, pad.z + 4), mid = new THREE.Vector3((pad.x + B.x) / 2, 0, (pad.z + B.z) / 2);
    const m = this.match;
    this.rig.cinematic(high, reveal, mid, chest, 1.9, () => {
      if (this.match !== m || m.state !== 'intro') return;
      this.rig.cinematic(reveal, push, chest, head, 3.0, () => {
        if (this.match !== m || m.state !== 'intro') return;
        this.rig.cinematic(push, behind, head, new THREE.Vector3(pad.x, pad.y + 1.6, pad.z + 6), 2.1, () => {});
      });
    });
    this.rig.yaw = 0; this.rig.pitch = -0.12; this.rig.dioFlip = false;
    G.audio?.play('ready');
    setTimeout(() => { if (this.match === m && m.state === 'intro') this.hud?.banner('ready'); }, 5300);
    setTimeout(() => { if (this.match === m && m.state === 'intro') this.hud?.setVisible(true); }, 5600);
    this._playMusic(null);
  }
  // round over: circle the boss (sinking, or roaring over a squad that ran out of time)
  _bossFinishCam(b) {
    const c = new THREE.Vector3(b.pos.x, b.pos.y + 2.2, b.pos.z), cam = G.camera.position;
    this.rig.orbit(c, 15, 5.5, 0.09, Math.atan2(cam.x - c.x, cam.z - c.z));
  }
  // Boss Battle results: no turf judge — straight to VICTORY / DEFEAT with the fight's numbers
  async _bossResults() {
    const m = this.match, R = m.result, bo = R.boss || {};
    this.hud?.hideSplatted?.();
    await new Promise((r) => setTimeout(r, 400));
    if (this.match !== m) return;
    const won = !!bo.win, cov = R.coverage || G.paint.coverage();
    m.setState('results');
    this.hud?.setVisible(false);
    const local = m.local, p = this.profile;
    const turf = Math.round(local.stats.turf), dmg = Math.round(local.stats.bossDmg || 0);
    const gained = Math.round((won ? PROGRESSION.xpWin : PROGRESSION.xpLose) + turf * PROGRESSION.xpPerTurfPoint + local.stats.splats * PROGRESSION.xpPerSplat + dmg * 0.04);
    const before = { level: p.level, xp: p.xp, toNext: PROGRESSION.xpForLevel(p.level) };
    p.xp += gained; p.matches++; if (won) p.wins++; p.totalTurf += turf;
    while (p.xp >= PROGRESSION.xpForLevel(p.level)) { p.xp -= PROGRESSION.xpForLevel(p.level); p.level++; }
    saveJSON('inkwave.profile', p);
    const data = {
      mode: 'boss', win: won, percents: [cov[0] * 100, cov[1] * 100], colors: [G.teamHex[0], G.teamHex[1]], teamNames: this.palette.names || TEAM_NAMES,
      boss: { name: bo.name, defeated: won, time: bo.time, hpLeft: bo.maxHp ? bo.hp / bo.maxHp : 0, phase: bo.phase, maxHp: bo.maxHp },
      players: m.actors.map((a) => ({ name: a.name, team: 0, weapon: a.weaponId, turf: Math.round(a.stats.turf), damage: Math.round(a.stats.bossDmg || 0), weakHits: a.stats.weakHits || 0, splats: a.stats.splats, deaths: a.stats.deaths, isSelf: a.isLocal, bot: !!a.isBot })),
      xp: { gained, levelBefore: before.level, levelAfter: p.level, xpBefore: before.xp, xpAfter: p.xp, xpToNextBefore: before.toNext, xpToNextAfter: PROGRESSION.xpForLevel(p.level) },
      mapName: this.mapDef.name,
    };
    // the squad's top four (by damage) on the podium
    const top = [...m.actors].sort((a1, a2) => (a2.stats.bossDmg || 0) - (a1.stats.bossDmg || 0)).slice(0, 4);
    this.showcase.showResults(0, won, G.teamColors[0], top.map((a) => ({ weapon: a.weaponId, style: a.character.style || { hair: a.slot % 4, skin: (a.slot * 3) % 4 }, name: a.name })));
    if (G.netm) data.online = true;
    this.menus?.showResults(data);
    this.menus?.show('results');
    G.audio?.play(won ? 'victory_fanfare' : 'defeat_jingle');
    if (G.netm && G.net.isHost) this._netEndT = setTimeout(() => { G.netm?.sendEnd(); this.netMatchEnd(); }, 12000);
  }

  async _judge() {
    const m = this.match;
    if (m.result?.mode === 'boss') return this._bossResults();
    this.hud?.hideSplatted?.();
    this.rig.overview();
    this.hud?.setVisible(true);
    const cov = m.result.coverage;
    // Zone Control: the final counts (the scores) and each team's leftover penalty (shown apart, like the HUD's "+N"), winner and how it was won
    let zr = null;
    if (m.mode === 'zones' && m.zones && m.result.mode === 'zones') {
      const zs = m.zones.state();
      zr = { counts: [...zs.count], penalty: zs.penalty.map((p) => Math.max(0, Math.ceil(p - 1e-6))), winner: m.result.winner, reason: m.result.reason || 'time', overtime: !!m.result.overtime, overtimeT: zs.overtimeT };
    }
    // Tower Command: each team's score (100 → 0 at the enemy goal), how far it got, winner and how it was won
    let tr = null;
    if (m.mode === 'tower' && m.tower && m.result.mode === 'tower') {
      const R = m.result;
      tr = { counts: [...R.counts], best: [...R.best], len: [...R.len], winner: R.winner, reason: R.reason || 'time', overtime: !!R.overtime, overtimeT: m.tower.overtimeT };
    }
    // [b5-karp] Bazookarp: the counts (100 → 0 at the enemy Gate), how far each got, winner and how it was won
    let kr = null;
    if (m.mode === 'bazookarp' && m.karp && m.result.mode === 'bazookarp') {
      const R = m.result;
      kr = { counts: [...R.counts], best: [...R.best], len: [...R.len], winner: R.winner, reason: R.reason || 'time', overtime: !!R.overtime, coin: R.coin };
    }
    const judgeP = kr ? this.hud?.judge({ mode: 'bazookarp', colors: [G.teamHex[0], G.teamHex[1]], names: this.palette.names || TEAM_NAMES, counts: kr.counts, winner: kr.winner, reason: kr.reason, overtime: kr.overtime })
      : tr
      ? this.hud?.judge({ mode: 'tower', colors: [G.teamHex[0], G.teamHex[1]], names: this.palette.names || TEAM_NAMES, counts: tr.counts, best: tr.best, len: tr.len, winner: tr.winner, reason: tr.reason, overtime: tr.overtime })
      : zr
      ? this.hud?.judge({ mode: 'zones', colors: [G.teamHex[0], G.teamHex[1]], names: this.palette.names || TEAM_NAMES, counts: zr.counts, penalty: zr.penalty, winner: zr.winner, reason: zr.reason, overtime: zr.overtime, percents: [cov[0] * 100, cov[1] * 100] })
      : this.hud?.judge({ colors: [G.teamHex[0], G.teamHex[1]], percents: [cov[0] * 100, cov[1] * 100], names: this.palette.names || TEAM_NAMES });
    await (judgeP || new Promise((r) => setTimeout(r, 4000)));
    const myTeam = m.local ? m.local.team : 0;
    const won = m.result.winner === myTeam;
    m.setState('results');
    this.hud?.setVisible(false);
    // profile / XP
    const local = m.local;
    const p = this.profile;
    const turf = Math.round(local.stats.turf);
    const assistXp = Math.round((local.stats.assists || 0) * (PROGRESSION.xpPerAssist || 0));   // (assists: src/game/assists.js)
    let gained = Math.round((won ? PROGRESSION.xpWin : PROGRESSION.xpLose) + turf * PROGRESSION.xpPerTurfPoint + local.stats.splats * PROGRESSION.xpPerSplat) + assistXp;
    let xpParts = null;
    if (zr) {
      // Zone Control: less per point of turf (a 5 min match), extra for ink laid on the live zone, a knockout bonus
      const ZX = PROGRESSION.zones || { turfScale: 0.6, xpPerZoneTurfPoint: 1, xpKnockout: 300 };
      const zoneTurf = Math.round(local.stats.zoneTurf || 0);
      xpParts = [[won ? 'WIN BONUS' : 'MATCH', won ? PROGRESSION.xpWin : PROGRESSION.xpLose], ['TURF', Math.round(turf * PROGRESSION.xpPerTurfPoint * ZX.turfScale)],
        ['ZONE INK', Math.round(zoneTurf * ZX.xpPerZoneTurfPoint)], ['SPLATS', Math.round(local.stats.splats * PROGRESSION.xpPerSplat)], ['ASSISTS', assistXp], ['KNOCKOUT', won && zr.reason === 'knockout' ? ZX.xpKnockout : 0]].filter(([, v], i) => i < 2 || v > 0);
      gained = xpParts.reduce((a, [, v]) => a + v, 0);
    }
    if (tr) {
      // Tower Command: less per point of turf (a 5 min match), extra for time riding the tower, a knockout bonus
      const TX = PROGRESSION.tower || { turfScale: 0.6, xpPerRideSecond: 6, xpKnockout: 300 };
      const ride = Math.round(local.stats.towerRide || 0);
      xpParts = [[won ? 'WIN BONUS' : 'MATCH', won ? PROGRESSION.xpWin : PROGRESSION.xpLose], ['TURF', Math.round(turf * PROGRESSION.xpPerTurfPoint * TX.turfScale)],
        ['TOWER RIDE', Math.round(ride * TX.xpPerRideSecond)], ['SPLATS', Math.round(local.stats.splats * PROGRESSION.xpPerSplat)], ['ASSISTS', assistXp], ['KNOCKOUT', won && tr.reason === 'knockout' ? TX.xpKnockout : 0]].filter(([, v], i) => i < 2 || v > 0);
      gained = xpParts.reduce((a, [, v]) => a + v, 0);
    }
    if (kr) {   // [b5-karp] less per point of turf (a 5 min match), per metre carried, per shell burst, a knockout bonus
      const KX = PROGRESSION.bazookarp || { turfScale: 0.6, xpPerCarryM: 3, xpPerPop: 60, xpKnockout: 300 };
      xpParts = [[won ? 'WIN BONUS' : 'MATCH', won ? PROGRESSION.xpWin : PROGRESSION.xpLose], ['TURF', Math.round(turf * PROGRESSION.xpPerTurfPoint * KX.turfScale)],
        ['CARRIED', Math.round((local.stats.karpM || 0) * KX.xpPerCarryM)], ['SHELL POPS', Math.round((local.stats.karpPops || 0) * KX.xpPerPop)], ['SPLATS', Math.round(local.stats.splats * PROGRESSION.xpPerSplat)], ['ASSISTS', assistXp],
        ['KNOCKOUT', won && kr.reason === 'knockout' ? KX.xpKnockout : 0]].filter(([, v], i) => i < 2 || v > 0);
      gained = xpParts.reduce((a, [, v]) => a + v, 0);
    }
    const before = { level: p.level, xp: p.xp, toNext: PROGRESSION.xpForLevel(p.level) };
    p.xp += gained; p.matches++; if (won) p.wins++; p.totalTurf += turf;
    while (p.xp >= PROGRESSION.xpForLevel(p.level)) { p.xp -= PROGRESSION.xpForLevel(p.level); p.level++; }
    saveJSON('inkwave.profile', p);
    const data = {
      win: won, percents: [cov[0] * 100, cov[1] * 100], colors: [G.teamHex[0], G.teamHex[1]], teamNames: this.palette.names || TEAM_NAMES,
      players: m.actors.map((a) => ({ name: a.name, team: a.team, weapon: a.weaponId, turf: Math.round(a.stats.turf), splats: a.stats.splats, assists: a.stats.assists || 0, deaths: a.stats.deaths, isSelf: a.isLocal, bot: !!a.isBot, ...(zr ? { zoneTurf: Math.round(a.stats.zoneTurf || 0) } : {}), ...(tr ? { towerRide: Math.round(a.stats.towerRide || 0) } : {}), ...(kr ? { karpM: Math.round(a.stats.karpM || 0), karpPops: a.stats.karpPops || 0 } : {}) })),   // [b5-karp]
      xp: { gained, levelBefore: before.level, levelAfter: p.level, xpBefore: before.xp, xpAfter: p.xp, xpToNextBefore: before.toNext, xpToNextAfter: PROGRESSION.xpForLevel(p.level), ...(xpParts ? { parts: xpParts } : {}) },
      mapName: this.mapDef.name,
      ...(zr ? { mode: 'zones', zones: zr } : {}),
      ...(tr ? { mode: 'tower', tower: tr } : {}),
      ...(kr ? { mode: 'bazookarp', karp: { ...kr, overtimeT: m.karp.overtimeT } } : {}),   // [b5-karp] [karp-face] (menus.js: its own results — CARRY IT HOME, CARRIED / POPS)
    };
    // your team on the podium
    const team = m.actors.filter((a) => a.team === myTeam);
    this.showcase.showResults(myTeam, won, G.teamColors[myTeam], team.map((a) => ({ weapon: a.weaponId, style: a.character.style || { hair: a.slot % 4, skin: (a.slot * 3) % 4 }, name: a.name })));
    if (G.netm) data.online = true;   // the results screen builds its online variant (back-to-room countdown) from this
    this.menus?.showResults(data);
    this.menus?.show('results');
    G.audio?.play(won ? 'victory_fanfare' : 'defeat_jingle');
    setTimeout(() => this._playMusic(won ? 'results_win' : 'results_lose'), 2600);
    // online: the host brings the room back to the lobby once everyone has seen the results
    if (G.netm) {
      if (G.net.isHost) this._netEndT = setTimeout(() => { G.netm?.sendEnd(); this.netMatchEnd(); }, 12000);
    }
  }

  _fade(to, ms) {
    return new Promise((r) => {
      const el = this.fadeEl;
      if (!el) return r();
      el.style.transition = `opacity ${ms}ms ease`;
      el.style.opacity = String(to);
      el.style.pointerEvents = to > 0.5 ? 'all' : 'none';
      setTimeout(r, ms + 20);
    });
  }

  // ---------------------------------------------------------------------------------------- loop
  // ts is the rAF (vsync) timestamp: stepping the sim by vsync-to-vsync intervals instead of callback times keeps motion
  // even on 120 Hz displays. settings.fpsCap (0 = display rate) skips vsyncs so frames land on a steady cadence.
  _loop(ts) {
    requestAnimationFrame((t) => this._loop(t));
    this._trackVsync(ts);
    const cap = this.settings.fpsCap || 0;
    if (cap && ts !== undefined && this._lastTs !== undefined && ts - this._lastTs < 1000 / cap - 2) return;
    this._lastTs = ts;
    this.timer.update(ts); let dt = Math.max(0, this.timer.getDelta());
    if (this.frozen || this._building) return;
    this.fpsAcc += dt; this.fpsN++;
    if (this.fpsAcc > 0.5) { this.fps = Math.round(this.fpsN / this.fpsAcc); this.fpsAcc = 0; this.fpsN = 0; }
    this._dynRes(dt);
    dt = Math.min(dt, 1 / 24);
    this._frame(dt);
  }

  // Display refresh estimate: 10th percentile of raw rAF intervals (rAF fires every vsync while frames keep up, and
  // keeps doing so under an fps cap because capped frames are skipped here, not in the browser).
  _trackVsync(ts) {
    if (ts === undefined) return;
    const v = this._vs || (this._vs = { last: ts, buf: [], ms: 1000 / 60 });
    const d = ts - v.last; v.last = ts;
    if (d > 2 && d < 50) v.buf.push(d);
    if (v.buf.length >= 90) {
      v.buf.sort((a, b) => a - b);
      // timestamp jitter makes the raw percentile read a little short (7.8 ms on a 120 Hz panel): snap to a real rate
      const hz = 1000 / v.buf[9];
      v.ms = 1000 / REFRESH_RATES.reduce((best, r) => (Math.abs(r - hz) < Math.abs(best - hz) ? r : best));
      v.buf.length = 0;
    }
  }
  // the frame interval (ms) we pace and size the render for: the display's refresh, or the user's cap if that is lower
  _frameTarget() {
    const cap = this.settings.fpsCap || 0;
    return Math.max(this._vs?.ms || 1000 / 60, cap ? 1000 / cap : 0);
  }

  // hold the frame target: when a 4 s window of a live round averages over ~112% of it (frames missing vsync, which
  // on a 120 Hz display reads as 8/16 ms judder), drop render density one notch. Stepping back up needs 12 s locked
  // at the target and happens at most twice, so the image never pumps between sizes (re-sizing every couple of
  // seconds read as flicker).
  _dynRes(dt) {
    if (dt <= 0 || dt > 0.25) return;
    const d = this._dyn || (this._dyn = { acc: 0, n: 0, t: 0, fast: 0, ups: 0 });
    d.acc += dt; d.n++; d.t += dt;
    if (d.t < 4) return;
    const avg = d.acc / d.n;
    d.acc = 0; d.n = 0; d.t = 0;
    const m = this.match;
    if (this.settings.quality === 'ultra' || document.hidden || !m || m.attract || m.state !== 'playing') { d.fast = 0; return; }
    const s = this.R.dynScale || 1, tgt = this._frameTarget() / 1000;
    if (avg > tgt * 1.12 && s > this.R.dynFloor() + 0.01) { this.R.setDynamicScale(s - 0.125); d.fast = 0; }
    else if (avg < tgt * 1.04 && s < 1 && d.ups < 2) { if (++d.fast >= 3) { this.R.setDynamicScale(s + 0.125); d.fast = 0; d.ups++; } }
    else d.fast = 0;
  }

  _frame(dt) {
    const tA = performance.now();
    issueLog.bots(dt);
    G.renderer.info.reset();
    G.time += dt;
    this.input.pollPad();
    this._padMenus();
    G.net?.update?.(dt);
    const m = this.match;
    // the online lobby / hub stand in their own full-frame set (showcase): the attract match behind them is neither
    // simulated nor drawn while it's covered — it resumes exactly where it was when the set fades away
    const setUp = !!this.showcase?.fullFrame;
    if (m && !(setUp && m.attract)) {
      m.updateController(dt);
      const sub = dt > 1 / 45 ? 2 : 1; // substep physics on slow frames
      for (let i = 0; i < sub; i++) m.update(dt / sub);
      if (!m.paused) { G.projectiles.update(dt); G.subs.update(dt); G.specials.update(dt); this.towerFx?.update(dt); if (m.karp) { G.karpGun?.tick(dt); m.karp.lateUpdate(); this.karpFx?.update(dt); } }   // [b5-karp] (the carrier's gauge guard after the specials too)
      if (m.attract) this._updateAttract(dt);
      else if (m.state === 'playing' && m.local?.alive && this.rig.mode !== 'follow' && this.rig.mode !== 'path') this.rig.follow(m.local, true);
    }
    if (!m || !m.paused) G.fx.update(dt, G.camera);
    if (!m || !m.paused) this.fxHooks?.update?.(dt);
    if (m && !m.paused && !m.attract) this._ageDeathMarks(dt);
    this.screenfx?.update?.(dt, this);
    // the TAB map (also while splatted, planning a Super Jump): lift the splatted desaturation + ink flood off the stage
    // so the ink and the pins read
    // (fully gone well before the map is fully open: the flood's drips draw at any alpha above zero)
    const fxU = this.screenfx?.U, mk = this.rig.mapK || 0;
    if (fxU && mk > 0 && fxU.uDesat && fxU.uFlood) {
      const e = Math.min(1, mk / 0.8), k = 1 - e * e * (3 - 2 * e);
      fxU.uDesat.value *= k; fxU.uFlood.value.w = k > 0.02 ? fxU.uFlood.value.w * k : 0;
    }
    G.env.update?.(dt, G.camera);
    this.decor.update(dt);
    this.props?.update?.(dt, G.time);
    // map diorama: held map key during live play (or while waiting to respawn) swoops the view overhead — but not while
    // aiming a Vortex Strike (that uses the flat stage map)
    const strikeAiming = !!(m?.local?.specialActive && m.local.specialActive.id === 'strike' && m.local.specialActive.aiming);
    this.rig.setMap?.(!!(m && !m.attract && !m.paused && m.state === 'playing' && m.controller?.mapHeld && !this.menus?.current && !strikeAiming));
    this.rig.update(dt);
    this._dioFog();
    if (this.props?.overhead?.length) for (const mesh of this.props.overhead) mesh.visible = this.rig.mapK < 0.35;
    this.diorama?.update(dt, this.rig.mapK);
    // local player camera-dependent aim must use this frame's camera
    if (m && m.controller && m.state === 'playing') m.controller.computeAim?.();
    // bomb arc preview
    const loc = m?.local;
    const orbReady = !!(loc && loc.specialActive && ((loc.specialActive.id === 'booyah' && loc.specialActive.charge >= 1) || (loc.specialActive.showArc && !loc.specialActive.thrown)));   // (showArc: a held special thrown on click — Surf N' Turf)
    G.projectiles.updateArc(loc, !!(loc && loc.alive && (loc.weaponRunner.aimingSub || orbReady) && m.state === 'playing' && !m.paused));
    const tB = performance.now();
    // paint → atlas, shader uniforms
    G.paint.flush(dt);
    this.inkWipe?.update(dt, this);   // (after the flush: this frame's sweep and its cleared cells)
    this.levelMat.userData.uniforms.uTime.value = G.time;
    // see-through window toward the local player
    {
      const lu = this.levelMat.userData.uniforms;
      const on = !!(m && !m.attract && loc && loc.alive && this.rig.mode === 'follow' && this.rig.target === loc && (this.rig.mapK ?? 0) < 0.3);
      lu.uSeeOn.value = damp(lu.uSeeOn.value, on ? 1 : 0, 10, dt);
      lu.uSeeA.value.copy(G.camera.position);
      if (loc) lu.uSeeB.value.set(loc.pos.x, loc.pos.y + (loc.form === 'squid' ? 0.4 : 1.0), loc.pos.z);
      if (this.grateMat) { const gu = this.grateMat.userData.uniforms; gu.uSeeOn.value = lu.uSeeOn.value; gu.uSeeA.value.copy(lu.uSeeA.value); gu.uSeeB.value.copy(lu.uSeeB.value); }
    }
    if (this.grateMat) this.grateMat.userData.uniforms.uTime.value = G.time;
    // swimmers' wakes in the ink surface
    if (this.swimWake && (!m || !m.paused)) this.swimWake.update(dt, this.levelMat.userData.uniforms, G.camera.position);
    // music self-heal: a live, unpaused round never sits in silence because a recording was left paused
    if (m && !m.paused && !m.attract && G.mode === 'match' && (this._musicHealT = (this._musicHealT || 0) + dt) > 1) {
      this._musicHealT = 0;
      const ct = G.music?.current;
      if (ct && ct.el && ct.el.paused && !ct.stopped && !ct.el.ended && (m.state === 'playing' || m.state === 'intro')) G.music.resume();
    }
    this.showcase.update(dt);
    this._updateLocalLoops(dt);
    this._updateAmbience(dt);
    // audio listener
    if (G.audio?.setListener) {
      const cam = this.rig.gameCam || G.camera;   // the player's ears stay with the player while the map is up
      G.audio.setListener(cam.position, cam.getWorldDirection(this._lf || (this._lf = new THREE.Vector3())), cam.up);
    }
    // sfx-cues: every sub / special's positional loops and warnings follow the world (src/audio/cues.js)
    G.cues?.update(dt, { quiet: setUp });
    // post uniforms (low-hp vignette)
    const g = this.R.grade.uniforms;
    const hpK = loc && m && !m.attract && loc.alive ? clamp(1 - loc.hp / 55, 0, 1) : 0;
    g.uHurt.value = damp(g.uHurt.value, hpK * 0.8, 6, dt);
    if (loc) g.uHurtColor.value.copy(G.teamColors[loc.enemyTeam]);
    // shadows: every frame (half-rate updates made moving shadows — your own, right under the crosshair — judder);
    // only the low preset halves it
    const sm = G.renderer.shadowMap;
    sm.autoUpdate = false;
    this._frameN = (this._frameN || 0) + 1;
    if (this.settings.quality !== 'low' || (this._frameN & 1)) sm.needsUpdate = true;
    if (!this._skipRender) {
      if (!setUp) this.R.render();
      if (this.showcase.mode) sm.needsUpdate = true;
      this.showcase.render();
    }
    const tC = performance.now();
    const ps = this.perf || (this.perf = { sim: 0, render: 0, calls: 0, tris: 0 });
    ps.sim += (tB - tA - ps.sim) * 0.05; ps.render += (tC - tB - ps.render) * 0.05;
    ps.calls = G.renderer.info.render.calls; ps.tris = G.renderer.info.render.triangles;
    // HUD
    if (m && !m.attract && this.hud && (m.state === 'playing' || m.state === 'intro' || m.state === 'finish')) this._updateHud(dt);
    this.menus?.update?.(dt);
    this.input.endFrame();
    issueLog.frame(performance.now() - tA);
  }

  // continuous sounds tied to the local player's state (swim gurgle, wall climb, enemy-ink sizzle)
  // harbour soundscape: continuous sea wash + occasional gull cries out over the water
  _updateAmbience(dt) {
    if (!this._audioOn || !G.audio?.loop) return;
    if (!this._amb || !this._amb.playing) this._amb = G.audio.loop('harbor_ambience', { volume: this._ambV ?? 0.55 });   // sfx-cues: (back if the engine ever had to drop it)
    // in the lobby's alley the harbour is only a distant wash (and no gulls overhead)
    const inSet = !!this.showcase?.fullFrame;
    this._ambV = damp(this._ambV ?? 0.55, inSet ? 0.12 : 0.55, 2, dt);
    this._amb.set?.({ volume: this._ambV });
    if (inSet) return;
    this._gullT = (this._gullT ?? 4) - dt;
    if (this._gullT <= 0) {
      this._gullT = 7 + Math.random() * 12;
      const B = G.level.bounds, a = Math.random() * Math.PI * 2;
      const p = this._gullP || (this._gullP = new THREE.Vector3());
      p.set(Math.cos(a) * (B.maxX + 25), 12 + Math.random() * 8, Math.sin(a) * (B.maxZ + 20));
      G.audio.play('gull', { pos: p, volume: 0.6 + Math.random() * 0.4, pitch: 0.9 + Math.random() * 0.25 });
    }
    // marina: rigging ringing against the masts in the gusts, and now and then a ship's horn out in the channel
    if (G.level?.layout?.id === 'halyard') {
      const p = this._ambP || (this._ambP = new THREE.Vector3());
      this._gustT = (this._gustT ?? 2) - dt;
      if (this._gustT <= 0) { this._gustT = 2.5 + Math.random() * 4; this._clinks = 2 + ((Math.random() * 4) | 0); this._clinkT = 0; }
      if (this._clinks > 0 && (this._clinkT -= dt) <= 0) {
        this._clinks--; this._clinkT = 0.12 + Math.random() * 0.45;
        const s = Math.random() < 0.5 ? -1 : 1;
        p.set(s * (27 + Math.random() * 14), 8 + Math.random() * 4, (Math.random() * 2 - 1) * 40);
        G.audio.play('halyard_clink', { pos: p, volume: 0.5 + Math.random() * 0.5, pitch: 0.85 + Math.random() * 0.35 });
      }
      this._hornT = (this._hornT ?? 28 + Math.random() * 10) - dt;
      if (this._hornT <= 0) {
        this._hornT = 55 + Math.random() * 30;
        p.set((Math.random() < 0.5 ? -1 : 1) * 95, 8, (Math.random() * 2 - 1) * 70);
        G.audio.play('ferry_horn', { pos: p, volume: 0.8 });
      }
    }
  }

  _updateLocalLoops(dt) {
    const m = this.match, a = m && !m.attract && !m.paused ? m.local : null;
    const L = this._loops || (this._loops = {});
    const want = (name, on, vol, pitch = 1) => {
      if (on && !L[name]) L[name] = G.audio?.loop?.(name, { volume: 0 });
      const h = L[name];
      if (!h) return;
      h._v = damp(h._v || 0, on ? vol : 0, on ? 10 : 7, dt);
      h.set({ volume: h._v, pitch });
      if (!on && h._v < 0.01) { h.stop(0.05); L[name] = null; }
    };
    const alive = !!(a && a.alive);
    const hs = alive ? Math.hypot(a.vel.x, a.vel.z) : 0;
    want('swim', alive && a.anim.form === 'swim' && hs > 0.5, Math.min(0.6, hs / 11.8 * 0.6 + 0.08), 0.6 + Math.min(1, hs / 11.8));
    want('climb', alive && a.anim.form === 'climb', 0.5, alive ? 0.6 + Math.min(1, Math.abs(a.vel.y) / 7.5) : 1);
    want('enemy_ink_sizzle', alive && a.grounded && a.groundTeam === 2, 0.45, 1.0);
  }

  _padMenus() {
    const inp = this.input;
    if (!inp.pad || inp.padCapture) return;   // (Controller setup listening for raw input: the pad isn't menu input)
    const pp = inp.padPressed;
    if (this.menus?.current) {
      const nav = (d) => this.menus.nav?.(d);
      if (pp.has(12)) nav('up'); if (pp.has(13)) nav('down'); if (pp.has(14)) nav('left'); if (pp.has(15)) nav('right');
      if (pp.has(0)) nav('accept'); if (pp.has(1)) nav('back'); if (pp.has(2)) nav('alt');   // X: locker shuffle etc.
      if (pp.has(4)) nav('tab_prev'); if (pp.has(5)) nav('tab_next');
      if (pp.has(3)) nav('alt');
      // left stick as d-pad with repeat
      const ly = inp.padAxis(1), lx = inp.padAxis(0);
      this._stickT = (this._stickT || 0) - 1 / 60;
      if (this._stickT <= 0) {
        if (ly < -0.6) { nav('up'); this._stickT = 0.22; } else if (ly > 0.6) { nav('down'); this._stickT = 0.22; }
        else if (lx < -0.6) { nav('left'); this._stickT = 0.22; } else if (lx > 0.6) { nav('right'); this._stickT = 0.22; }
      }
      if (pp.has(9) && this.menus.current === 'pause') this.resume();
    } else if (G.mode === 'match' && pp.has(9)) this.pause();
    else if (G.mode === 'match' && pp.has(8) && this.match?.practice) this.openPracticeLoadout();
  }

  _updateHud(dt) {
    const m = this.match, a = m.local, cam = G.camera;
    this.minimap.update(dt);
    const w = a.weapon;
    // crosshair spread = the weapon's live cone (first-shot accurate, blooms with sustained fire / in the air)
    const vHalf = (G.camera.fov * Math.PI) / 360;
    const coneDeg = a.weaponRunner.spread ?? (w.kind === 'shooter' ? 5.5 : w.kind === 'blaster' ? 1.2 : 0);
    const spread = w.kind === 'roller' ? 28 : w.kind === 'brush' ? 22 : Math.min(90, (Math.tan((coneDeg * Math.PI) / 180) / Math.tan(vHalf)) * (innerHeight / 2));
    const players = [];
    const t = { x: 0, y: 0 };
    for (const o of m.actors) {
      if (!o.alive) continue;
      // enemies show on the map only while something reveals them to your team (game/reveal.js: located, standing in
      // your ink, hurt by your ink and not in their own …); the ring marks the located ones
      const why = o.team !== a.team ? revealedTo(o, a.team) : null;
      if (o.team !== a.team && !why) continue;
      const tracked = why === 'located';
      this.minimap.toCanvas(o.pos.x, o.pos.z, t);
      players.push({ x: t.x / this.minimap.w, y: t.y / this.minimap.h, team: o.team, isSelf: o.isLocal, yaw: -o.yaw + (this.minimap.flip ? Math.PI : 0), alive: o.alive, color: G.teamHex[o.team], tracked });
    }
    // ally markers (allies only: a tracked enemy wears its ring of arrows in the world instead, and no name — the user,
    // 2026-10-02: "dont show their name"; game/statusFx.js)
    const markers = [];
    const v = this._mv || (this._mv = new THREE.Vector3());
    const W = innerWidth, H = innerHeight;
    for (const o of m.actors) {
      if (o.isLocal || o.team !== a.team || !o.alive) continue;
      if (o.character.getHeadPosition && o.form !== 'squid') { o.character.getHeadPosition(v); v.y += 0.45; }
      else { if (o.visualPos) o.visualPos(v); else v.copy(o.pos); v.y += o.form === 'squid' ? 1.0 : 1.9; }
      { const s = o.specialActive; if (s && s.kind === 'booyah' && s.ball && !s.thrown) v.y = Math.max(v.y, s.ball.position.y + s.halo.scale.y + 0.15); }   // [b5-zipcheer] a Cheer Orb held up: the tag over the ball, not on it
      v.project(cam);
      const behind = v.z > 1;
      let x = (v.x * 0.5 + 0.5) * W, y = (-v.y * 0.5 + 0.5) * H;
      const onScreen = !behind && x > 20 && x < W - 20 && y > 20 && y < H - 20;
      let angle = 0;
      if (!onScreen) {
        let dx = x - W / 2, dy = y - H / 2;
        if (behind) { dx = -dx; dy = -dy; }
        angle = Math.atan2(dy, dx);
        const k = Math.min((W / 2 - 40) / Math.max(1e-3, Math.abs(Math.cos(angle))), (H / 2 - 40) / Math.max(1e-3, Math.abs(Math.sin(angle))));
        x = W / 2 + Math.cos(angle) * k; y = H / 2 + Math.sin(angle) * k;
      }
      markers.push({ x, y, name: o.name, color: G.teamHex[o.team], onScreen, angle, dist: o.pos.distanceTo(a.pos) });
    }
    // contextual prompts (light tutorial)
    this._hintT += dt;
    let prompt = null;
    const inkF = a.ink / PLAYER.inkMax;
    const kitTip = m.state === 'playing' && a.alive && !m.attract ? SUB_KITS[a.sub?.kind]?.prompt?.(a, dt) || null : null;   // [b5-sub-dash]
    if (m.state === 'playing' && a.alive) {
      if (m.controller?.mapHeld) prompt = null;   // the map diorama carries its own super-jump hints
      else if (a.superJumpState) prompt = null;
      else if (this._lowInkFlash > 0) { this._lowInkFlash -= dt; prompt = 'Low ink! Hold SHIFT in your ink to refill'; }
      else if (kitTip) prompt = kitTip;   // [b5-sub-glide] / [b5-sub-dash] the own kit sub's hint (the Glide Bomb: hold to cook; the Dash Pellet's first-time tip; the Chain Bobber's first throw) — [b5-int3] one call a frame
      else if (a.specialReady() && (this._hints.specialT = (this._hints.specialT || 0) + dt) > 2) prompt = `Special ready! Press F`;
      else if (inkF < 0.25 && a.form !== 'squid') prompt = 'Hold SHIFT to swim in your ink and refill';
      else if (m.tower?.homing && m.tower.owner === a.team && (this._hints.homeT = (this._hints.homeT || 0) + dt) < 4) prompt = 'Your tower rolls home by itself on your half — go defend it!';
      else if (m.karp && (prompt = m.karp.prompt(a))) { /* [b5-karp] the Bazookarp's tutorial line */ }
      else if (m.duration - m.time < 8 && !this._hints.shot) prompt = m.zones ? 'Ink the zone and hold it to count down!' : m.tower ? 'Ink the tower\'s side, swim up onto it and ride it into enemy territory!' : 'Paint the ground — most turf wins!';
      if (!a.specialReady()) this._hints.specialT = 0;
      if (a.intent.fire) this._hints.shot = true;
    }
    if (m.practice && m.state === 'playing' && a.alive && this._hintT < 7) {
      prompt = !G.netm ? 'Practice · L to change loadout · K to clear the ink · ESC for the practice menu'
        : G.net?.isHost ? 'Practice · L loadout · K clear all ink · ESC to swap stage or end' : 'Practice · L to change loadout · ESC for the menu';
    }
    const strikeAim = !!(a.specialActive && a.specialActive.id === 'strike' && a.specialActive.aiming);
    // "Yeah!" cheers → screen positions over the cheering player (anyone on screen)
    const cheers = [];
    for (const c of G.specials.cheers) {
      const o = c.a;
      v.set(o.pos.x, o.pos.y + (o.smoothY || 0) + 2.25, o.pos.z).project(cam);
      if (v.z > 1 || Math.abs(v.x) > 1.1 || Math.abs(v.y) > 1.1) continue;
      cheers.push({ x: (v.x * 0.5 + 0.5) * W, y: (-v.y * 0.5 + 0.5) * H, k: c.t / 1.1, color: G.teamHex[o.team] });
    }
    // death markers: screen spot (floating a little over where they fell), size by camera distance, minimap spot —
    // written into the pooled records the HUD reads (no per-frame garbage)
    const deaths = this._deathPool();
    for (const d of deaths) {
      if (!d.on) continue;
      d.ally = d.team === a.team;
      v.set(d.x, d.y + 0.95, d.z);
      const dist = v.distanceTo(cam.position);
      v.project(cam);
      d.vis = v.z < 1 && Math.abs(v.x) < 1.08 && Math.abs(v.y) < 1.08;
      d.sx = (v.x * 0.5 + 0.5) * W; d.sy = (-v.y * 0.5 + 0.5) * H;
      d.sc = clamp(1.12 - dist / 60, 0.56, 1);
      this.minimap.toCanvas(d.x, d.z, t); d.mx = t.x / this.minimap.w; d.my = t.y / this.minimap.h;
    }
    // [b5-subs] a kit sub's own prompt (the Chain Bobber's: first throw, the teammate cue) — under the low-ink flash
    // ([b5-int3] the other kits only: the own sub's prompt is kitTip above, asked once a frame with dt)
    if (m.state === 'playing' && a.alive && !(this._lowInkFlash > 0)) for (const k in SUB_KITS) { if (k === a.sub?.kind) continue; const kp = SUB_KITS[k].prompt?.(a); if (kp) { prompt = kp; break; } }
    const stP = m.stage && a.alive ? m.stage.prompt(a) : null;   // [b5-stagehooks] a stage module's prompt (a pipe mouth …)
    if (a.specialActive && m.state === 'playing' && a.alive) prompt = G.specials.prompt(a) || prompt;
    else if (stP) prompt = stP;   // [b5-stagehooks]
    // ([b5-zipcheer] a teammate charging a Cheer Orb: the big bottom-middle cheer prompt is src/ui/hud-cheer.js's)
    if (!prompt && !a.specialActive && m.state === 'playing') prompt = G.bubbleChain?.prompt(a, true) || null;   // [b5-sprules] a shared Bubble Guard: pass it on, a teammate close by (sp-bubble.js; the last word: every other hint comes first — a stage module's too — and none while a teammate charges a Cheer Orb)
    const frame = {
      time: m.practice ? null : m.time,
      teams: a.team === 1 ? m.teamSummary().reverse() : m.teamSummary(),   // HUD: [your team, theirs]
      ink: a.ink / PLAYER.inkMax, inkLow: a.ink < 18 || (this._lowInkFlash > 0), subCost: a.specialActive?.kind === 'barrage' ? 0 : (a.sub || SUB.bomb).inkCost / PLAYER.inkMax, subKind: (a.specialActive?.kind === 'barrage' ? a.specialActive.bomb : a.sub || SUB.bomb).kind,
      poisoned: a.status.poison > 0, tracked: a.status.track > 0,
      special: a.specialActive ? G.specials.remaining(a) : a.specialFrac(), specialReady: a.specialReady(), specialActive: !!a.specialActive, specialId: a.carry ? 'karp' : a.specialId,   // [b5-karp] (the carp on the gauge)
      hp: a.hp / PLAYER.hp,
      weapon: a.weaponId, charge: a.weaponRunner.charge, mainLocked: !!a.weaponRunner.mainLocked,   // ([b5-sub-glide] the reticle dims)
      twin: w.kind === 'twins' ? { planted: !!a.weaponRunner.turret, rolls: a.weaponRunner.rollsLeft() } : null,
      crosshair: { spread, onTarget: m.controller?.onTarget ? 'enemy' : null, inRange: m.controller ? m.controller.inRange !== false : true },
      // corner minimap follows the setting; the TAB map (needed for super jumps) is always available
      map: (this.settings.minimap !== false || strikeAim) ? { canvas: this.minimap.canvas, expanded: strikeAim, strike: strikeAim, players } : null,
      markers,
      cheers,
      deaths,
      // a Super Jump planned on the TAB map while splatted ({ kind, target, name } | null): shown on the splat screen
      jumpQueue: !a.alive ? m.controller?.jumpQueue || null : null,
      prompt,
      fps: this.settings.showFps ? this.fps : undefined,
      // Zone Control: counts / penalties / the operational objective (HUD counters, objective chip, banners)
      zones: m.zones ? { ...m.zones.state(), viewer: a.team } : undefined,
      // Tower Command: position / control / riders / checkpoints / scores (HUD meter, tower pointer, banners)
      tower: m.tower ? { ...m.tower.state(), viewer: a.team, onTower: !!(m.tower.riderList && m.tower.riderList.includes(a)) } : undefined,
      karp: m.karp ? { ...m.karp.state(), viewer: a.team, carrying: m.karp.holder === a } : undefined,   // [b5-karp]
      stage: m.stage ? m.stage.hud(a) : undefined,   // [b5-stagehooks] { <module key>: its own HUD state, noReticle }
    };
    this.hud.update(dt, frame);
  }
}

const game = new Game();
game.boot().catch((e) => {
  console.error(e);
  const el = document.getElementById('boot-error');
  if (el) { el.textContent = 'Something went wrong while loading: ' + e.message; el.style.display = 'block'; }
});
