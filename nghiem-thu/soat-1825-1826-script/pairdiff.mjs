import fs from "node:fs"; import path from "node:path";
const [a,b,files]=process.argv.slice(2);
const norm=r=>{const o={...r}; delete o.table; delete o.row; return JSON.stringify(o)};
for(const f of files.split(",")){
  const A=JSON.parse(fs.readFileSync(path.join(a,f+".json"))),B=JSON.parse(fs.readFileSync(path.join(b,f+".json")));
  const mb=new Map(); for(const r of B){const k=norm(r); mb.set(k,(mb.get(k)||0)+1)}
  const rem=[]; for(const r of A){const k=norm(r); const c=mb.get(k)||0; if(c) mb.set(k,c-1); else rem.push(r)}
  const ma=new Map(); for(const r of A){const k=norm(r); ma.set(k,(ma.get(k)||0)+1)}
  const add=[]; for(const r of B){const k=norm(r); const c=ma.get(k)||0; if(c) ma.set(k,c-1); else add.push(r)}
  console.log("\n=== "+f+" rem "+rem.length+" add "+add.length);
  const S=r=>JSON.stringify({g:r.genset,eng:r.model||r.engine,k:r.kind,p:r.power,f:r.freq,specs:(r.specs||[]).map(x=>x.key+"="+x.value),makes:r.makes,other:r.other});
  for(const r of rem) console.log("  - n"+r.n+"/"+r.table+"/"+r.row+" "+S(r).slice(0,420));
  for(const r of add) console.log("  + n"+r.n+"/"+r.table+"/"+r.row+" "+S(r).slice(0,420));
}
