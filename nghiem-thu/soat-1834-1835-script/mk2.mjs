import fs from "node:fs"; import path from "node:path";
const [d,listf]=process.argv.slice(2);
const L=new Set(fs.readFileSync(listf,"utf8").split("\n").filter(Boolean).map(s=>s.replace(/[^A-Za-z0-9._-]/g,'')));
let n=0,bad=0;
for(const f of fs.readdirSync(d)){ if(!f.startsWith('engine-'))continue; const j=JSON.parse(fs.readFileSync(path.join(d,f),"utf8"));
 const model=j.id.replace('engine:',''); if(!(L.has(model.replace(/[^A-Za-z0-9._-]/g,''))))continue;
 const g={}; for(const p of (j.fields?.power_kwm||[])){ if(!p.maker||!p.value?.rating||!p.value.rpm)continue; const k=p.value.rating+"@"+p.value.rpm; (g[k]=g[k]||new Map()).set(p.src?.supplierId+":"+p.value.kwm,p.value.kwm) }
 for(const [k,m] of Object.entries(g)){ const vals=new Set(m.values()); if(vals.size>1){bad++;console.log('MAKER CONFLICT',j.id,k,[...m.keys()].join(' | '))} n++ } }
console.log('maker groups (rpm known)',n,'conflicting',bad);
