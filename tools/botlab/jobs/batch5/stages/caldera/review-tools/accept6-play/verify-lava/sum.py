import json,re,sys,collections
t=open(sys.argv[1]).read()
def get(p):
    m=re.search(p+r'.*?  (\[.*\])$',t,re.M);return json.loads(m.group(1))
L=get('PASS landings'); c=collections.Counter()
for id,sp,t0,f,l,top in L:
    k='died' if l=='DIED' else ('top' if abs(l[1]-top)<.7 else 'off %s'%('low' if l[1]<top-1 else ''))
    c[(id.strip('~')[:4],sp,t0,k)]+=1
for k in sorted(c):print(k,c[k])
b=get('FAIL the deaths');print(len(b),collections.Counter((x['id'][:4],x['flew']) for x in b), [ (x['id'],x['set'],x['returnTo'],x['died']['at']) for x in b if x['id'][:2]=='or'])
