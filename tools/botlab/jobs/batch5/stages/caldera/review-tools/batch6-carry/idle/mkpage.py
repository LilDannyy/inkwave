s=open('M2/tools/botlab/jobs/batch5/stages/caldera/review-tools/probe-bosscamp.js').read()
a="const nav = boss.nav, st = nav.step;\n"
assert a in s
s=s.replace(a,a+"""  const LOG=[]; { const br=boss.brain, u=br.update; let cur=null, lastMove=null; br.update=function(dt){ const mv=boss.move?.id; if(mv) lastMove=mv; const y0=boss.yaw; u.call(this,dt); const bad=!boss.move&&!boss.anim&&!boss.dead&&!nav.turnOk(boss.pos.x,boss.pos.z,boss.yaw);
    if(bad){ if(!cur) cur={t0:boss.bt,x:+boss.pos.x.toFixed(4),z:+boss.pos.z.toFixed(4),yaw:+boss.yaw.toFixed(4),after:lastMove,phase:boss.phase,n:0,flips:0,ds:0}; cur.n++; const s=Math.sign(boss.yaw-y0); if(s&&cur.ds&&s!==cur.ds) cur.flips++; if(s) cur.ds=s; cur.x1=+boss.pos.x.toFixed(4); cur.z1=+boss.pos.z.toFixed(4); cur.y1=+boss.yaw.toFixed(4); }
    else if(cur){ cur.s=+(cur.n/60).toFixed(2); cur.end=boss.move?'move':boss.anim?'roar':'ok'; LOG.push(cur); cur=null; } }; globalThis.__wl=()=>{ if(cur){cur.s=+(cur.n/60).toFixed(2);cur.end='open';LOG.push(cur);} return LOG; }; }
""")
s=s.replace("  return out;\n})();","  console.log('WL '+JSON.stringify(globalThis.__wl().filter((w)=>w.s>0.5||w.flips>2)));\n  return out;\n})();")
assert 'WL ' in s
open('page-camp.js','w').write(s)
