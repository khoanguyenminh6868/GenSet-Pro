import fs from "node:fs"; import { S, CAT } from "./lib.mjs";
const rd=(f)=>{ const rows=fs.readFileSync(f,"utf8").trim().split("\n").map(l=>l.split("\t")); const H=rows.shift(); return rows.map(r=>Object.fromEntries(H.map((k,i)=>[k,r[i]]))); };
const R=rd("out/nl-o.tsv"); const tid=(r)=>`${r.ncc}|${r.n}|${r.ti}`;
const kcls=(k)=>{ const a=k.split("+").filter(Boolean); const nd=a.filter(x=>!["diesel","hfo","dualfuel","other"].includes(x)); return a.includes("diesel")&&nd.length?"mix":a.includes("diesel")?"diesel":nd.length?"nd":a.includes("hfo")?"hfo":"-"; };
// bảng lẫn nhiều nhiên liệu trong chính ô của bảng (A,C,D,L,O)
const T=new Map(); for(const r of R){ if(!"ACDLO".includes(r.cls[0])) continue; const e=T.get(tid(r))||new Set(); e.add(kcls(r.kinds)); T.set(tid(r),e); }
const mixT=[...T].filter(([t,e])=>(e.has("diesel")&&e.has("nd"))||e.has("mix")); console.log("bảng có ô diesel và ô khí/xăng cùng bảng (A/C/D/L/O):",mixT.length,"NCC",new Set(mixT.map(x=>x[0].split("|")[0])).size);
const mixA=mixT.filter(([t])=>R.some(r=>tid(r)===t&&"AC".includes(r.cls[0]))); console.log("  trong đó có ô nhãn nhiên liệu (A/C):",mixA.length);
fs.writeFileSync("out/nl-bang-lan.tsv","bang\tcac_loai\n"+mixT.map(([t,e])=>t+"\t"+[...e].join("+")).join("\n")+"\n");
// phạm vi A/C: số tổ máy / khoá động cơ mỗi bảng
const sc=new Map();
for(const s of S){ if(s.status==="incomplete"||s.role==="controller_maker") continue; const by=new Map(); for(const o of [...CAT.fromSupplier(s,[]),...CAT.gensetsOf(s,[])]){ const e=by.get(o.table)||{g:new Set(),e:new Set(),n:0}; if(o.genset) e.g.add(CAT.keyOf(o.genset)); if(o.kind==="engine"&&o.model) e.e.add(CAT.keyOf(o.model)); e.n++; by.set(o.table,e);} for(const [ti,e] of by) sc.set(`${s.id}|${s.specTables[ti].n}|${ti}`,e); }
const AC=R.filter(r=>"AC".includes(r.cls[0])); const bt=[...new Set(AC.map(tid))]; const cat={}; const rowT=new Set(AC.filter(r=>r.scope==="dòng").map(tid));
for(const t of bt){ const e=sc.get(t); let k; if(!e) k="không có bản ghi"; else if(e.g.size<=1&&e.e.size<=1) k="1 tổ máy / 1 động cơ"; else if(e.g.size<=1) k="1 tổ máy, nhiều động cơ"; else k="nhiều tổ máy ("+(e.g.size<=5?"2–5":"> 5")+")"; cat[k]=(cat[k]||0)+1; }
console.log("bảng có ô A/C:",bt.length,cat);
const perN=new Map(); for(const r of AC){ const k=r.ncc; const e=perN.get(k)||{o:0,t:new Set()}; e.o++; e.t.add(tid(r)); perN.set(k,e);} 
const ncc=[...perN].map(([k,e])=>{ const ts=[...e.t]; const kinds=new Set(AC.filter(r=>r.ncc===k).map(r=>r.kinds)); const sh=ts.map(t=>sc.get(t)).filter(Boolean); return k+": "+e.o+" ô / "+ts.length+" bảng / "+sh.reduce((a,x)=>a+x.n,0)+" bản ghi; "+[...kinds].join(", ")+"; tổ máy/bảng tối đa "+Math.max(0,...sh.map(x=>x.g.size)); }); console.log(ncc.join("\n"));
