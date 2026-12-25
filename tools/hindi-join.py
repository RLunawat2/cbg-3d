"""Joins translated lists into src/data/content/hi/: python tools/hindi-join.py <folder> texts names explain:feed,digestion,...
A text that an earlier list already has is left out, so every text has one translation."""
import json, sys
folder, *jobs = sys.argv[1:]
have = {k.lower() for k in json.load(open('src/data/content/hi/ui.json', encoding='utf8'))}
for job in jobs:
    out, _, parts = job.partition(':')
    d = {}
    for name in (parts or out).split(','):
        en = {l.split('\t')[0]: l.rstrip('\n').split('\t')[-1] for l in open(f'{folder}/{name}.en.txt', encoding='utf8') if l[0].isdigit()}
        for l in open(f'{folder}/{name}.hi.txt', encoding='utf-8-sig'):
            if l.strip():
                n, h = l.rstrip('\r\n').split('\t')
                d[en[n]] = h.strip()
    d = {k: v for k, v in d.items() if k.lower() not in have}
    have |= {k.lower() for k in d}
    json.dump(d, open(f'src/data/content/hi/{out}.json', 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=1)
    print(out, len(d))
