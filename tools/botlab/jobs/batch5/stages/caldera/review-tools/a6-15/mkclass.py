import sys
# the reviewers' two trials, unchanged but for one thing: each kid's way off the top is recorded (north = the open flat; crown = past the
# pipes' line on one of the five fenced sides, or down through it; rescue = the stage's own rescue off the stub's roof), and who died after which
src,dst=sys.argv[1:3]; s=open(src).read()
h='''  const resc=()=>Lv?.stats?.rescues||0; const exitOf=(q,r0)=>{ if(q.exit) return; const s1=V.pos.z>0?-1:1, x=s1*V.pos.x+10, z=s1*V.pos.z+12.8; if(resc()>r0){q.exit='rescue';return;} if(Math.hypot(x,z)>6) return; for(const a of [150,210,270,330,30]) if(x*Math.cos(a*Math.PI/180)+z*Math.sin(a*Math.PI/180)>2.02){q.exit='crown';q.exitAt=V.pos.toArray().map(r2);return;} if(z>2.02) q.exit='north'; };
  const exits=(rows)=>{ const e={}; for(const {q} of rows) if(q.exit||q.died){ const k=(q.exit||'none')+(q.died?'+died':''); e[k]=(e[k]||0)+1; } return e; };
'''
k='  const one = (c'; i=s.index(k); s=s[:i]+h+s[i:]
if 'trial-walls' in src:
    s=s.replace("const pp = new V3(), o = V.pos.clone()","const r0=resc(), pp = new V3(), o = V.pos.clone()")
    s=s.replace("tick(); if (!V.alive) { q.died","tick(); if(V.alive&&c.home) exitOf(q,r0); if (!V.alive) { q.died")
    s=s.replace("{ n: rows.length, died: D.length, sameWithoutBubble","{ exits: exits(rows), n: rows.length, died: D.length, sameWithoutBubble")
else:
    s=s.replace("const q = { died: null, worst: 0 }, pp","const r0=resc(), q = { died: null, worst: 0 }, pp")
    s=s.replace("tick(); if (w) blown = true;","tick(); if(V.alive) exitOf(q,r0); if (w) blown = true;")
    s=s.replace("{ n: rows.length, blown: rows.filter((r) => r.q.blown).length, died: D.length","{ exits: exits(rows), n: rows.length, blown: rows.filter((r) => r.q.blown).length, died: D.length")
open(dst,'w').write(s)
