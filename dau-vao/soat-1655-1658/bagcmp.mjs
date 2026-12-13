// usage: node bagcmp.mjs <newDir> <baseDir> <supplierId> <out.tsv>   so theo URL nguồn, bỏ vai (engine/alternator)
import { load } from "./lib.mjs";
import fs from "node:fs";
const [,, nd, bd, sup, out] = process.argv;
const N = await load(nd), B = await load(bd);
const rn = N.records(), rb = B.records();
const srcMap=(side)=>{ const s=side.S.find(x=>x.id===sup); const m=new Map(); for(const x of s.sources||[]) m.set(x.n,x.url); return m; };
const sn=srcMap(N), sb=srcMap(B);
const norm=(v)=>String(v).toLowerCase().replace(/\s+/g,"").replace(/@(open|enclosed)$/,"");
const pw=(o)=>["prime","standby","rated"].map(k=>o.power?.[k]?`${k}:${o.power[k].kVA??"·"}kVA/${o.power[k].kW??"·"}kW`:"").filter(Boolean);
const bagOf=(side,recs,srcm)=>{ const by=new Map(); for(const o of recs.values()){ if(o.supplierId!==sup) continue; const u=srcm.get(o.n)||("n"+o.n); if(!by.has(u)) by.set(u,{ns:new Set(),recs:[]}); by.get(u).ns.add(o.n); by.get(u).recs.push(o);} const res=new Map(); for(const [u,{ns,recs:l}] of by){ const m=new Map(); const add=(k,v)=>{ if(v===""||v==null) return; if(!m.has(k)) m.set(k,new Set()); m.get(k).add(norm(v)); }; for(const o of l){ for(const s of o.specs||[]) add(s.key,s.value); for(const e of o.encSpecs||[]) add(e.key+"@"+e.build,e.value); for(const p of pw(o)) add("POWER."+p.split(":")[0],p.split(":")[1]); add("freq",o.freq); for(const mm of o.makes||[]) add("make",mm.name); add("model."+o.kind,o.model); add("genset",o.genset); add("fuel",o.fuel); add("other",o.other);} res.set(u,{ns:[...ns],m}); } return res; };
const A=bagOf(B,rb,sb), Bg=bagOf(N,rn,sn);
const tsv=["url\tn_cu\tn_moi\tloai\tkhoa\tcu\tmoi"]; const stat={only_old:[],only_new:[],same:0,changed:0};
for(const [u,a] of A){ const b=Bg.get(u); if(!b){ stat.only_old.push(u+" "+a.ns); tsv.push([u,a.ns,"","CHỈ CŨ","","",""].join("\t")); continue; } let ch=0; for(const k of new Set([...a.m.keys(),...b.m.keys()])){ const x=[...(a.m.get(k)||[])], y=[...(b.m.get(k)||[])]; const lost=x.filter(v=>!y.includes(v)), add=y.filter(v=>!x.includes(v)); if(lost.length||add.length){ ch++; tsv.push([u,a.ns,b.ns,lost.length&&add.length?"ĐỔI":lost.length?"MẤT":"THÊM",k,lost.join(";"),add.join(";")].join("\t")); } } if(ch) stat.changed++; else stat.same++; }
for(const [u,b] of Bg) if(!A.has(u)){ stat.only_new.push(u+" "+b.ns); tsv.push([u,"",b.ns,"CHỈ MỚI","","",""].join("\t")); }
fs.writeFileSync(out,tsv.join("\n"));
console.log(sup,"URL cũ",A.size,"mới",Bg.size,"| giống",stat.same,"đổi",stat.changed,"| chỉ cũ",stat.only_old.length,"chỉ mới",stat.only_new.length);
const c={}; for(const r of tsv.slice(1)){ const f=r.split("\t"); if(["MẤT","ĐỔI","THÊM"].includes(f[3])){ const k=f[3]+" "+f[4]; c[k]=(c[k]||0)+1; } } console.log(JSON.stringify(c));
