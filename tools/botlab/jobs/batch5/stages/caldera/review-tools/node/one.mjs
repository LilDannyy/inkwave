// one.mjs map kx kz yaw at0 at1 motion input from to [hz]
import { scenes, show } from './scene.mjs';
const [map, kx, kz, yaw, a0, a1, mo, inp, f0, f1, hz = 60] = process.argv.slice(2); const s = await scenes(map);
const M = { stand: [0, 0], walk: [3.8, 0], turn: [0, 1.75], 'turn-': [0, -1.75], charge: [16, 0] }[mo], I = { idle: {}, kid: { move: 'boss' }, swim: { move: 'boss', squid: true, ink: true }, hop: { move: 'boss', jump: true } }[inp];
show(s.run({ kid: [+kx, +kz], at: [+a0, +a1], yaw: +yaw, v: M[0], w: M[1], hz: +hz, T: 1.6, by: map === 'caldera' ? 1.2 : s.boss.nav.floorY, ...I }), +f0, +f1); process.exit(0);
