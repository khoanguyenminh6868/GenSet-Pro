import fs from "node:fs"; import path from "node:path";
const [a,b,outf]=process.argv.slice(2);
const norm=r=>{const o={...r}; delete o.table; delete o.row; return JSON.stringify(o)};
const fa=new Set(fs.readdirSync(a)), fb=new Set(fs.readdirSync(b)); const all=[...new Set([...fa,...fb])].sort();
let out=[],tot={same:0,chg:0,add:0,rem:0};
for(const f of all){ const A=fa.has(f)?JSON.parse(fs.readFileSync(path.join(a,f))):[], B=fb.has(f)?JSON.parse(fs.readFileSync(path.join(b,f))):[];
  const m=new Map(); for(const r of A){const k=norm(r); m.set(k,(m.get(k)||0)+1)}
  const add=[]; for(const r of B){const k=norm(r); const c=m.get(k)||0; if(c) m.set(k,c-1); else add.push(r)}
  const rem=[]; for(const r of A){const k=norm(r); const c=m.get(k)||0; if(c){m.set(k,c-1);rem.push(r)}}
  // m now holds leftovers only for keys not consumed; recompute rem properly
  const m2=new Map(); for(const r of B){const k=norm(r); m2.set(k,(m2.get(k)||0)+1)}
  const rem2=[]; for(const r of A){const k=norm(r); const c=m2.get(k)||0; if(c) m2.set(k,c-1); else rem2.push(r)}
  if(add.length||rem2.length){ out.push(f+"\t+"+add.length+"\t-"+rem2.length); for(const r of add) out.push("  +\t"+r.n+"/"+r.table+"/"+r.row+"\t"+(r.genset||"")+"\t"+JSON.stringify(r.engine||r.spec||"").slice(0,80)); for(const r of rem2) out.push("  -\t"+r.n+"/"+r.table+"/"+r.row+"\t"+(r.genset||"")); }
}
fs.writeFileSync(outf,out.join("\n")); console.log(out.filter(l=>!l.startsWith("  ")).join("\n"));
