import json,glob
for k in('np-a-old','np-a-head','np-b-head'):
    R=[json.loads(l[3:]) for f in sorted(glob.glob(k+'-*.log')) for l in open(f) if l.startswith('NP ')]
    n=len(R)
    if not n: continue
    print(k,n,'moved',sum(r['moved'] for r in R),'max push',max(r['max'] for r in R),'over0.3',sum(r['over03'] for r in R),'fro',sum(r['fro'] for r in R),'lava',[(r['seed'],e) for r in R for e in r['lava']],'gap mean',sum(r['gapMean'] for r in R)/n,'max',max(r['gapMax'] for r in R))
    for s in('guest','host'):
        print('  ',s,'spells',sum(r[s]['spells'] for r in R),'>0.5',sum(r[s]['over05'] for r in R),'>0.65 (<=5 a match)',sum(len(r[s]['over065']) for r in R),'longest',max(r[s]['longest'] for r in R),[ (r['seed'],e['who'],e['s'],e['max'],e['at'],e['mv']) for r in R for e in r[s]['over065']][:10 if s=='guest' else 3])
