import json,os,glob
T='tai/pdf-dot-3/text/lees-power/'
ds=json.load(open('a4/suppliers/datasheets/lees-power.json'))
byn={x['n']:x for x in ds}
src='a4/suppliers/sources/lees-power/'
files=[f for f in os.listdir(T) if f.endswith('.txt') and not f.endswith('.layout.txt')]
idx={}
for f in files:
    t=open(T+f,encoding='utf8').read().strip()
    idx.setdefault(t,[]).append(f)
rows=[l.rstrip('\n').split('\t') for l in open('d34.tsv')]
ns=sorted({int(r[1].split('|')[0]) for r in rows if r[0] in('them','o-ban-ghi-them','mat')})
out={};bad=[]
for n in ns:
    md=open(src+f'{n}.md',encoding='utf8').read()
    body=md.split('\n\n',1)[1].strip()
    fs=idx.get(body)
    if not fs: bad.append(n);continue
    out[n]=sorted(fs)[0][:-4]
print(len(out),'bad',bad)
json.dump(out,open('nmap.json','w'))
