import sys
a,b=[[l.split() for l in open(f) if l.startswith('FAR')] for f in sys.argv[1:3]]
assert len(a)==len(b); g={}
for p,q in zip(a,b):
    assert p[1:5]==q[1:5]; c='far (no refused spot within %s m)'%'5.5' if float(p[6])>5.5 and float(q[6])>5.5 else 'nearer'
    t=g.setdefault(c,dict(n=0,pushed=0,asked=0,same=0,changed=0,sameThoughNotChanged=0,differsUnchanged=0)); same=p[-1]==q[-1]; ch=int(q[12])>0
    t['n']+=1; t['pushed']+=int(q[8])>0; t['asked']+=int(q[10])>0; t['same']+=same; t['changed']+=ch; t['sameThoughNotChanged']+=same and not ch; t['differsUnchanged']+=(not same) and (not ch)
for k,v in g.items(): print(k,v)
