import sys
# adds a per-frame trace (what each stage of a frame did to the body) to trial-walls.js / trial-real.js
src,dst=sys.argv[1:3]; s=open(src).read()
w='''
  const EV=[]; let FR=[]; const f3=(v)=>Math.round(v*1000)/1000; let last=new V3(); let DUMPS=0; const MAXD=+(opt.dumps||12);
  const note=(k)=>{ const p=V.pos, d=[p.x-last.x,p.y-last.y,p.z-last.z].map(f3); if(d.some((v)=>v)) FR.push([k,...d]); last.copy(p); };
  const _hk=(o,k,nm,pre)=>{ const f=o[k]; o[k]=function(...q){ if((nm==='bub')||this===V||q[0]===V) note(pre); const r=f.apply(this,q); if((nm==='bub')||this===V||q[0]===V) note(nm); return r; }; };
  _hk(V,'_resolve','resolve','move'); _hk(__G.subs,'blockActor','hold','x'); _hk(V,'_finishFrame','last','y');
  const fitQ=(p)=>ph.bodyFits(p,RAD,V.form==='squid'?PLAYER.squidBodyLift:PLAYER.stepUp,V.form==='squid'?PLAYER.squidHeight:PLAYER.height,V.form==='squid');
  const frameLog=(t,w)=>{ const gy=lvl.groundHeight(V.pos.x,V.pos.z,V.pos.y+1.2); let dep=null; if(w){const f=V.pos.y-w.pos.y,r=f>0?f:Math.min(0,f+0.8); dep=f3(w.r-Math.hypot(Math.max(0,Math.hypot(V.pos.x-w.pos.x,V.pos.z-w.pos.z)-RAD),r));}
    EV.push([f3(t),...V.pos.toArray().map(f3),V.grounded?'g':'air',V.form[0],'gy'+f3(gy-V.pos.y),fitQ(V.pos)?'fit':'NOFIT','deep'+dep,w&&w.over&&w.over.has(V)?'over':'-',w?w.pos.toArray().map(f3).concat(f3(w.r)):null,JSON.stringify(FR)]); FR=[]; last.copy(V.pos); if(EV.length>40) EV.shift(); };
  const dump=(why,n=12)=>{ if(DUMPS++<MAXD){ console.log('## '+why); for(const e of EV.slice(-n)) console.log('   ',e.join(' ')); } };
'''
k='  const one = (c'
i=s.index(k); s=s[:i]+w+s[i:]
if 'trial-walls' in src:
    s=s.replace("const mk = (x, y, z, r, an) => { const w = new Bub(__G.specials, E);","const mk = (x, y, z, r, an) => { const w = new Bub(__G.specials, E); const _u=w.update; w.update=function(dt){ note('z'); const r=_u.call(this,dt); note('ease'); return r; };")
    s=s.replace("tick(); if (!V.alive) { q.died","FR=[]; last.copy(V.pos); tick(); if(V.alive) frameLog(i*DT,w); if (!V.alive) { if(bub) dump('DEAD '+JSON.stringify(c),+(opt.tail||60)); q.died")
    s=s.replace("if (m > 0.3 && !q.first) {","if (m > +(opt.over||0.3) && !q.first) { if(bub&&!opt.deadonly) dump('OVER '+f3(m)+' '+JSON.stringify(c),6);")
    s=s.replace("const pp = new V3(), o = V.pos.clone()","EV.length=0; const pp = new V3(), o = V.pos.clone()")
else:
    s=s.replace("pp.copy(V.pos); tick(); if (w) blown = true;","if(w&&!w._tr){w._tr=1; const _u=w.update; w.update=function(dt){ note('z'); const r=_u.call(this,dt); note('ease'); return r; };} FR=[]; last.copy(V.pos); pp.copy(V.pos); tick(); if(V.alive) frameLog(t,w); else if(blow) dump('DEAD '+JSON.stringify(c),60); if (w) blown = true;")
    s=s.replace("if (m > q.worst) {","if (m > 0.3 && !q.first) { q.first=1; if(blow&&!opt.deadonly) dump('OVER '+f3(m)+' '+JSON.stringify(c),6); } if (m > q.worst) {")
open(dst,'w').write(s)
