import json,glob,sys,collections
D='/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-18-review/n/'
for p in sys.argv[1:]:
    R=[]; miss=[]
    for f in sorted(glob.glob(D+p+'-[0-9]*.log')):
        e=[l for l in open(f) if l.startswith('END')]
        if e: R.append(json.loads(e[0][4:]))
        else: miss.append(f[-9:-4])
    if not R: continue
    S=lambda k: sum(r.get(k,0) or 0 for r in R)
    add=lambda k: dict(sum((collections.Counter(r[k]) for r in R),collections.Counter()).most_common())
    hp=sorted(r['hp'] for r in R)
    print(f"== {p}: {len(R)} matches (no END: {miss}) seeds {R[0]['seed']}-{R[-1]['seed']}")
    print('  lava/sea',[ (r['seed'],x) for r in R for x in r['lava']])
    print('  push: moved',S('moved'),'over',S('over'),'refusedSpot',S('refusedSpot'),'solid',S('solid'),'mid',S('mid'),'fro',S('fro'),'longest',max(r['longest'] for r in R))
    print('  spells>0.3m',S('spells'),'>0.2s',S('sp02'),'>0.5s',[(r['seed'],c) for r in R for c in r['sp05']])
    print('  idle max',sorted(((r['idleMax'],r['seed'],r['idleAt']) for r in R),reverse=True)[:4])
    print('  stuck5',[(r['seed'],c) for r in R for c in r['stuck5']])
    print('  hp sunk',sum(h<=0 for h in hp),'median',hp[len(hp)//2],'range',hp[0],hp[-1],'| downs/match',round(sum(sum(r['downs'].values()) for r in R)/len(R),1),add('downs'))
    print('  dmg by move /match',{k:round(v/len(R)) for k,v in add('dmg').items()},'moves/match',{k:round(v/len(R),1) for k,v in add('moves').items()},'dist',round(S('dist')/len(R)))
    n=[r['near'] for r in R]; print('  near rim s/match',round(sum(x['s'] for x in n)/len(R)),'firing',round(sum(x['fire'] for x in n)/len(R)),'idle',round(sum(x['idle'] for x in n)/len(R),1),'longest near',max(x['longest'] for x in n),'longest idle near',max(x['idleLongest'] for x in n))
    print('  dashes',S('dash'),'air',S('airDash'),'| msFrame',round(S('msFrame')/len(R),2),'msPush',round(S('msPush')/len(R),4))
    for r in R:
        if r['ev']: print('   ev',r['seed'],r['ev'])
