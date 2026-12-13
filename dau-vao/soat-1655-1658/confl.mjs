// usage: node confl.mjs <newDir> <baseDir> <out.tsv>
import { load } from "./lib.mjs";
import fs from "node:fs";
const [,, nd, bd, out] = process.argv;
const N = await load(nd), B = await load(bd);
const rn = N.records(), rb = B.records();
const K=(m)=>String(m||"").toUpperCase().replace(/[^A-Z0-9]/g,"");
const num=(key,v)=>{ const s=String(v).replace(/,/g,"."); if(key==="cyl"){ const m=s.match(/^\D*(\d{1,2})\b/); return m?+m[1]:null; } if(key==="compr"){ const m=s.match(/(\d+(?:\.\d+)?)\s*[:：]\s*1|^(\d+(?:\.\d+)?)$/); return m?+(m[1]||m[2]):null; } if(key==="disp"){ const m=s.match(/(\d+(?:\.\d+)?)\s*(l|L|litre|liter)?/); if(!m) return null; let x=+m[1]; if(/cc|ml/i.test(s)||x>400) x/=1000; return x; } return null; };
const KEYS=["compr","disp","cyl"];
// index of all engine records by key -> list of {sup,n,key,val}
const idx=new Map();
for(const o of rn.values()){ if(o.kind!=="engine") continue; const ek=K(o.model); for(const s of o.specs||[]) if(KEYS.includes(s.key)){ const v=num(s.key,s.value); if(v==null) continue; const k=ek+"|"+s.key; if(!idx.has(k)) idx.set(k,[]); idx.get(k).push({sup:o.supplierId,n:o.n,v,raw:s.value}); } }
const sigOf=(o)=>JSON.stringify((o.specs||[]).filter(s=>KEYS.includes(s.key)).map(s=>[s.key,s.value]));
const rows=["engine\tkey\tsup\tn\tgia_tri_moi\tcu(base)\tnguon_khac(NCC:giá trị)\tso_nguon_khac\tkhac_het"];
const seen=new Set();
for(const [k,o] of rn){ if(o.kind!=="engine") continue; const b=rb.get(k); const added=!b; for(const s of o.specs||[]){ if(!KEYS.includes(s.key)) continue; const v=num(s.key,s.value); if(v==null) continue; const had=b&&(b.specs||[]).some(t=>t.key===s.key&&num(s.key,t.value)===v); if(had) continue; const ek=K(o.model); const dk=o.supplierId+"|"+o.n+"|"+ek+"|"+s.key; if(seen.has(dk)) continue; seen.add(dk);
  const others=(idx.get(ek+"|"+s.key)||[]).filter(x=>!(x.sup===o.supplierId&&x.n===o.n)); const diffSup=others.filter(x=>x.sup!==o.supplierId);
  const tol=(a,c)=>s.key==="disp"?Math.abs(a-c)/c<0.06:a===c;
  const agree=diffSup.filter(x=>tol(v,x.v)), dis=diffSup.filter(x=>!tol(v,x.v));
  const allDiff=diffSup.length>0&&agree.length===0;
  rows.push([ek,s.key,o.supplierId,o.n,s.value,b?((b.specs||[]).filter(t=>t.key===s.key).map(t=>t.value).join("/")||"∅"):"(bản ghi mới)",diffSup.map(x=>x.sup+":"+x.raw).join(" ; ").slice(0,200),diffSup.length,allDiff?"KHÁC HẾT":(dis.length?"có NCC khác lệch":"")].join("\t")); } }
fs.writeFileSync(out,rows.join("\n")); 
const R=rows.slice(1).map(r=>r.split("\t")); console.log("giá trị compr/disp/cyl mới/đổi:",R.length,"| có NCC khác để so:",R.filter(r=>+r[7]>0).length,"| KHÁC HẾT:",R.filter(r=>r[8]==="KHÁC HẾT").length,"| một nguồn:",R.filter(r=>+r[7]===0).length);
for(const r of R.filter(r=>r[8]==="KHÁC HẾT"||r[8]==="có NCC khác lệch")) console.log(r.join(" | "));
