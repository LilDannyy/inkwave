# tab.py <suffix> [suffix ...]: the sets of sets.txt, one line a set (summed over its rows), a column a tree: cancelled / dead only with the push / by the hand after the release / saved; then every row whose deaths differ from the first column's rule: ROW-UP (against column 1), M+n (against column 2 by more than 0), SAVED- (fewer than 95 % of column 2's)
import json,os,sys
D='/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-24b/log/'
def rows(n,x):
    try: L=[json.loads(l[4:]) for l in open(D+n+'-'+x) if l.startswith('SUM')]
    except OSError: return {}
    return {r.get('stick','')+' '+r['mo']:(r['n'],r.get('stop',r.get('cancelled',0)),r.get('only',r.get('died',0)),r.get('hand1',0) if 'hand' in r else 0,r.get('saved',0)) for r in L}
T=[[0]*4 for _ in sys.argv[1:]]; notes=[]
for n in [l.split()[0] for l in open(os.path.dirname(os.path.abspath(__file__))+'/sets.txt') if l.strip() and l[0]!='#']:
    R=[rows(n,x) for x in sys.argv[1:]]
    if any(not r or r.keys()!=R[0].keys() for r in R): continue
    S=[[sum(v[i] for v in r.values()) for i in range(5)] for r in R]; assert len({s[0] for s in S})==1
    for t,q in zip(T,S):
        for i in range(4): t[i]+=q[i+1]
    print(f'{n:9}{S[0][0]:6}  '+' | '.join('canc %4d dead %3d hand %3d saved %4d'%tuple(q[1:]) for q in S))
    for k in R[0]:
        a=[r[k] for r in R]
        if a[-1][2]>a[0][2]: notes.append(f'ROW-UP {n}{k} {a}')
        if len(a)>2 and a[-1][2]!=a[1][2]: notes.append(f'M{a[-1][2]-a[1][2]:+d} {n}{k} dead {a[1][2]} -> {a[-1][2]}')
        if len(a)>2 and a[-1][4]<0.95*a[1][4]: notes.append(f'SAVED- {n}{k} {a[1][4]} -> {a[-1][4]}')
print('TOTAL',' | '.join('canc %4d dead %3d hand %3d saved %4d'%tuple(t) for t in T)); print('\n'.join(notes))
