import glob,json,re,collections,sys
D=collections.defaultdict(dict)
for f in glob.glob(sys.path[0]+'/../logs/*-*-*.txt'):
    t,m,s=f.split('/')[-1][:-4].split('-')
    for l in open(f):
        if l.startswith('R '): D[m,t][int(s)]=json.loads(l[2:])
for k in sorted(D):
    v=D[k]; d=[(s,x) for s in v for x in v[s]['deaths']]; P=[(s,x) for s,x in d if x['push']>0.05 and x['lastPush']<1]
    print(*k,'runs',len(v),'water deaths',len(d),'in',len({s for s,_ in d}),'| push in last 1s',len(P),'| push>=0.5m',sum(x['push']>=.5 for _,x in P),'| pushed off floor frames',sum(len(r['off']) for r in v.values()),'spells',sum(len(r['spells']) for r in v.values()),'stuck',sum(len(r['stuck']) for r in v.values()),'of them pushed',sum(e.get('push',0)>0 for r in v.values() for e in r['stuck']),'ms',round(sum(r['ms'] for r in v.values())/len(v),3))
    if '-v' in sys.argv:
        for s,x in sorted(d,key=lambda q:q[0]): print('   ',s,x['who'],x['w'],'t',x['t'],'left',x['left'],'by',x['by'],'net',x['net'],'push',x['push'],'along',x['pushAlong'],'last',x['lastPush'],'J' if x['jump'] else '',x['mv'])
        for s,r in v.items():
            for q in r['spells']: print('    spell',s,q)
            for q in r['stuck']: print('    stuck',s,q)
