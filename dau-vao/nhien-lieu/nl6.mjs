import fs from "node:fs";
import { S, CAT, norm } from "./lib.mjs";
const OUT="out";
const rows=fs.readFileSync(OUT+"/nl-o.tsv","utf8").trim().split("\n").map(l=>l.split("\t")); const H=rows.shift(); const R=rows.map(r=>Object.fromEntries(H.map((k,i)=>[k,r[i]])));
const KINDS=(x)=>{ const r=new Set(); x=norm(x);
  if(/diesel|柴油|gasoil|\bhvo\b|轻柴|0#|-10#/iu.test(x)) r.add("diesel");
  if(/gasoline|\bpetrol\b|汽油|xăng|benzina|gasolina/iu.test(x)) r.add("gasoline");
  if(/\blpg\b|液化气|液化石油气|\bgpl\b|propane/iu.test(x)) r.add("lpg");
  if(/natural[\s-]*gas|天然气|\bcng\b|\blng\b|(?<![\p{L}\p{N}_])ng(?![\p{L}\p{N}_])|methane|燃气|煤层气|oil[\s-]*field\s*gas|associated\s*gas|syngas|coal\s*gas|\bgas\b/iu.test(x)) r.add("gas");
  if(/bio-?gas|沼气|biomass\s*gas/iu.test(x)) r.add("biogas");
  return [...r]; };
const nonD=(k)=>k.split("+").filter(x=>x&&x!=="diesel"&&x!=="hfo"&&x!=="dualfuel"&&x!=="other"&&x!=="");
const tid=(ncc,n,ti)=>`${ncc}|${n}|${ti}`;
const ev=new Map(); // tid -> {Ad,And,Dd,Dnd,Ld,Lnd,Td,Tnd,Tmix}
const get=(t)=>{ if(!ev.has(t)) ev.set(t,{Ad:0,And:0,Dd:0,Dnd:0,Ld:0,Lnd:0,Td:0,Tnd:0,Tmix:0,Ahfo:0}); return ev.get(t); };
for(const r of R){ if(r.bdk==="1") continue; const e=get(tid(r.ncc,r.n,r.ti)); const k=r.kinds||""; const nd=nonD(k); const d=k.includes("diesel");
  const c=r.cls[0];
  if(c==="A"||c==="C"){ if(d&&!nd.length&&!k.includes("hfo")) e.Ad++; else if(nd.length||k.includes("dualfuel")) e.And++; else if(k.includes("hfo")) e.Ahfo++; }
  else if(c==="D"){ if(d&&!nd.length) e.Dd++; else if(nd.length) e.Dnd++; }
  else if(c==="L"){ if(d&&!nd.length) e.Ld++; else if(nd.length) e.Lnd++; }
  else if(c==="T"){ if(d&&!nd.length) e.Td++; else if(d&&nd.length) e.Tmix++; else if(nd.length) e.Tnd++; }
}
const conf=fs.readFileSync(OUT+"/nl-mau-thuan.tsv","utf8").trim().split("\n").slice(1).map(l=>l.split("\t")); const confT=new Map(); for(const c of conf){ confT.set(c[0],(confT.get(c[0])||0)+1); }
const out=[]; const tot={}; const add=(o,k)=>{ tot[o]=tot[o]||{}; tot[o][k]=(tot[o][k]||0)+1; };
const tabs=new Map();
for(const s of S){ if(s.status==="incomplete"||s.role==="controller_maker") continue;
  const recs=[...CAT.fromSupplier(s,[]),...CAT.gensetsOf(s,[])];
  const byT=new Map(); for(const o of recs){ if(!byT.has(o.table)) byT.set(o.table,[]); byT.get(o.table).push(o);} 
  for(const [ti,rs] of byT){ const t=s.specTables[ti]; const n=t.n; const id=tid(s.id,n,ti); const e=ev.get(id)||{Ad:0,And:0,Dd:0,Dnd:0,Ld:0,Lnd:0,Td:0,Tnd:0,Tmix:0,Ahfo:0};
    const url=((s.sources||[]).find(x=>x.n===n)||{}).url||""; const uk=KINDS(String(url).replace(/^[a-z]+:\/\/[^/]+/i,"").replace(/[-_/.+%=&?]+/g," ")).filter(x=>x!=="diesel");
    const recGas=rs.some(o=>o.fuel&&o.fuel!=="diesel");
    const gasSign=!!(e.And||e.Dnd||e.Lnd||e.Tnd||e.Tmix||uk.length||recGas);
    const genNames=new Set(rs.map(o=>o.genset||"").filter(Boolean)); const nkeyConf=conf.filter(c=>c[0]===id).length;
    const O1=e.Ad>0&&!gasSign, O2=O1||(e.Dd>0&&!gasSign), O4=O2||((e.Ld>0||e.Td>0)&&!gasSign);
    const kinds={}; for(const o of rs){ const k=o.kind||"genset"; kinds[k]=(kinds[k]||0)+1; }
    out.push({ncc:s.id,n,ti,nrec:rs.length,engine:kinds.engine||0,alt:kinds.alternator||0,gen:kinds.genset||0,ngen:genNames.size,Ad:e.Ad,Dd:e.Dd,Ld:e.Ld,Td:e.Td,Tnd:e.Tnd,Tmix:e.Tmix,And:e.And,url_khi_xang:uk.join("+"),rec_fuel:[...new Set(rs.map(o=>o.fuel||"∅"))].join("/"),gasSign:gasSign?1:0,xung_dot_khoa:nkeyConf,O1:O1?1:0,O2:O2?1:0,O4:O4?1:0});
    tabs.set(id,rs);
  } }
const sum=(f)=>{ const x=out.filter(f); return {bang:x.length,ncc:new Set(x.map(r=>r.ncc)).size,bg:x.reduce((a,r)=>a+r.nrec,0),dc:x.reduce((a,r)=>a+r.engine,0),dp:x.reduce((a,r)=>a+r.alt,0),tm:x.reduce((a,r)=>a+r.gen,0),xd:x.filter(r=>r.xung_dot_khoa>0).length,xd_bg:x.filter(r=>r.xung_dot_khoa>0).reduce((a,r)=>a+r.nrec,0)} };
console.log("tất cả bảng có bản ghi",sum(()=>true));
console.log("A/C diesel có dấu khí/xăng cùng bảng/trang (gasSign)",sum(r=>r.Ad>0&&r.gasSign));
console.log("O1 (A/C)",sum(r=>r.O1)); console.log("O2 (A/C+D)",sum(r=>r.O2)); console.log("O4 (A/C+D+L+T)",sum(r=>r.O4));
console.log("D diesel mà có dấu khí",sum(r=>r.Dd>0&&r.gasSign)); console.log("L/T diesel có dấu khí",sum(r=>(r.Ld>0||r.Td>0)&&r.gasSign));
console.log("bảng chỉ có T diesel (không A/C/D/L)",sum(r=>r.Td>0&&!r.Ad&&!r.Dd&&!r.Ld&&!r.gasSign));
console.log("bảng có bản ghi không có chữ nhiên liệu nào",sum(r=>!r.Ad&&!r.Dd&&!r.Ld&&!r.Td&&!r.Tnd&&!r.Tmix&&!r.And&&!r.url_khi_xang&&r.rec_fuel==="∅"));
const k=Object.keys(out[0]); fs.writeFileSync(OUT+"/nl-bang-ban-ghi.tsv",k.join("\t")+"\n"+out.map(r=>k.map(c=>r[c]).join("\t")).join("\n")+"\n");
