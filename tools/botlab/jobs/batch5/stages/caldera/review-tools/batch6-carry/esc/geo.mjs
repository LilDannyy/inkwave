import { match } from './match.mjs';
const { m, frame, G } = await match('caldera', { mode: 'turf' });
const Lv = m.lava, L = G.level, nav = G.nav, M = G.lavaWorld.navMeta;
for (let i = 0; i < 1200 && m.state !== 'playing'; i++) frame(1/60);
let lastPh='';
for (let t = 24; t < 46; t += 0.05) { Lv.debugT(t); const s = Lv.st, p = s.phase + (s.warn ? '+warn' : ''); if (p !== lastPh) { console.log('phase', t.toFixed(2), p, 'y', s.y.toFixed(3)); lastPh = p; } }
for (const y of [-0.35,-0.15,0,0.15]) { for (let t = 24; t < 46; t += 0.01) { Lv.debugT(t); if (Lv.st.y >= y) { console.log('lava surface reaches', y, 'at', t.toFixed(2)); break; } } }
Lv.debugT(30); 
const px=12.57,pz=-8.64;
console.log('ground', L.groundHeight(px,pz,0.5));
for (let z=-13;z<=-3;z+=0.5){let r=z.toFixed(1).padStart(6)+' ';for(let x=7;x<=20;x+=0.5){const g=L.groundHeight(x,z,3);r+=(g===-Infinity?'  .  ':g.toFixed(1).padStart(5));}console.log(r);}
console.log('x from 7 to 20 step .5');
const near = nav.nodes.filter(n=>Math.hypot(n.x-px,n.z-pz)<5 && n.y<2.6).sort((a,b)=>Math.hypot(a.x-px,a.z-pz)-Math.hypot(b.x-px,b.z-pz)).slice(0,26);
for(const n of near) console.log(n.id,[n.x,n.y,n.z],'valid',nav.valid[n.id],'kind',M.kind[n.id],'escD',M.escD[n.id],'exit',M.exit[n.id]>=0?((q)=>[q.x,q.y,q.z])(nav.nodes[M.exit[n.id]]):-1,'d',Math.hypot(n.x-px,n.z-pz).toFixed(2));
const b = L.blocks.filter(b=>b.aabbMin.x<px+3&&b.aabbMax.x>px-3&&b.aabbMin.z<pz+3&&b.aabbMax.z>pz-3); for(const q of b) console.log(q.id,q.tag,q.aabbMin.toArray().map(v=>+v.toFixed(2)),q.aabbMax.toArray().map(v=>+v.toFixed(2)));
process.exit(0);
