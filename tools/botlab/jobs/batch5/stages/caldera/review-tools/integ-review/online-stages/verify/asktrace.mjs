// halyard boss 512: every dash ask near frame FR: which headings were flown and what each answered
const e = process.env, N = '/Users/danielosling/Desktop/1/st-b5-caldera-final/tools/botlab/jobs/batch5/stages/caldera/review-tools/node/';
const { match } = await import(N + 'match.mjs'); const { m, frame, G } = await match(e.MAP, { mode: e.MODE }); const { SUB_KITS } = await import(e.ROOT + '/src/game/kits/registry.js'); const K = SUB_KITS.dash, A = K.AIR_LAND; let i = 0, fr = 0; const f = K.botAct;
const log = []; if (A) { let w = A.why; Object.defineProperty(A, 'why', { get: () => w, set: (v) => { log.push(v || 'START'); w = v; }, enumerable: true }); }
K.botAct = (b, ...r) => { log.length = 0; const cd = b._dash?.cd, q = f(b, ...r), a = b.a; if (Math.abs(i - +e.FR) < 3 && (log.length || b.dashDir && b._dash?.cd > 3)) console.log(e.TAG, i, a.name, 'at', [a.pos.x, a.pos.y, a.pos.z].map((v) => +v.toFixed(2)).join(), 'grounded', a.grounded, 'flights', JSON.stringify(log), 'dir', JSON.stringify(b.dashDir), 'land', A && [A.x, A.y, A.z, A.met, A.off].join(), 'boss', G.boss && [G.boss.pos.x, G.boss.pos.z, G.boss.yaw].map((v) => +v.toFixed(2)).join()); return q; };
let k = 0; const HZ = +e.HZ; for (; i <= +e.FR + 3; i++) { frame(1 / HZ); if (m.state === 'playing' && !k++) for (const a of m.actors) { a.setSub('dash'); a.setWeapon('shooter'); } }
process.exit(0);
