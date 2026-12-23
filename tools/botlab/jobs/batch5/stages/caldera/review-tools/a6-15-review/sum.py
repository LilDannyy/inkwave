import sys,json,re
for f in sys.argv[1:]:
  T={}; bad=[]
  for l in open(f):
    m=re.match(r'(PASS|FAIL) (placed|blown) (.*?)  (\{.*\})$',l)
    if m:
      d=json.loads(m[4]); k=m[2]; t=T.setdefault(k,{})
      for a,b in d.items():
        t[a]=max(t.get(a,0),b) if a in('under','worst') else t.get(a,0)+b
      if d['died'] or d['crown'] or d['solid']: bad.append((m[3],{a:b for a,b in d.items() if b}))
  print(f.split('/')[-1]); [print('  ',k,t) for k,t in T.items()]; [print('     ',b) for b in bad[:12]]
