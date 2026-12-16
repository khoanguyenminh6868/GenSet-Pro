import fs from 'fs';
const d=process.argv[2];
const B=JSON.parse(fs.readFileSync(d+'/suppliers/cn/weichai-power.json','utf8'));
let n=0;
for (const t of B.specTables.filter(t=>t.n>=1015)) {
  const h=t.header[0].split('|').map(s=>s.trim()).filter(Boolean);
  for (const r of t.rows){ const c=r.split('|').map(s=>s.trim()).filter(Boolean); n++;
    const m=c[0]; const suf=(m.match(/\/([0-9])\b/)||[])[1];
    const pr=c[3].split('/'), sb=c[4].split('/');
    const rp=pr[1], rs=sb[1];
    const exp=suf==='5'?'1500':suf==='6'?'1800':'?';
    const flag=(exp==='?'||rp!==exp||rs!==exp)?'  <<<':'';
    const ok = Number(pr[0])<=Number(sb[0]);
    console.log(t.n,m,'prime',c[3],'standby',c[4],'disp',c[1], ok?'':'STBY<PRIME',flag);
  }}
console.log(n,'rows');
