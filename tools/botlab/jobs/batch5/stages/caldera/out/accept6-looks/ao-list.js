// review 6: every visible transparent / non-depth-writing mesh or sprite and whether the AO override pass still draws it
(async () => {
  const out = []; const G = window.__G, g = window.__inkwave; const scene = G.scene || g.R.scene; const rows = {}; const fake = {};
  const ns = scene.overrideMaterial;
  scene.traverse((o) => {
    if (!(o.isMesh || o.isSprite || o.isPoints || o.isLine)) return; let v = true; for (let p = o; p; p = p.parent) if (!p.visible) v = false;
    const ms = Array.isArray(o.material) ? o.material : [o.material]; if (!ms.some((m) => m && (m.transparent || m.depthWrite === false))) return;
    let skip = o.isPoints || o.isLine ? 'points/line (GTAO hides)' : 'DRAWN';
    if (skip === 'DRAWN' && o.geometry) { const c0 = o.geometry.drawRange.count; scene.overrideMaterial = fake; try { o.onBeforeRender(g.R.renderer || G.renderer, scene, G.camera, o.geometry, ms[0], null); if (o.geometry.drawRange.count === 0) skip = 'skipped'; } catch (e) { skip = 'ERR ' + e.message; } scene.overrideMaterial = ns; o.geometry.drawRange.count = c0; }
    let path = []; for (let p = o; p && p !== scene; p = p.parent) path.unshift(p.name || p.type);
    const k = path.join('/') + ' | ' + o.type + ' | ' + ms.map((m) => m.type + (m.blending === 2 ? '+add' : '') + ' op' + m.opacity).join(',') + ' | ' + skip + (v ? '' : ' | hidden');
    const w = o.getWorldPosition(new G.camera.position.constructor()); (rows[k] ||= []).push([+w.x.toFixed(1), +w.y.toFixed(1), +w.z.toFixed(1)]);
  });
  for (const [k, p] of Object.entries(rows)) out.push({ name: k, ok: !/DRAWN$/.test(k), info: { n: p.length, at: p.slice(0, 3) } });
  return out;
})()
