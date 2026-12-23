import re,glob,sys
for f in sorted(glob.glob(sys.path[0]+'/../logs/*-*-*.txt')):
    cur=None; out=[]
    for l in open(f):
        if l.startswith('DEATH'): cur=[]; out.append(cur)
        elif l.startswith('   ') and cur is not None: cur.append(l.split())
    for d in out:
        g=[i for i,r in enumerate(d) if r[1][1]=='g']; g=g[-1]; W=d[max(0,g-60):g+1]; ks={}; turn=0; bv=0; big=0; c={}
        for r in W:
            if 'push' not in r: continue
            p=r[r.index('push')+1]
            if p=='-': continue
            x,z=map(float,p.split(',')); L=(x*x+z*z)**.5; k=r[r.index('k')+1]; k = k if k!='in' else 'old'
            ks[k]=round(ks.get(k,0)+L,2); big=max(big,L); i=r[r.index('in')+1]; c[i]=c.get(i,0)+1; turn=max(turn,abs(float(r[r.index('yv')+1]))); 
        yw=[float(r[r.index('yaw')+1]) for r in W]; b=[(float(r[r.index('B')+1]),float(r[r.index('B')+2])) for r in W]
        print(f.split('/')[-1][:-4],'frames',len(W),'push by k',ks,'max/frame',round(big,2),'circles',c,'boss turned',round(max(yw)-min(yw),2),'rad, walked',round(((b[-1][0]-b[0][0])**2+(b[-1][1]-b[0][1])**2)**.5,2),'m; bd at leaving',W[-1][W[-1].index('bd')+1])
