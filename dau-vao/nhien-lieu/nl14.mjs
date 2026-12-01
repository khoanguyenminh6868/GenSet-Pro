import fs from "node:fs"; import { S, CAT } from "./lib.mjs";
const act=S.filter(s=>s.status!=="incomplete"); const built=CAT.build(act);
const fm=new Map(); for(const e of built.engines) for(const u of e.uses){ const k=`${u.supplierId}|${e.key}||${CAT.keyOf(u.line||(u.lines?.rows||[]).join(" "))}`; if(!fm.has(k)||u.fuel) fm.set(k,u.fuel||""); }
const A=JSON.parse(fs.readFileSync("run/base.json","utf8")); const noAlt=(k)=>{const p=String(k).split("|");p[2]="";return p.join("|")};
let tot=0,tag=0,gs=0,untag=0,miss=0; const by=new Map();
for(const v of Object.values(A)) for(const r of v.top||[]){ tot++; const f=fm.get(noAlt(r)); if(f===undefined){ miss++; continue;} if(f==="gasoline"||f==="dual"){ tag++; } else { untag++; const s=noAlt(r).split("|")[0]; by.set(s,(by.get(s)||0)+1);} }
console.log("top30 của 28 gói xăng (gốc): dòng",tot,"có fuel xăng/dual",tag,"không ghi fuel",untag,"không tra được",miss);
console.log("NCC của dòng không ghi fuel",[...by].sort((a,b)=>b[1]-a[1]).slice(0,12).join(" ; "));
