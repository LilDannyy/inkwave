import json,sys,collections,os
D='runs/'
def rd(f,k):
    for l in open(f):
        i=l.find(k+' [')
        if i>=0: return json.JSONDecoder().raw_decode(l[i+len(k)+1:])[0]
tot=collections.Counter()
for f in sys.argv[1:]:
    a,b=D+'k-'+f+'-old',D+'k-'+f+'-head'
    if not(os.path.exists(b) and 'RESULT' in open(b).read()): print('--',f,'pending');continue
    o,n,eo,en=rd(a,'ROWS'),rd(b,'ROWS'),rd(a,'EXTRA'),rd(b,'EXTRA')
    rows=collections.defaultdict(lambda:[-9,-9]);c=collections.Counter()
    for x,y,p,q in zip(o,n,eo,en):
        assert x[0]==y[0] and x[9:]==y[9:]
        k=x[0].rsplit('/',1)[0]
        rows[k][0]=max(rows[k][0],x[1]);rows[k][1]=max(rows[k][1],y[1])
        c['n']+=1;c['same']+=x==y
        for t,r,e in(('old',x,p),('head',y,q)):
            c[t+' long']+=r[3]>.1;c[t+' thru']+=r[2];c[t+' died']+=r[5];c[t+' ins']+=r[6]>0;c[t+' over']+=r[8]>0;c[t+' nofit>.2s']+=e[0]>.2
        tag=(y[0],y[9:14])
        if y[3]>.1: print('  LONG',tag,'head',y[3],y[4],q[1],'| old',x[3],x[4])
        if y[2]>x[2]: print('  THRU new',tag,q[3])
        if y[5]>x[5]: print('  DIED new',tag,q[4],q[2])
        if y[1]-x[1]>.15: print('  DEEPER',tag,x[1],y[1])
        if y[6]>x[6]: print('  INS',tag,y[6])
        if y[8]>x[8]: print('  OVER',tag,x[8],y[8])
        if q[0]>max(.2,p[0]+.1): print('  NOFIT',tag,p[0],q[0])
    rr=max(rows.items(),key=lambda v:v[1][1]-v[1][0])
    print('##',f,dict(c),'max row rise',rr[0],[round(v,3) for v in rr[1]]);tot.update(c)
print('TOTAL',dict(tot))
