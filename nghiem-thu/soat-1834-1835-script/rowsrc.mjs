import fs from 'fs';
const d=process.argv[2];
const B=JSON.parse(fs.readFileSync(d+'/suppliers/cn/weichai-power.json','utf8'));
const D=JSON.parse(fs.readFileSync(d+'/suppliers/datasheets/weichai-power.json','utf8'));
let bad=0,tot=0;
for (const arr of [B.specTables.filter(t=>t.n>=1015), D.filter(t=>t.n>=1015)]) {
 for (const t of arr){ const src=fs.readFileSync(`${d}/suppliers/sources/weichai-power/${t.n}.md`,'utf8').split('\n').map(s=>s.trim());
  const set=new Set(src);
  for (const l of [...t.header,...t.rows]){tot++; if(!set.has(l.trim())){bad++;console.log('NOT IN SOURCE',t.n,l)}}
 }}
console.log('lines',tot,'not in source',bad);
// which source rows (table-like) not in tables
const used=new Set(); for (const t of B.specTables.filter(t=>t.n>=1015)) {used.add(t.n+'|'+t.header[0]); for(const r of t.rows) used.add(t.n+'|'+r)}
for (const n of [1015,1016,1017,1018,1019,1020]){ const src=fs.readFileSync(`${d}/suppliers/sources/weichai-power/${n}.md`,'utf8').split('\n').filter(l=>/^\| .*\//.test(l)&&/\d/.test(l));
 for(const l of src) if(!used.has(n+'|'+l.trim())) console.log('source row not in table', n, l)}
