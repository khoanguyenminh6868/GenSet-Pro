exec(open('verify.py').read().split('print("======= phần 2')[0].replace('print(sorted(res.items()))','').replace('for x in bad[:60]: print(x)','').replace('print(len(bad))',''))
import collections
# các bản ghi có ô thêm
byk={}
for r in raw:
    k=key(r)
    k='|'.join(map(str,k))
    while k in byk: k+='#'
    byk[k]=r
keys=sorted({r[1] for r in added})
probs=collections.Counter(); out=[]
def hz_of(e): 
    h=set(e.get('hz',[])); return h
def norm(g): return re.sub(r'[^A-Z0-9]','',g.upper())
for k in keys:
    n=int(k.split('|')[0]); r=byk[k]; L=txt(n); e=ext(L); c=cells(r)
    # genset ↔ MODEL
    models={norm(m) for m in e.get('model',[])}
    if norm(r['genset']) not in models: probs['genset!=MODEL']+=1; out.append((k,'MODEL',e.get('model')))
    # freq
    hz=e.get('hz',[]); 
    if r.get('freq') and str(r['freq']) not in hz: probs['freq!=Hz tờ']+=1; out.append((k,'freq',r.get('freq'),hz))
    sp=e.get('speed',[])
    exp={'50':'1500','60':'1800'}.get(hz[0] if hz else '')
    if exp and sp and sp[0]!=exp: probs['speed!=Hz']+=1; out.append((k,'speed/hz',sp,hz))
    # voltage vs hz: 50Hz không được có chuỗi 208/120 ; 60Hz không có 230/400
    v=e.get('voltage',[''])[0] if e.get('voltage') else ''
    if hz and hz[0]=='50' and re.search(r'208/120|120/208|220/127',v): probs['volt60-trên-50Hz']+=1; out.append((k,'volt',v,hz))
    if hz and hz[0]=='60' and re.search(r'230/400',v): probs['volt50-trên-60Hz']+=1; out.append((k,'volt',v,hz))
    # fuel đơn điệu
    f=[ (float(c[x][0]) if x in c else None) for x in('spec.fuel','spec.fuel75','spec.fuel50')]
    if all(x is not None for x in f) and not (f[0]>f[1]>f[2]): probs['fuel-không-đơn-điệu']+=1; out.append((k,'fuel',f))
    # omissions: tờ có số mà bản ghi không có ô
    for ek,ck in (('voltage','spec.voltage'),('speed','spec.speed'),('fuel100','spec.fuel'),('fuel75','spec.fuel75'),('fuel50','spec.fuel50'),('excit','spec.excit'),('avr','spec.avr'),('insul','spec.insul'),('vreg','spec.vreg')):
        if e.get(ek) and ck not in c: probs['thiếu-ô:'+ck]+=1; out.append((k,'thieu',ck,e[ek]))
    # unit
    for ck in('spec.fuel','spec.fuel75','spec.fuel50'):
        if ck in c and (c[ck][1] or '').lower()!='l/h': probs['donvi-fuel']+=1; out.append((k,'donvi',ck,c[ck]))
print(len(keys),dict(probs))
for x in out[:40]: print(x)
json.dump(out,open('out2.json','w'),ensure_ascii=False)
