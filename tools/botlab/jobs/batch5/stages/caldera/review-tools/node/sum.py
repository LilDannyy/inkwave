import sys,json
for l in sys.stdin:
    if l.startswith(('PASS ease','FAIL ease')) and '  {' in l:
        d=json.loads(l[l.index('  {')+2:]); print(l[:4], l[5:26], d['n'], {k:v for k,v in d['runsWith'].items() if v}, 'move',d['longestMove'],'deep',d['longestDeep'],'noway',len(d['noWayAt']))
        if '-v' in sys.argv:
            for b in d['bad']: print('    ', b['in'],b['at'],b['yaw'],b['mo'],b['inp'],b['d0'],b['when'])
        if '-t' in sys.argv:
            for b in d['bad'][:3]:
                for t in b['trail'][-26:]: print('         ', *t)
    elif not l.startswith(('PASS','console')): print(l[:400].rstrip())
