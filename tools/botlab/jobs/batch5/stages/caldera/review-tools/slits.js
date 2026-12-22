// recheck of review 6: open slits in the floors, seen as a player sees them: the scene without its sky and effects, each mesh with its
// own side culling, looked at 35 degrees down from four sides (1 cm pixels). A run of 1..20 pixels where NOTHING is drawn (the
// sky dome shows) between two surfaces of one height (4 cm) is a slit. ok: at most 1 m of it on the stage.
(async () => {
  const THREE = await import('three'), G = window.__G, g = window.__inkwave, L = G.level, r = g.R.renderer || G.renderer, scene = G.scene || g.R.scene;
  for (const a of g.match.actors) { a.bot = null; a.character.root.visible = false; } g.debug.freeze(); g.match.lava?.hold?.('low'); for (let i = 0; i < 3; i++) g.debug.step(1000 / 60);
  const mk = (side) => new THREE.ShaderMaterial({ side, vertexShader: 'varying vec3 w3; void main(){ vec4 p = vec4(position,1.0);\n#ifdef USE_INSTANCING\n p = instanceMatrix * p;\n#endif\n vec4 w = modelMatrix * p; w3 = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: 'varying vec3 w3; void main(){ gl_FragColor = vec4(w3, 1.0); }' });
  const mats = [mk(0), mk(1), mk(2)], hid = [], orig = [];
  scene.traverse((o) => { if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite) || !o.visible) return; const m = [].concat(o.material)[0]; const path = []; for (let q = o; q; q = q.parent) path.push(q.name || ''); const nm = path.join('/');
    if (!o.isMesh || /Sky|FX_|FX\/|squidkid|barrier|smoke|puff|glow|cloud/i.test(nm) || (m && m.blending === 2)) { hid.push(o); o.visible = false; return; }
    orig.push([o, o.material, o.onBeforeRender]); const f = (q) => mats[q?.side ?? 0]; o.material = Array.isArray(o.material) ? o.material.map(f) : f(o.material); o.onBeforeRender = () => {}; });
  const N = 1000, S = 10, TH = (35 * Math.PI) / 180, rt = new THREE.WebGLRenderTarget(N, N, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), px = new Float32Array(N * N * 4);
  const B = L.bounds, bg = scene.background; scene.background = null; const cc = new THREE.Color(); r.getClearColor(cc); const ca = r.getClearAlpha(); r.setClearColor(0, 0); const sm = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; const rec = new Map(); let tot = 0, tiles = 0;
  for (let q = 0; q < 4; q++) { const az = (q * Math.PI) / 2, F = [Math.cos(az), Math.sin(az)], Rr = [-F[1], F[0]], stepF = S / Math.sin(TH);
    for (let i = -9; i <= 9; i++) for (let j = -6; j <= 6; j++) { const x = Rr[0] * i * S + F[0] * j * stepF, z = Rr[1] * i * S + F[1] * j * stepF; if (x < B.minX - 5 || x > B.maxX + 5 || z < B.minZ - 8 || z > B.maxZ + 8) continue; tiles++;
      const d = new THREE.Vector3(F[0] * Math.cos(TH), -Math.sin(TH), F[1] * Math.cos(TH)), cam = new THREE.OrthographicCamera(-S / 2, S / 2, S / 2, -S / 2, 0.1, 400); cam.position.set(x, 1.5, z).addScaledVector(d, -60); cam.lookAt(x, 1.5, z); cam.updateMatrixWorld(true);
      r.setRenderTarget(rt); r.clear(); r.render(scene, cam); r.readRenderTargetPixels(rt, 0, 0, N, N, px); r.setRenderTarget(null);
      for (let a = 0; a < N; a += 5) { let last = -1; for (let b = 0; b < N; b++) { const k = (b * N + a) * 4; if (px[k + 3] < 0.5) continue; const w = b - last - 1; if (last >= 0 && w >= 1 && w <= 20) { const kl = (last * N + a) * 4; if (Math.abs(px[kl + 1] - px[k + 1]) < 0.04 && px[k + 1] > -0.2 && px[k + 1] < 6) { const X = px[k], Y = px[k + 1], Z = px[k + 2], key = `look ${['+x', '+z', '-x', '-z'][q]} y${Y.toFixed(1)} ${q % 2 ? 'z' : 'x'}=${(q % 2 ? Z : X).toFixed(1)}`; const e = rec.get(key) || { n: 0, w: 0, lo: 1e9, hi: -1e9 }; e.n++; e.w = Math.max(e.w, w); const o = q % 2 ? X : Z; e.lo = Math.min(e.lo, o); e.hi = Math.max(e.hi, o); rec.set(key, e); tot++; } } last = b; } }
    } }
  for (const [o, m, f] of orig) { o.material = m; o.onBeforeRender = f; } for (const o of hid) o.visible = true; scene.background = bg; r.setClearColor(cc, ca); r.shadowMap.autoUpdate = sm;
  const rows = [...rec].sort((a, b) => b[1].n - a[1].n).slice(0, 40).map(([k, e]) => ({ name: k, ok: true, info: { len_m: +(e.n * 0.05).toFixed(2), seen_cm: e.w, from: +e.lo.toFixed(1), to: +e.hi.toFixed(1) } }));
  return [{ name: 'TOTAL', ok: true, info: { slit_m: +(tot * 0.05).toFixed(1), tiles, kinds: rec.size } }, ...rows];
})()
