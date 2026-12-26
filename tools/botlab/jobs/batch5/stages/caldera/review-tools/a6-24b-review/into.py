# into.py <name> <before suffix> <after suffix>: into.mjs scene by scene: which are deeper or longer over 0.3 m deep on the second tree
import sys
D='/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-24b-review/log/'; n,x,y=sys.argv[1:4]
A,B=[{q[1]:[float(v) for v in q[2:]] for q in (l.split() for l in open(D+n+'-'+k)) if q and q[0]=='P'} for k in (x,y)]; assert A.keys()==B.keys()
T=lambda M:(max(v[0] for v in M.values()),max(v[1] for v in M.values()),sum(v[1]>0 for v in M.values()),round(sum(v[1] for v in M.values()),2),round(sum(v[2] for v in M.values()),1),sum(v[3]>0 for v in M.values()))
print(n,len(A),'deepest, longest over 0.3, how many, their sum s, s in the boss at all, lava:',T(A),'|',T(B)); w=[(k,A[k],B[k]) for k in A if B[k][0]>max(0.1,A[k][0]+0.03) or B[k][1]>A[k][1]+0.001]
C=[k for k in A if not A[k][3] and not B[k][3]]; print('  dry on both',len(C),'s in the boss at all',round(sum(A[k][2] for k in C),1),round(sum(B[k][2] for k in C),1)); print('  worse',len(w),'better',sum(A[k][0]>max(0.1,B[k][0]+0.03) for k in A)); [print('   ',*q) for q in w if q[2][0]>0.3 or '-v' in sys.argv]
