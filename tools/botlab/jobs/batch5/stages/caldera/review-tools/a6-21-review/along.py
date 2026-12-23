import json,sys,statistics as st
A,B=[[json.loads(l[2:]) for l in open(f'log/al-{t}.txt') if l.startswith('P ')] for t in 'ba']; print(len(A),len(B)); Z=[(a,b) for a,b in zip(A,B) if b['hand']]; assert all(a['at']==b['at'] and a['free']==b['free'] for a,b in Z)
f=lambda q:q['way']/q['free']
for mo in('stand','walk','charge','turn','all'):
    P=[(f(a),f(b)) for a,b in Z if mo in(a['mo'],'all')]; print(mo,'in hand',len(P),'ratio median',*[round(st.median(p[i] for p in P),3) for i in(0,1)],'under .86',*[sum(p[i]<.86 for p in P) for i in(0,1)],'under .5',*[sum(p[i]<.5 for p in P) for i in(0,1)],'under .1',*[sum(p[i]<.1 for p in P) for i in(0,1)])
D=[(a,b) for a,b in Z if f(b)<f(a)-.02]; print('shorter after',len(D),'longer',sum(f(b)>f(a)+.02 for a,b in Z),'lava before/after',sum(a['lava']>0 for a,b in Z),sum(b['lava']>0 for a,b in Z))
print('shorter by |skew|<6deg:',sum(abs(a['sk'])<.105 for a,b in D),'stopped (<.5) now, not before:',sum(f(b)<.5<=f(a) for a,b in D))
for a,b in D[:int(sys.argv[1]) if len(sys.argv)>1 else 15]: print(round(f(a),2),'->',round(f(b),2),'lava before',a['lava'],json.dumps(b))
