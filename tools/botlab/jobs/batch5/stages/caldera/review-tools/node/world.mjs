// the real world of one stage in plain node: Level + prop colliders + Physics + BossNav + (Highmark) the lava's run, as main.js builds it
export const root = process.env.ROOT;
const I = (p) => import(root + '/src/' + p);
// quiet stubs for what only a page has
globalThis.location ||= { search: '', href: 'http://x/', hostname: 'localhost', protocol: 'http:' };
globalThis.localStorage ||= { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.window ||= globalThis; globalThis.addEventListener ||= () => {}; globalThis.removeEventListener ||= () => {};
export const THREE = await import('three');
export const { G, on, emit } = await I('core/ctx.js');
export const cfg = await I('config.js');
const { MAP_LAYOUTS } = await I('world/maps.js'), { layoutFor, inMode } = await I('world/variants.js'), { dressingFor } = await I('world/dressing.js');
const { Level } = await I('world/level.js'), { PropKit } = await I('world/props.js'), { Physics } = await I('game/physics.js');
const { podColliders } = await I('game/pods.js'), SMm = await I('game/stageMods.js');
await I('game/stageModList.js').catch((e) => console.log('stageModList', e.message));
export async function world(id, mode = 'boss') {
  G.teamColors = [new THREE.Color('#ff8a14'), new THREE.Color('#2f5bff')];
  const layout = layoutFor(MAP_LAYOUTS[id], mode), col = [];
  G.scene = new THREE.Scene();
  const SW = (G.stageWorld = SMm.StageWorld.plan(layout, { layoutId: id, worldKey: id + '.' + mode, mode, dressing: dressingFor(id), scene: G.scene }));
  const kit = new PropKit(null, { headless: true });
  let bad = 0;
  for (const it of dressingFor(id)) { if (!inMode(it, mode)) continue; try { const r = kit.add(it.type, SW ? SW.prop(it, kit) : it); if (r?.colliders) col.push(...(SW ? SW.colliders(it, r.colliders, kit) : r.colliders)); } catch (e) { bad++; if (bad < 4) console.log('prop', it.type, e.message); } }
  col.push(...podColliders(layout)); if (SW) col.push(...SW.extraColliders());
  G.level = new Level(layout, col); SW?.attachLevel(G.level); G.physics = new Physics(G.level);
  return { layout, SW, L: G.level, bad, colliders: col.length };
}
