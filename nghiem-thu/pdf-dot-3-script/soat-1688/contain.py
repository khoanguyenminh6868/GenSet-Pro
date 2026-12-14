import os,re,json
exec(open('verify.py').read().split('res=collections.Counter()')[0].split("T='tai")[0])  # imports
T='tai/pdf-dot-3/text/lees-power/'
src=open('verify.py').read()
# lấy hàm ext từ verify.py
ns={}
exec("import re,collections\n"+src[src.index('def ext(L):'):src.index('res=collections.Counter()')],ns)
ext=ns['ext']
files=[f for f in os.listdir(T) if f.endswith('.txt') and not f.endswith('.layout.txt')]
texts={f:open(T+f,encoding='utf8').read().split('\n') for f in files}
def model(L):
    for l in L:
        m=re.match(r'^\|\s*MODEL:?\s*\|\s*(\S+)',l)
        if m: return m.group(1)
def full(L):
    e={k:list(v) for k,v in ext(L).items()}
    t='\n'.join(L)
    # công suất: 4 số theo thứ tự trang trong 40 dòng sau "| MODEL |"
    i=next((i for i,l in enumerate(L) if re.match(r'^\|\s*MODEL\s*\|',l)),0)
    nums=[]
    for l in L[i:i+22]:
        for m in re.finditer(r'\|\s*(kVA|kW)\s*\|\s*(\d+(?:\.\d+)?)',l): nums.append((m.group(1),m.group(2)))
        m=re.match(r'^\|\s*Power\s*\|\s*Prime\s*\|\s*(\d+)',l)
        if m: nums.append(('kW',m.group(1)))
    e['power']=[' '.join(a+b for a,b in nums)]
    for k,rx in (('bore',r'Bore x Stroke \| mm \| (\S+)'),('disp',r'^\| Displacement \| L \| (\S+)|^Displacement[….]+(\S+?)L?\b'),('compr',r'Compression [Rr]atio(?: \| |[….]+ ?)(\d[\d.]*:1)'),('oil',r'Lube Oil Capacity \| L \| (\S+)'),('engmodel',r'^\| Engine Model \| (\S+)|^\| Model[….]+(\S+) \|'),('cyl',r'Cylinder No\.& Configuration \| ([^|]+)')):
        for l in L:
            m=re.search(rx,l)
            if m: e[k]=e.get(k,[])+[next(g for g in m.groups() if g)]
    return e
nm=json.load(open('nmap.json'))
for n in range(1666,1673):
    f=nm[str(n)]+'.txt'; g=model(texts[f]); A=full(texts[f])
    for s in files:
        if s==f or model(texts[s])!=g: continue
        B=full(texts[s]); common=[k for k in B if k in A and k not in('hz',)]
        diff=[(k,A[k][:2],B[k][:2]) for k in common if re.sub(r'\s','',str(A[k][0])).lower().rstrip('l')!=re.sub(r'\s','',str(B[k][0])).lower().rstrip('l')]
        onlyB=[k for k in B if k not in A and k!='vreg_same_line']
        print(n,g,'chung',len(common),'khác',diff,'| chỉ ở tờ kia:',onlyB,'| chỉ ở bản nạp:',[k for k in A if k not in B and k!='vreg_same_line'])
