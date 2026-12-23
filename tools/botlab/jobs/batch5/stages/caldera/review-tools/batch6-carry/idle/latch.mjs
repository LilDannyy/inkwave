// latch.mjs: every refused pose on caldera: the shipped rule and the latched rule, 60 and 120 Hz steps, all three phases
const H=process.env.HN; const { world, G } = await import(H+'/world.mjs'); const { BossNav } = await import(process.env.ROOT+'/src/boss/bossNav.js'); import fs from 'node:fs';
await world('caldera'); const nav=new BossNav(G.level); const TURN=[0,1.25,1.45,1.75];
const sim=(x,z,y,ph,hz,latch)=>{ let d0=0,n=0; for(;n<9*hz;n++){ if(nav.turnOk(x,z,y)) return n/hz; let dir=latch?d0:0; for(let k=1;k<=16&&!dir;k++) for(const sg of [1,-1]) if(nav.turnOk(x,z,y+sg*k*Math.PI/16)){dir=sg;break;} if(!dir) return -1; d0=dir; y+=dir*TURN[ph]/hz; } return Infinity; };
const B=G.level.bounds, st=[]; const R={};
for(let z=B.minZ+.12;z<B.maxZ;z+=.25) for(let x=B.minX+.12;x<B.maxX;x+=.25){ if(nav.floorClear(x,z)<1.5||nav.wallClear(x,z)<.5) continue; const q=nav.xz(nav.nearestPlan(x,z)); if(Math.hypot(q[0]-x,q[1]-z)>3) continue;
 for(let h=0;h<64;h++){ const y=h*Math.PI/32+.01; if(nav.turnOk(x,z,y)) continue; for(const ph of [1,2,3]) for(const hz of [60,120]) for(const l of [0,1]){ const r=sim(x,z,y,ph,hz,l), k=`ph${ph} ${hz}Hz ${l?'latched':'shipped'}`; const o=R[k]||(R[k]={n:0,stuck:0,none:0,max:0,over3:0}); o.n++; if(r===Infinity){o.stuck++; if(!l&&ph===3&&hz===60) st.push([+x.toFixed(3),+z.toFixed(3),+y.toFixed(3)]);} else if(r<0) o.none++; else {o.max=Math.max(o.max,+r.toFixed(2)); if(r>3)o.over3++;} } } }
console.log(JSON.stringify(R,null,1).replace(/\n   /g,' ').replace(/\n  }/g,' }'));
const step=Math.floor(st.length/40); fs.writeFileSync(process.env.OUTF,JSON.stringify(st.filter((_,i)=>i%step===0).slice(0,40))); process.exit(0);
