import json,sys,re
l=[x for x in open('cr.log') if 'ring shown' in x][0]; b=json.loads(l[l.index('['):])
for q in b:
  r=q['pre']['ring'];d=q['died']['at'];print(q['t0'],q['ph'],q['R'] if 'R' in q else '-','ring',r,'died',d,'t',q['died']['t'],'tl',q['tl'])
print([x[:900] for x in open('cr.log') if 'by phase' in x][0])
