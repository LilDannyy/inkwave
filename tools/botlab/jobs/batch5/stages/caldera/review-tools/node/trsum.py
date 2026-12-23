import sys,json
for l in sys.stdin:
    if l[:4] in('PASS','FAIL'):
        i=l.find('  {'); d=json.loads(l[i+2:]) if i>0 else {}
        k={a:d[a] for a in ('n','own','over05s','withAFrameNotRefused','seams','widestSeam','moved','held','spells','over02s','simT') if a in d and not isinstance(d[a],list)}
        print(l[:4], l[5:min(i,95)], k)
        if l[:4]=='FAIL':
            for a in('lava','bad','tooFar','fro','net','pressed','open'):
                for e in (d.get(a) or [])[:3] if isinstance(d.get(a),list) else []:
                    e=dict(e); e.pop('trail',None); tr=e.pop('tr',None); print('      ',a,json.dumps(e)[:330]); [print('            ',*t) for t in (tr or [])]
    elif l.strip(): print(l[:300].rstrip())
