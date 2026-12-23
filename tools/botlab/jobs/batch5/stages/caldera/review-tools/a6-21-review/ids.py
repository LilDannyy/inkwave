import json, sys
t = sys.argv[1]
A, B = [[json.loads(l[2:]) for l in open(f'log/{t}-{x}.txt') if l.startswith('P ')] for x in 'ba']
for a, b in zip(A, B):
    if a['h'] != b['h'] and (b['cut'] == 0 or b['asked'] == 0):
        print(a['id'], a['hz'], a['kind'], a['mo'], a['after'], 'before', a['way'], a['lava'], a['end'], a['hand'], a['any'], 'after', b['way'], b['lava'], b['end'], b['hand'], b['any'])
