# price.py <before> <after>: price.mjs's lines of two trees, press by press
import sys,json,statistics as st
A,B=[[json.loads(l[2:]) for l in open(f) if l.startswith('P ')] for f in sys.argv[1:3]]; assert len(A)==len(B)
for kind in ('roll','dual','dash','air','all'):
    P=[(a,b) for a,b in zip(A,B) if kind in('all',a['kind'])]
    if not P: continue
    H=[(a,b) for a,b in P if b['hand'] or a['hand']]
    key=lambda q:(q['end'],q['way'],q['lava'],q['deep']); D=[(a,b) for a,b in P if key(a)!=key(b)]; L=[(a,b) for a,b in D if not a['lava'] and not b['lava']]
    m=lambda v: round(st.median(v),2) if v else None; w=lambda Q,i: [q[i]['way'] for q in Q if q[i]['way']>=0]
    print(kind,'presses',len(P),'went',sum(b['went'] for _,b in P),'in hand in the motion',len(H),'| line turned or cut: before',sum(a['turned']>0 for a,_ in P),'after',sum(b['turned']>0 for _,b in P),'| flight differs',len(D),
      '\n   lava: before',sum(a['lava']>0 for a,_ in P),'after',sum(b['lava']>0 for _,b in P),'saved',sum(a['lava']>0 and not b['lava'] for a,b in P),'newly dead',sum(b['lava']>0 and not a['lava'] for a,b in P),'| only with the push: before',sum(a['lava']>0 and a['off']==0 for a,_ in P),'after',sum(b['lava']>0 and b['off']==0 for _,b in P),
      '\n   way of the differing presses, median m: before',m(w(D,0)),'after',m(w(D,1)),'| after under 0.5 m',sum(x<0.5 for x in w(D,1)),'| dry on both trees yet different',len(L),'way',m(w(L,0)),'to',m(w(L,1)),
      '\n   way of all presses, median m: before',m(w(P,0)),'after',m(w(P,1)),'| deep over 0.5 s: before',sum(a['deep']>0.5 for a,_ in P),'after',sum(b['deep']>0.5 for _,b in P),'longest',max(a['deep'] for a,_ in P),max(b['deep'] for _,b in P),'| deeper longer',sum(b['deep']>a['deep']+0.02 for a,b in P),'shorter',sum(b['deep']<a['deep']-0.02 for a,b in P),
      '| over/solid/fro before',[sum(a[k]>0 for a,_ in P) for k in('over','solid','fro')],'after',[sum(b[k]>0 for _,b in P) for k in('over','solid','fro')])
if '-v' in sys.argv:
    for a,b in zip(A,B):
        if (b['deep']>0.5 and b['deep']>a['deep']+.02) or (b['fro'] and not a['fro']) or b['over']>a['over'] or b['solid']>a['solid'] or (b['lava'] and not a['lava']): print('  B',json.dumps(a),'\n  A',json.dumps(b))
