// Dòng nguồn (suppliers/sources/<NCC>/<n>.md) ghi nhiên liệu mà KHÔNG nằm trong specTables của đúng NCC + n.
import fs from "node:fs"; import path from "node:path";
import { S, REPO, norm, nl, TYPELAB, cellsOf } from "./lib.mjs";
const OUT="out";
const KINDS=(x)=>{ const r=new Set(); x=norm(x);
  if(/diesel|柴油|gasoil|gasóleo|gasolio|gazole|\bhvo\b|轻柴|0#|-10#/i.test(x)) r.add("diesel");
  if(/gasoline|\bpetrol\b|汽油|xăng|benzina|gasolina/i.test(x)) r.add("gasoline");
  if(/\blpg\b|液化气|液化石油气|\bgpl\b|propane/i.test(x)) r.add("lpg");
  if(/natural[\s-]*gas|天然气|\bcng\b|\blng\b|(?<![\p{L}\p{N}_])ng(?![\p{L}\p{N}_])|methane|燃气|煤层气|oil[\s-]*field\s*gas|associated\s*gas|syngas|coal\s*gas|\bgas\b/iu.test(x)) r.add("gas");
  if(/bio-?gas|沼气|biomass\s*gas/i.test(x)) r.add("biogas");
  if(/\bhfo\b|heavy\s*fuel|fuel\s*oil|\bmdo\b|\bldo\b|380\s*cst|180\s*cst/i.test(x)) r.add("hfo");
  if(/dual[\s-]*fuel|bi-?fuel|双燃料/i.test(x)) r.add("dualfuel");
  return [...r].sort().join("+"); };
const LABEL_LINE=/^[\s\-*•●▪·>#]*\**\s*(fuel(?:\s*(?:type|kind|used|grade|system))?|type\s*of\s*fuel|燃料(?:种类|类型)?|燃油(?:种类|类型|规格|牌号)?|燃气(?:种类|类型)|nhiên liệu|combustible|carburant|kraftstoff|brennstoff)\s*\**\s*[:：]\s*\**\s*(.+)$/i;
const norml=(l)=>norm(l).toLowerCase().replace(/[\s|]+/g,"");
const rows=[]; let files=0, miss=0;
const tabsOf=(s)=>{ const m=new Map(); for(const t of s.specTables||[]){ const k=t.n; const set=m.get(k)||new Set(); for(const l of [...(t.header||[]),...(t.rows||[]),t.title||""]) set.add(norml(l)); m.set(k,set);} return m; };
for (const s of S) {
  const dir=path.join(REPO,"suppliers/sources",s.id); if(!fs.existsSync(dir)) continue;
  const tm=tabsOf(s);
  for (const f of fs.readdirSync(dir)) { if(!f.endsWith(".md")) continue; const n=+f.slice(0,-3); files++;
    const txt=fs.readFileSync(path.join(dir,f),"utf8").split("\n"); const set=tm.get(n)||new Set();
    txt.forEach((l,i)=>{ if(l.length>600) return; const x=l.trim(); if(!x) return;
      let cls=null,label="",val="";
      if(x.startsWith("|")){ const cs=cellsOf(x); for(let k=0;k<cs.length;k++){ if(TYPELAB.test(nl(cs[k]))){ const v=cs.slice(k+1).filter(c=>norm(c)).join(" | "); if(KINDS(v)){ cls="Q ô nhãn nhiên liệu trong dòng bảng của tệp nguồn"; label=nl(cs[k]); val=v; break; } } } }
      else { const m=x.match(LABEL_LINE); if(m && KINDS(m[2])){ cls="X dòng chữ 'nhãn: giá trị' ngoài bảng"; label=nl(m[1]); val=m[2]; } }
      if(!cls) return;
      const inTab=set.has(norml(x)); rows.push({ncc:s.id,n,dong:i+1,cls,inTab:inTab?1:0,label,val:norm(val).slice(0,70),kinds:KINDS(val),text:norm(x).slice(0,140)});
    });
  }
}
console.log("tệp nguồn",files,"dòng",rows.length);
const g=(fn,arr=rows)=>{const m=new Map();for(const r of arr){const k=fn(r);m.set(k,(m.get(k)||0)+1)}return [...m].sort((a,b)=>b[1]-a[1])};
console.log(g(r=>r.cls+" | inTab="+r.inTab));
const out=rows.filter(r=>!r.inTab); console.log("ngoài specTables:",out.length,g(r=>r.ncc+" "+r.cls[0]+" "+r.kinds,out).slice(0,50));
const k=["ncc","n","dong","cls","inTab","label","val","kinds","text"];
fs.writeFileSync(OUT+"/nl-nguon.tsv",k.join("\t")+"\n"+rows.map(r=>k.map(c=>String(r[c]).replace(/\t/g," ")).join("\t")).join("\n")+"\n");
