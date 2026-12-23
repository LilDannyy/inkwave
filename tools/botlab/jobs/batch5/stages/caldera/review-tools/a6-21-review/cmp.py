import sys,json,statistics as st
A,B=[[json.loads(l[2:]) for l in open(f) if l.startswith('P ')] for f in sys.argv[1:3]]; n=min(len(A),len(B)); print('lines',len(A),len(B)); A=A[:n];B=B[:n]
assert all(a['id']==b['id'] and a['at']==b['at'] for a,b in zip(A,B))
Z=list(zip(A,B)); m=lambda v: round(st.median(v),2) if v else None
for nm,Q in (('before',A),('after',B)):
    d=[q for q in Q if q['lava']]
    print(nm,'went',sum(q['went'] for q in Q),'in hand',sum(q['hand']>0 for q in Q),'cut',sum(q['cut']>0 for q in Q),'to zero',sum(q['zero'] for q in Q),'| lava',len(d),'only vs off',sum(q['off']==0 for q in d),'only vs off-from-button',sum(q['pb']==0 for q in d),'only vs off-from-roll',sum(q['pl']==0 for q in d),'of these letgo dead',sum(q['pl']==0 and q['lg']>0 for q in d),
     '| over/solid/mid/refused/fro',[sum(q[k]>0 for q in Q) for k in('over','solid','mid','refused','fro')],'deep>.5',sum(q['deep']>.5 for q in Q),'>.3',sum(q['deep']>.3 for q in Q),'max',max(q['deep'] for q in Q))
nh=[(a,b) for a,b in Z if not b['hand'] and not a['hand']]; print('not in hand during motion',len(nh),'differ',sum(a['h']!=b['h'] for a,b in nh))
D=[(a,b) for a,b in Z if a['h']!=b['h']]; W=lambda i:[p[i]['way'] for p in D if p[0]['way']>=0 and p[1]['way']>=0]
print('differ',len(D),'of in hand',sum(b['hand']>0 for b in B),'way',m(W(0)),'to',m(W(1)),'under .5',sum(x<.5 for x in W(1)),'(before',sum(x<.5 for x in W(0)),') dry on both',sum(not a['lava'] and not b['lava'] for a,b in D),'| differ but never asked',sum(b['asked']==0 for a,b in D),'differ, no cut after',sum(b['cut']==0 for a,b in D))
print('saved',sum(a['lava']>0 and not b['lava'] for a,b in Z),'newly dead',sum(b['lava']>0 and not a['lava'] for a,b in Z),'deep longer >.02',sum(b['deep']>a['deep']+.02 for a,b in Z),'shorter',sum(b['deep']<a['deep']-.02 for a,b in Z))
for a,b in Z:
    f=[]
    if b['lava'] and (b['pl']==0 or b['pb']==0): f.append('SHOVED-DEATH'+('' if b['lg'] else '(walk-off: letgo lives)'))
    if b['lava'] and not a['lava']: f.append('NEWDEAD')
    if b['deep']>.5: f.append('DEEP %s->%s'%(a['deep'],b['deep']))
    elif b['deep']>.3 and b['deep']>a['deep']+.1: f.append('deeper %s->%s'%(a['deep'],b['deep']))
    for k in('over','solid','mid','fro','refused'):
        if b[k]: f.append('%s %s->%s'%(k,a[k],b[k]))
    if f: print(' ',' '.join(f),json.dumps(b))
