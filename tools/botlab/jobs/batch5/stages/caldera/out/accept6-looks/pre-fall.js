(async () => { const G = window.__G, g = window.__inkwave; { const { DEFAULT_SETTINGS } = await import('./src/config.js'); Object.assign(g.settings, DEFAULT_SETTINGS); g.R.applySettings(g.settings); } const scene = G.scene || g.R.scene; g.match.lava.hold('low'); G.paint.clear();
  const seq = JSON.parse(window.__preArgs || '[]'); let n = 0; const falls = []; scene.traverse((o) => { if (/^lava:fall\d/.test(o.name)) falls.push(o); });
  const cin0 = g.rig.cinematic.bind(g.rig);
  g.rig.cinematic = (...a) => { const m = seq[n++]; for (const f of falls) { f.visible = m !== 'hide'; f.onBeforeRender = m === 'noao' ? (r, s, c, gg) => { gg.drawRange.count = s.overrideMaterial ? 0 : Infinity; } : () => {}; if (m !== 'noao') f.geometry.drawRange.count = Infinity; } return cin0(...a); };
  return { falls: falls.length }; })()
