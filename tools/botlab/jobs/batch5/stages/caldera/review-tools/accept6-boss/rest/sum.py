import json,glob,re,statistics as st,sys
for m in ('calamari','treehills','kelpline','caldera'):
  for t in ('old','head'):
    R=[]
    for f in sorted(glob.glob(f'rev-{t}-{m}-*.log')):
      for l in open(f):
        if l.startswith('REV '): R.append(json.loads(l[4:]))
    if not R: continue
    n=len(R); tot=lambda k:sum(r[k] for r in R)
    from collections import Counter
    c=Counter(); b=Counter(); md=Counter(); mv=Counter(); stk=[]; wat=[]; sp=[]
    for r in R: c.update(r['deaths']); b.update(r['byMove']); md.update(r['moveDmg']); mv.update(r['moves']); stk+=[(r['seed'],e) for e in r['stuck5']]; wat+=[(r['seed'],e) for e in r['water']]; sp+=[(r['seed'],e) for e in r['spells']]
    print(f"{m} {t} n={n} downs/match {tot('downs')/n:.1f} causes {dict(c)} hp mean {st.mean(r['hp'] for r in R):.2f} sunk {sum(r['dead'] for r in R)} dist {tot('dist')/n:.0f} idle>=10: {sum(r['maxIdle']>=10 for r in R)} max {max(r['maxIdle'] for r in R)} roam<50: {sum(r['dist']<50 for r in R)} | big {tot('big')} maxPush {max(r['maxPush'] for r in R)} inSolid {tot('inSolid')} moved {tot('moved')} spells {len(sp)} stuck5 {len(stk)} stuck2 {tot('stuck2')}")
    print('   downs by move',dict(b),'dmg by move/match',{k:round(v/n) for k,v in md.items()},'moves/match',{k:round(v/n,1) for k,v in mv.items()},'types<3:',sum(len(r['moves'])<3 for r in R))
    for s in stk: print('   stuck',s)
    for s in wat: print('   water',s)
    for s in sorted(sp,key=lambda q:-q[1]['n'])[:4 if t=='old' else 20]: print('   spell',s)
