// Gắn số dòng của tệp nguồn (suppliers/sources/<NCC>/<n>.md) cho từng ô nhiên liệu.
import fs from "node:fs"; import path from "node:path"; import { REPO, norm } from "./lib.mjs";
const rows=fs.readFileSync("out/nl-o.tsv","utf8").trim().split("\n").map(l=>l.split("\t")); const H=rows.shift(); H.push("md_dong");
const nk=(l)=>norm(l).toLowerCase().replace(/[\s|]+/g,"");
const cache=new Map(); const idx=(ncc,n)=>{ const k=ncc+"|"+n; if(cache.has(k)) return cache.get(k); const f=path.join(REPO,"suppliers/sources",ncc,n+".md"); let m=null; if(fs.existsSync(f)){ m=new Map(); fs.readFileSync(f,"utf8").split("\n").forEach((l,i)=>{ const x=nk(l); if(x&&!m.has(x)) m.set(x,i+1); }); } cache.set(k,m); return m; };
let hit=0,tot=0; const out=[H.join("\t")];
for(const r of rows){ const o=Object.fromEntries(H.map((k,i)=>[k,r[i]])); tot++; const m=idx(o.ncc,o.n); let ln=""; if(m){ const key=o.cls[0]==="T"?nk(o.val.replace(/^title:\s*/,"")):nk(o.dong); ln=m.get(key)||""; if(!ln&&o.cls[0]!=="T"){ for(const [k,v] of m){ if(key.length>20&&(k.includes(key)||key.includes(k)&&k.length>20)){ ln=v; break; } } } } if(ln) hit++; out.push(H.map(k=>k==="md_dong"?ln:o[k]).join("\t")); }
fs.writeFileSync("out/nl-o2.tsv",out.join("\n")+"\n"); console.log("có số dòng nguồn",hit,"/",tot);
const byc=new Map(); for(const r of out.slice(1)){ const c=r.split("\t"); const k=c[3][0]; const e=byc.get(k)||{t:0,h:0}; e.t++; if(c[c.length-1]) e.h++; byc.set(k,e);} console.log([...byc]);
