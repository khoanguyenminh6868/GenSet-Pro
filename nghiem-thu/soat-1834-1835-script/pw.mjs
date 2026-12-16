import fs from "node:fs"; import path from "node:path";
const [a,b]=process.argv.slice(2);
const idx=d=>{const m=new Map();for(const f of fs.readdirSync(d)){const j=JSON.parse(fs.readFileSync(path.join(d,f),"utf8"));m.set(j.id,j)}return m};
const A=idx(a),B=idx(b); const out=[]; let engs=new Set(), newEng=new Set(), conflict=0;
for(const [id,j] of B){ const x=A.get(id); const pb=(j.fields?.power_kwm||[]), pa=(x?.fields?.power_kwm||[]);
  const ka=new Set(pa.map(p=>JSON.stringify([p.value,p.cond])));
  for(const p of pb){ if(!ka.has(JSON.stringify([p.value,p.cond]))){ engs.add(id); if(!pa.length) newEng.add(id);
     // conflict: existing entry with same rating+rpm but different kwm
     const same=pa.filter(q=>q.value?.rating===p.value?.rating&&q.value?.rpm===p.value?.rpm&&q.value?.kwm!==p.value?.kwm);
     if(same.length){conflict++; }
     out.push([id,p.value.rating,p.value.kwm,p.value.rpm,(p.suppliers||'')+'',(p.src?.supplierId||''),same.map(q=>q.value.kwm).join('/')].join("\t"))}}}
console.log('engines with new power_kwm',engs.size,'(no power_kwm before:',newEng.size,') entries',out.length,'conflicting-with-existing',conflict);
fs.writeFileSync(process.argv[4]||'out/pw.tsv',out.join("\n"));
