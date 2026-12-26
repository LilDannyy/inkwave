import json,os,sys
D='/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-24b-review/log/'
T=[[0]*4 for _ in 'bmh']
for n in 'na60 nb60 nany aw1 aw2 ki1 ki2 n30 n120 aw30 aw120 ki30 ki120'.split():
    R=[]
    for t in ('before','mid','head'):
        try: R.append([json.loads(l[4:]) for l in open(D+n+'-'+t) if l.startswith('SUM')])
        except OSError: R.append([])
    if not all(R) or len({len(x) for x in R})>1: print(n,'incomplete'); continue
    S=[[0]*5 for _ in R]
    for row in zip(*R):
        q=[(r['n'],r.get('stop',r.get('cancelled',0)),r.get('only',r.get('died',0)),r.get('hand1',0),r.get('saved',0)) for r in row]
        for i in range(3):
            for j in range(5): S[i][j]+=q[i][j]
        f=''
        if q[2][2]>q[0][2]: f+=' UP-vs-before'
        if q[2][2]!=q[1][2]: f+=' DIFF-vs-mid'
        if q[2][4]<.95*q[1][4]: f+=' SAVED-'
        if f or '-v' in sys.argv: print('   ',n,row[0].get('stick',''),row[0]['mo'],q,f)
    print(n,S[0][0],' | '.join('canc %d dead %d hand %d saved %d'%tuple(s[1:]) for s in S))
    for i in range(3):
        for j in range(4): T[i][j]+=S[i][j+1]
print('TOTAL',T)
