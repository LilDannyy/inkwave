import sys,json,array,os
def load(f):
    a=array.array('f'); a.frombytes(open(f,'rb').read()); return a,json.load(open(f+'.json'))
A,ja=load(sys.argv[1]); B,jb=load(sys.argv[2]); n=ja['n']; w=n*4
fa,fb=len(A)//w,len(B)//w
for i in range(min(fa,fb)):
    if A[i*w:i*w+w]!=B[i*w:i*w+w]:
        who=[ja['names'][k] for k in range(n) if A[i*w+k*4:i*w+k*4+4]!=B[i*w+k*4:i*w+k*4+4]]
        print('  DIFF from frame',i,'of',fa,fb,'first',who); 
        for t,j in(('head',ja),('before',jb)): print('    ',t,[e for e in j['ev'] if i-3<=e[0]<=i+2][:8])
        break
else: print('  EQUAL' if fa==fb else '  equal to the shorter %d %d'%(fa,fb))
