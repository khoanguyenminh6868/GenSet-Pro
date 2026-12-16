import fs from "node:fs"; import path from "node:path";
const [a,b,tag]=process.argv.slice(2);
const skip=new Set(["table","row","hash","n","line"]);
const leaves=(o,p,out)=>{ if(Array.isArray(o)) o.forEach((x,i)=>leaves(x,p+"[]",out)); else if(o&&typeof o==="object"){ for(const k of Object.keys(o).sort()){ if(skip.has(k))continue; leaves(o[k],p+"."+k,out)} } else out.push(p+"="+JSON.stringify(o)); };
const idx=d=>{const m=new Map();for(const f of fs.readdirSync(d)){const j=JSON.parse(fs.readFileSync(path.join(d,f),"utf8"));m.set(j.id||f,{f,j})}return m};
const A=idx(a),B=idx(b); let lost=0,added=0,docsChg=0,onlyA=0,onlyB=0; const byField={}, rows=[]; const engines=new Set();
for(const [id,{j}] of B){ const x=A.get(id); if(!x){onlyB++;continue}
  const la=[],lb=[]; leaves(x.j,"",la); leaves(j,"",lb);
  const sa=new Map(),sb=new Map(); la.forEach(v=>sa.set(v,(sa.get(v)||0)+1)); lb.forEach(v=>sb.set(v,(sb.get(v)||0)+1));
  let ch=false; for(const [v,c] of sb){ const d=c-(sa.get(v)||0); if(d>0){ added+=d; ch=true; const f=v.split("=")[0]; byField[f]=(byField[f]||0)+d; rows.push(["+",id,v].join("\t")) } }
  for(const [v,c] of sa){ const d=c-(sb.get(v)||0); if(d>0){ lost+=d; ch=true; rows.push(["-",id,v].join("\t")) } }
  if(ch){docsChg++; engines.add(id)} }
for(const id of A.keys()) if(!B.has(id)) onlyA++;
console.log(tag,'docs A',A.size,'B',B.size,'doc đổi giá trị',docsChg,'mất doc',onlyA,'thêm doc',onlyB,'leaf mất',lost,'leaf thêm',added);
console.log(JSON.stringify(byField));
fs.writeFileSync(`out/stdleaf-${tag}.tsv`,rows.join("\n"));
