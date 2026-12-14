# Mã riêng của phiên soát #1688: so MỌI ô thêm (a3 d6d0b3b87 → a4 130faabcf) với chữ tờ nhánh pdf-dot-3/tai.
import json,re,collections,sys
T='tai/pdf-dot-3/text/lees-power/'
nm=json.load(open('nmap.json'))
raw=json.load(open('a4.raw.json')); raw3=json.load(open('a3.raw.json'))
def ws(s): return re.sub(r'\s+','',s)
def key(r): return (r['n'],r['kind'],r['model'],r.get('genset') or '',r.get('freq') or '')
r3={key(r):r for r in raw3}
def cells(r):
    m={}
    for s in r.get('specs') or []:
        m['spec.'+s['key']+('|'+s['build'] if s.get('build') else '')]=(s['value'],s.get('unitCell'))
    for lvl,p in (r.get('power') or {}).items():
        for u in('kVA','kW'):
            if p and p.get(u) is not None: m[f'power.{lvl}.{u}']=(str(p[u]),u)
    return m
def txt(n): return open(T+nm[str(n)]+'.txt',encoding='utf8').read().split('\n')
def cellval(l,label,unit=None):
    pass
def ext(L):
    """Ô sheet tự đọc bằng regex riêng. Trả dict key -> list giá trị (chuỗi nguyên văn)."""
    o=collections.defaultdict(list)
    pend=None
    for i,l in enumerate(L):
        m=re.match(r'^\|\s*Voltage\s*\|\s*V\s*\|\s*([^|]*?)\s*(?:\||$)',l)
        if m: o['voltage'].append(m.group(1))
        if re.match(r'^\|\s*Pf\.0\.8\s*\|\s*Voltage\s*$',l) and i+1<len(L):
            m=re.match(r'^\|\s*V\s*\|\s*([^|]*?)\s*(?:\||$)',L[i+1])
            if m: o['voltage'].append(m.group(1))
        m=re.match(r'^\|\s*Rated speed\s*\|\s*rpm\s*\|\s*([^|]*?)\s*(?:\||$)',l)
        if m: o['speed'].append(m.group(1))
        m=re.match(r'^\|\s*Hz\s*\|\s*(\d+)\s*(?:\||$)',l) or re.match(r'^\|\s*Frequency\s*\|\s*Hz\s*\|\s*(\d+)\s*(?:\||$)',l)
        if m: o['hz'].append(m.group(1))
        m=re.match(r'^\|\s*MODEL:?\s*\|\s*(\S+)',l)
        if m: o['model'].append(m.group(1))
        m=re.match(r'^\|\s*Fuel Consumption (\d+)% load\s*\|\s*L/H\s*\|\s*([^|]*?)\s*(?:\||$)',l)
        if m: o['fuel'+m.group(1)].append(m.group(2))
        m=re.match(r'^\|\s*Fuel\s*\|\s*Consumption\s*\|\s*(\d+)%\s*load',l)
        if m: pend=m.group(1); continue
        if pend:
            m=re.match(r'^\|\s*L/H\s*\|\s*([^|]*?)\s*(?:\||$)',l)
            if m: o['fuel'+pend].append(m.group(1))
            pend=None
        m=re.match(r'^.*?At (\d+)% of power rating[….\s]*([\d.]+)\s*(?:\(L/h\))?',l)
        if m: o['fuel'+m.group(1)].append(m.group(2))
        m=re.match(r'^\|\s*Exciter type\s*\|\s*([^|]*?)\s*(?:\||$)',l)
        if m: o['excit'].append(m.group(1))
        m=re.match(r'^\|\s*Voltage regulator\s*\|\s*([^|]*?)\s*(?:\||$)',l)
        if m: o['avr'].append(m.group(1))
        m=re.match(r'^\|\s*Insulation\s*\|\s*([^|]*?)\s*(?:\||$)',l)
        if m: o['insul'].append(m.group(1))
        m=re.match(r'^\|\s*Voltage regulation, no-load to\s*\|\s*([^|]*?)\s*(?:\||$)',l)
        if m:
            if i+1<len(L):
                m2=re.match(r'^[^|]*\|\s*([^|]*?)\s*(?:\||$)',L[i+1].split('|',1)[1] and L[i+1][L[i+1].index('|'):]) if '|' in L[i+1] else None
                m2=re.match(r'^[^|]*\|[^|]*\|\s*([^|]*?)\s*(?:\||$)',L[i+1])
                if m2: o['vreg'].append(m2.group(1))
            o['vreg_same_line'].append(m.group(1))
    return o
res=collections.Counter(); bad=[]
spec_map={'voltage':'spec.voltage','speed':'spec.speed','fuel100':'spec.fuel','fuel75':'spec.fuel75','fuel50':'spec.fuel50','excit':'spec.excit','avr':'spec.avr','insul':'spec.insul','vreg':'spec.vreg'}
rows=[l.rstrip('\n').split('\t') for l in open('d34.tsv')]
added=[r for r in rows if r[0] in('them','o-ban-ghi-them')]
for t,k,c,a,b in added:
    n=int(k.split('|')[0]); L=txt(n); e=ext(L)
    cap=c.replace('spec.','')
    if c.startswith('spec.'):
        ek={'fuel':'fuel100'}.get(cap,cap)
        vals=e.get(ek,[])
        # b = "value [unit]"
        mm=re.match(r'^(.*?)(?: \[(.*)\])?$',b,re.S); v,u=mm.group(1),mm.group(2)
        ok=[x for x in vals if ws(x)==ws(v)]
        st='ok' if ok else 'KHAC'
        if len(set(ws(x) for x in vals))>1: st+='+nhieu-gia-tri'
        if cap.startswith('fuel') and u and u.lower()!='l/h': st+='+donvi?'
        if cap=='speed' and u and u.lower() not in('rpm',): st+='+donvi?'
        res[(cap,st)]+=1
        if not ok or 'donvi' in st: bad.append((k,c,b,vals))
    else:
        res[('power',t)]+=1
print(sorted(res.items()))
print(len(bad))
for x in bad[:60]: print(x)
json.dump(bad,open('bad.json','w'),ensure_ascii=False)

print("======= phần 2: engine/power/hz/model/omissions")
byk={key(r):r for r in raw}
def sheet_lines(n): return txt(n)
# power ext: kVA/kW standby/prime -> own parse from layout and plain text
def power_lines(L):
    return [l for l in L if re.search(r'(?i)standby|prime|\|\s*kVA\s*\||\|\s*kW\s*\|',l)][:14]
newn=[1666,1667,1668,1669,1670,1671,1672]
pw=collections.defaultdict(dict)
for t,k,c,a,b in added:
    if c.startswith('power') and t in ('them','o-ban-ghi-them'): pw[k][c]=b
for k,d in pw.items():
    n=int(k.split('|')[0])
    print(k,d)
