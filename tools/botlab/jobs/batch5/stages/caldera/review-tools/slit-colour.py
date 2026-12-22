# A6.9: pixels of sky colour (or lava glow) inside a floor, over a sweep's shots. A pixel counts when the view's ray, cast at the stage's
# solid blocks (sharp boxes, no rounding), meets the walkable TOP of a drawn block first (the floor region), yet the shot shows the sky's colour
# there, in a run of at most 24 px down or across the frame (a slit; a sky-blue prop face is wider). `wall`: the same on upright faces.
# MARK=<dir>: a copy of every view over 40 px with the counted pixels in magenta (floor, sky), yellow (wall, sky), green (floor, lava).
#   node blocks-dump.mjs <tree> blocks.json;  python3 slit-colour.py blocks.json <views.json> <sweep OUT> [day|dusk] [low|high]
import json,sys,os,math
import numpy as np
from PIL import Image
B=json.load(open(sys.argv[1])); V=json.load(open(sys.argv[2])); D=sys.argv[3]; T=sys.argv[4]; LV=sys.argv[5] if len(sys.argv)>5 else 'low'
C=np.array([b['c'] for b in B]); H=np.array([b['h'] for b in B]); A=np.array([b['a'] for b in B]); hid=np.array([b['hidden'] for b in B]); off=np.array([b['off'] for b in B])   # (off: an off-limits top, a crate's lid: no floor)
SKY={'day':(92,166,199),'dusk':None}[T]
def runs(m,n=24):   # keep the pixels of runs of at most n along axis 0
    o=np.zeros_like(m); h=m.shape[0]; L=np.zeros(m.shape,int); c=np.zeros(m.shape[1],int)
    for y in range(h): c=np.where(m[y],c+1,0); L[y]=c
    e=np.zeros(m.shape[1],int)
    for y in range(h-1,-1,-1): e=np.where(m[y],np.maximum(e,L[y]),0); o[y]=m[y]&(e<=n)
    return o
LL={'low':-0.6,'high':0.8}[LV]
# lava glow: the props' own orange and the open lake have it too, so a run counts only with one and the same floor on both of its sides
# (3 px past its ends: two pixels of one colour, within 45 a channel, neither of them lava)
def between(m,im):
    o=np.zeros_like(m)
    for a,M,I in((0,m,im),(1,m.T,im.transpose(1,0,2))):
        P=np.pad(M,((1,1),(0,0))).astype(int); D=np.diff(P,axis=0)
        for x in np.nonzero(M.any(0))[0]:
            for y0,y1 in zip(np.nonzero(D[:,x]==1)[0],np.nonzero(D[:,x]==-1)[0]):
                if y1-y0>24 or y0<3 or y1+2>=M.shape[0]: continue
                p,q=I[y0-3,x],I[y1+2,x]
                if abs(p-q).max()<45 and p[0]-p[2]<60 and q[0]-q[2]<60:
                    if a: o[x,y0:y1]=True
                    else: o[y0:y1,x]=True
    return o
rows=[]
for v in V:
    p=f"{D}/shots/{v['name']}.jpg"
    if not os.path.exists(p): continue
    im=np.asarray(Image.open(p).convert('RGB')).astype(int); h,w,_=im.shape; r,g,b=im[...,0],im[...,1],im[...,2]
    o=np.array(v['from'],float); f=np.array(v['look'],float)-o; f/=np.linalg.norm(f); s=np.cross(f,[0,1,0]); s/=np.linalg.norm(s); u=np.cross(s,f); t=math.tan(math.radians(v.get('fov') or 70)/2)*h/w   # (settings.fov is horizontal at 16:9: src/game/cameraRig.js)
    def region(m):
        ys,xs=np.nonzero(m); out=np.zeros(m.shape,int)
        if not len(ys): return out
        d=f+np.outer((2*(xs+.5)/w-1)*t*w/h,s)+np.outer((1-2*(ys+.5)/h)*t,u); q=np.einsum('bij,bj->bi',A,o-C)   # origin in block frames
        for k in range(0,len(ys),4000):
            dl=np.einsum('bij,pj->pbi',A,d[k:k+4000]); dl=np.where(abs(dl)<1e-9,1e-9,dl); a=(-H-q)/dl; c=(H-q)/dl; lo=np.minimum(a,c); hi=np.maximum(a,c); ax=lo.argmax(2); tn=lo.max(2); tf=hi.min(2)
            tn=np.where((tn<tf)&(tn>0.05),tn,1e9); i=tn.argmin(1); n=np.arange(len(i)); ok=(tn[n,i]<1e8)&~hid[i]&(o[1]+d[k:k+4000,1]*np.minimum(tn[n,i],1e3)>LL+.05); X=ax[n,i]; up=(X==1)&(dl[n,i,1]<0)&(A[i,1,1]>.7)&~off[i]
            out[ys[k:k+4000],xs[k:k+4000]]=np.where(ok,np.where(up,1,2),0)
        return out
    res=[]; mk=im.copy(); big=False
    sky=(abs(r-SKY[0])<34)&(abs(g-SKY[1])<30)&(abs(b-SKY[2])<34)&(b-r>70) if SKY else np.zeros((h,w),bool)
    lava=(r>200)&(r-b>90)&(g>60)&(g<200)&(r-g>50) if T=='day' else np.zeros((h,w),bool)
    for m in (sky,lava):
        first=m is sky; m=runs(m)|runs(m.T).T
        if not first: m=between(m,im)
        q=region(m); res+=[int((q==1).sum()),int((q==2).sum())]
        if m is not None and os.environ.get('MARK'):
            sk=len(res)==2; mk[q==1]=(255,0,255) if sk else (0,255,0); big|=(q==1).sum()>40
            if sk: mk[q==2]=(255,255,0); big|=(q==2).sum()>40
    if big: os.makedirs(os.environ['MARK'],exist_ok=True); Image.fromarray(mk.astype('uint8')).save(f"{os.environ['MARK']}/{v['name']}.png")
    rows.append((v['name'],*res))
n=len(rows); print(f"{D} {T}-{LV}: {n} views | sky in a floor: views over 250 px {sum(x[1]>250 for x in rows)}, over 50 px {sum(x[1]>50 for x in rows)}, px in all {sum(x[1] for x in rows)} | sky in a wall: over 250 px {sum(x[2]>250 for x in rows)} | lava glow in a floor: over 250 px {sum(x[3]>250 for x in rows)}, over 50 px {sum(x[3]>50 for x in rows)}")
for k,l in((1,'sky, floor'),(2,'sky, wall'),(3,'lava, floor')): print('  ',l,', '.join(f'{x[0]} {x[k]}' for x in sorted(rows,key=lambda x:-x[k])[:16] if x[k]>0))
