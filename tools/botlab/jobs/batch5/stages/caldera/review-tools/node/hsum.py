import sys,json
for l in sys.stdin:
    if l[:9] in('PASS hold','FAIL hold'):
        d=json.loads(l[l.index('  {')+2:]); print(l[:28],d['n'],'at',d['at'],'floor',d['floorWidth'],'m wide | longest over 0.3 m deep',d['longestDeep'],'| over 0.5 s',d['over05s'][:4],[(b['mo'],b['inp'],b['yaw'],b['at'],b['when']) for b in d['bad']])
    elif not l.startswith('PASS'): print(l[:300].rstrip())
