import json,sys
def rd(f):
    o=[]
    for l in open('runs/'+f):
        i=l.find('KEY [')
        if i>=0: o.append(json.JSONDecoder().raw_decode(l[i+4:])[0])
    return o
a,b=rd('tr-'+sys.argv[1]+'-dold'),rd('tr-'+sys.argv[1]+'-dhead'); print(len(a),len(b))
k=next((i for i,(x,y) in enumerate(zip(a,b)) if x[1:4]!=y[1:4]),None); print('first apart',k)
def ln(x): return ' '.join(json.dumps(v) for v in x)
if k is not None:
    n=int(sys.argv[2]) if len(sys.argv)>2 else 8
    for i in range(max(0,k-2),min(k+n,len(a),len(b))): print('O',ln(a[i])[:420]);print('H',ln(b[i])[:420])
print('ends');print('O',ln(a[-1])[:420]);print('H',ln(b[-1])[:420])
print('ring moves',[ (y[0],e) for y in b for e in y[-1] if e[0]=='ring'][:20])
