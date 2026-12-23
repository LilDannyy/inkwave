# pair.py <old log> <new log>...: the same trials on two trees, one by one
import sys,json
def rd(f):
    for l in open(f):
        i=l.find('ROWS [');
        if i>=0: return json.JSONDecoder().raw_decode(l[i+5:])[0]
D='/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-22/runs/'
tot=[0]*12
import collections
for f in sys.argv[1:]:
    o=rd(D+f+'-old'); n=rd(D+f+'-new')
    assert len(o)==len(n)
    row=collections.defaultdict(lambda:[-9,-9,-9,-9]); thr=[];dp=[];lo=0;ln=0;same=0;ls=[];di=[]
    for a,b in zip(o,n):
        assert a[0]==b[0] and a[9:]==b[9:],(a,b)
        k=a[0].rsplit('/',1)[0]; row[k][0]=max(row[k][0],a[1]); row[k][1]=max(row[k][1],b[1])
        if a[-1]==1: row[k][2]=max(row[k][2],a[1]); row[k][3]=max(row[k][3],b[1])
        if a[1:7]==b[1:7]: same+=1
        if b[2]>a[2]: thr.append((b[0],a[1],b[1],'as',b[7]))
        if b[1]-a[1]>.15: dp.append((b[0],b[9:13],'nb',b[-1],a[1],b[1],'as',b[7]))
        lo+=a[3]>.1; ln+=b[3]>.1
        if b[3]>.1: ls.append((b[0],b[9:13],b[3],b[4],'old',a[3]))
        if b[6]: print('INS',b)
        if b[5]>a[5]: di.append(b[0])
    print('##',f,'n',len(o),'same',same,'LONG',lo,ln,'thru',sum(a[2] for a in o),sum(b[2] for b in n),'over',sum(a[8]>0 for a in o),sum(b[8]>0 for b in n),'died',sum(a[5] for a in o),sum(b[5] for b in n),'max row rise',round(max(v[1]-v[0] for v in row.values()),3),'one bubble max',round(max(v[2] for v in row.values()),3),round(max(v[3] for v in row.values()),3))
    for x in thr: print('  new thru',x)
    for x in dp: print('  deeper',x)
    for x in ls: print('  long',x)
    if di: print('  new died',di)
