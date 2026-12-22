// fix round A6.7: is a stage's level drawn exactly as before? Run on two trees with one MAP and compare the hashes: the
// level material's compiled shader sources, and one frame of the level mesh alone (every other mesh hidden: water, clouds,
// flags and lights move between two boots, so whole sweep shots of one tree differ from run to run) from two fixed cameras,
// the shader's clock at 0, no paint, drawn straight to an 8-bit target.
//   MAP=halyard MODE=turf PAGE=<this file> tools/botlab/run.sh tools/botlab/page.cjs
(async () => {
  const THREE = await import('three'), g = window.__inkwave, G = window.__G, L = G.level, r = g.R.renderer || G.renderer, scene = G.scene || g.R.scene, out = [];
  const { DEFAULT_SETTINGS } = await import('./src/config.js'); Object.assign(g.settings, DEFAULT_SETTINGS); g.R.applySettings(g.settings);
  const hash = (a) => { let h = 2166136261; for (let i = 0; i < a.length; i++) { h ^= typeof a === 'string' ? a.charCodeAt(i) : a[i]; h = Math.imul(h, 16777619); } return (h >>> 0).toString(16); };
  for (const a of g.match.actors) a.bot = null; G.projectiles?.clear(); g.debug.freeze(); G.paint.clear(); for (let i = 0; i < 3; i++) g.debug.step(1000 / 60);
  // (no ink at all: a blank atlas in the paint's place)
  const blank = new THREE.DataTexture(new Uint8Array(4), 1, 1); blank.needsUpdate = true;
  const U0 = () => { for (const m of mats) for (const k of ['uPaint', 'uGhost']) m.userData.uniforms[k].value = blank; };
  const mats = [].concat(g.levelMesh.material), mat = mats[0], src = {}, was = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, x) => { was.call(mat, sh, x); src.v = sh.vertexShader; src.f = sh.fragmentShader; }; mat.needsUpdate = true;
  U0(); const hid = []; scene.traverse((o) => { if ((o.isMesh || o.isSprite || o.isPoints || o.isLine) && o !== g.levelMesh && o.visible) { hid.push(o); o.visible = false; } });
  const fog = scene.fog, bg = scene.background, U = mat.userData.uniforms, W = 1280, H = 720, rt = new THREE.WebGLRenderTarget(W, H), sm = r.shadowMap.autoUpdate;
  // (the sky's own light is a cube map drawn with its moving clouds: off, a plain fixed light for it; the palette's draw fixed)
  const env = scene.environment; scene.environment = null; for (const m of mats) { m.envMapIntensity = 0; m.envMap = null; }
  { const { TEAM_PALETTES } = await import('./src/config.js'); g._setPalette(TEAM_PALETTES[0]); }
  const amb = new THREE.HemisphereLight(0xffffff, 0x998877, 1); scene.add(amb); scene.traverse((o) => { if (o.isLight && !o.isDirectionalLight && o !== amb) o.intensity = 0; });
  // (the sun's shadow map as this frame's level alone casts it, its camera square on the middle)
  scene.fog = null; scene.background = null; r.shadowMap.autoUpdate = true; U.uTime.value = 0; U.uSeeOn.value = 0;
  const lights = []; scene.traverse((o) => { if (o.isDirectionalLight) { lights.push([o, o.position.clone(), o.target.position.clone(), o.intensity]); o.position.set(40, 60, 25); o.target.position.set(0, 0, 0); o.target.updateMatrixWorld(); o.color.set(0xffffff); o.intensity = 3; } });
  const B = L.bounds, sz = B.maxZ - B.minZ, px = new Uint8Array(W * H * 4);
  for (const [n, f, t] of [['mid', [9, 9, -sz * 0.12], [0, 0.5, 0]], ['base', [-10, 14, -sz * 0.42], [0, 1, -sz * 0.2]]]) {
    const cam = new THREE.PerspectiveCamera(55, W / H, 0.1, 400); cam.position.set(...f); cam.lookAt(...t); cam.updateMatrixWorld(true);
    r.shadowMap.needsUpdate = true; r.setRenderTarget(rt); r.setClearColor(0, 1); r.clear(); r.render(scene, cam); U.uTime.value = 0; r.clear(); r.render(scene, cam);
    r.readRenderTargetPixels(rt, 0, 0, W, H, px); r.setRenderTarget(null);
    let lit = 0; for (let i = 0; i < px.length; i += 4) if (px[i] + px[i + 1] + px[i + 2] > 12) lit++;
    const tiles = []; for (let k = 0; k < 16; k++) tiles.push(hash(px.subarray((k * px.length) / 16, ((k + 1) * px.length) / 16)));
    out.push({ name: 'frame ' + n, ok: lit > W * H * 0.2, info: { hash: hash(px), levelPixels: lit, of: W * H, tiles: tiles.join(' ') } });
  }
  out.unshift({ name: 'level shader', ok: !!src.f, info: { key: mat.customProgramCacheKey(), vertex: hash(src.v || ''), fragment: hash(src.f || ''), chars: (src.f || '').length } });
  for (const o of hid) o.visible = true; scene.fog = fog; scene.background = bg; scene.environment = env; scene.remove(amb); r.shadowMap.autoUpdate = sm;
  return out;
})()
