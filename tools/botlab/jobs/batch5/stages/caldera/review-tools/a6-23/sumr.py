import sys,json
for f in sys.argv[1:]:
    A=[json.loads(l[5:]) for l in open(f) if l.startswith('DASH')]; R=[r for r in A if r['came']!=r['at'] and r['e'] is not None]; q=lambda v:'%d (>.5: %d, max %s)'%(len(v),sum(x>.5 for x in v),max(v) if v else None)
    P=[json.loads(l[5:]) for l in open(f) if l.startswith('POSE')]
    print(f,'asked',sum(p[3]['a'] for p in P),'took',len(A),'never flew',len(A)-len(R),'wet',sum(r['wet'] for r in A))
    for n,g in (('keeps floor',lambda r:not r['off']),('off an edge',lambda r:r['off'])):
        X=[r for r in R if g(r)]; H=[r for r in X if r['hand']]; near=lambda r:set(r['k'])<={'1'}
        E=lambda c:q([r['e'] for r in X if c(r)])
        print('  ',n,'| line changed, nearest way',E(lambda r:r['changed'] and near(r)),'| changed, another way/held',E(lambda r:r['changed'] and not near(r)),'| hand, unchanged, nearest',E(lambda r:r['hand'] and not r['changed'] and near(r)),'| unchanged, other',E(lambda r:r['hand'] and not r['changed'] and not near(r)),'| no hand',E(lambda r:not r['hand']))
