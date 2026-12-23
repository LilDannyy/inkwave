# aq.py <dir>...: one block a directory of dashq.mjs logs; only the seeds every directory of the call has
import json,glob,re,collections,sys,os
def load(d):
    R={}
    for f in glob.glob(d+'/*.txt'):
        x=open(f,errors='replace').read(); m=re.search(r'^END (.*)$',x,re.M)
        if m: e=json.loads(m[1]); R[os.path.basename(f)]=(e,[json.loads(q) for q in re.findall(r'^DEATH (.*)$',x,re.M)])
        else: print('== NO END',f[-60:],x[-200:].replace('\n',' '))
    return R
A={d:load(d) for d in sys.argv[1:]}; both=set.intersection(*[set(r) for r in A.values()]); BY={'crab':'crab'}
for d,R in A.items():
    E=[R[k] for k in sorted(both)]
    if not E: print('== none',d); continue
    c=collections.Counter(); u={}; by=collections.Counter(); ca=collections.Counter(); S=collections.Counter(); chg=collections.Counter(); lost=collections.Counter(); er=collections.defaultdict(list)
    for e,_ in E:
        for k in ['gAsk','gTake','aAsk','aTake','dg','da','sea']: c[k]+=e[k]
        for k,v in e['use'].items(): q=u.setdefault(k,[0,0]); q[0]+=v[0]; q[1]+=v[1]
        by.update(e['by']); ca.update(e['causes']); s=e['S']; chg.update(s['chg']); lost.update(s['lost'])
        for k in ['tries','old1','new1','on','off','met']: S[k]+=s[k]
        for q in e['err']: er[('air ' if q[1] else 'ground ')+('met' if q[3] else 'off' if q[2] else 'on')].append(q[0])
    hp=[100*e['hp']/e['max'] for e,_ in E if e['max']]; n=len(E)
    print('==',os.path.basename(d.rstrip('/')),n,'matches',dict(c)); print('==   use asked/taken',dict(sorted(u.items())))
    print('==   squad downs',dict(ca),'by',dict(sorted(by.items())),*(['boss health %.1f %%, felled in %d, mean s %.0f'%(sum(hp)/n,sum(h<=0 for h in hp),sum(e['t'] for e,_ in E)/n)] if hp else []))
    print('==   ground asks',dict(S),'changed',dict(chg),'lost',dict(lost))
    for k,v in sorted(er.items()): v.sort(); print('==   said/real',k,len(v),'median %.2f p90 %.2f max %.2f'%(v[len(v)//2],v[int(len(v)*.9)],v[-1]))
    D=[q for _,l in E for q in l]; rec=lambda q: q['dash'] and q['dash']['ago']<1.2 and not (q['dash']['landed'] and q['dash']['ago']-q['dash']['landed'][0]>0.9)
    print('==   wet deaths',len(D),'squad',sum(q['team']==0 for q in D),'soon after a dash',sum(bool(rec(q)) for q in D))
    for q in D: print('==     ','DASH' if rec(q) else 'other',q['seed'],q['name'],'P1' if q['p1'] else '','t%d'%q['team'],q['w'],q['t'],q['at'],q['by'],json.dumps(q['dash']))
