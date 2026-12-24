# sum.py <suffix> [suffix ...]: the three sets, a line a set and column a tree: cancelled (or stop) / dead only with the push / of these by the hand after the release / saved, summed over the set's rows, then row by row
import json,sys,os
D='/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-24/log/'
def rows(n,x):
    try: L=[json.loads(l[4:]) for l in open(D+n+'-'+x) if l.startswith('SUM')]
    except OSError: return None
    o={}
    for r in L: o[r.get('stick','')+' '+r['mo']]=(r['n'],r.get('stop',r.get('cancelled',0)),r.get('only',r.get('died',0)),r.get('hand1',0) if 'hand' in r else '-',r.get('saved','-'),r['wayOn'],r['wayOff'])
    return o
for n in [l.split()[0] for l in open(os.path.dirname(os.path.abspath(__file__))+'/sets.txt') if l.strip() and l[0]!='#']:
    R=[rows(n,x) for x in sys.argv[1:]]
    if any(r is None or not r for r in R): continue
    for k in R[0]:
        print(f'{n:9}{k:12}',R[0][k][0],' | '.join('canc %4s only %3s hand %3s saved %4s way %6s'%r[k][1:6] if k in r else '-' for r in R),'free',R[0][k][6],'  <-- RISES' if len(R)>1 and k in R[-1] and R[-1][k][2]>R[0][k][2] else '')
