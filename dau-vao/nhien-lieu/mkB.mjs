import fs from "node:fs"; import { S, CAT } from "./lib.mjs";
const rd=(f)=>{ const rows=fs.readFileSync(f,"utf8").trim().split("\n").map(l=>l.split("\t")); const H=rows.shift(); return rows.map(r=>Object.fromEntries(H.map((k,i)=>[k,r[i]]))); };
const B=rd("out/nl-bang-ban-ghi.tsv"); const bt=new Map(B.map(r=>[`${r.ncc}|${r.n}|${r.ti}`,r]));
const keys=new Set(rd("out/nl-to-hang-cot.tsv").filter(o=>o.khoa&&/diesel/i.test(o.gia_tri)).map(o=>o.khoa));
const m=JSON.parse(fs.readFileSync("out/fueltab-O1.json","utf8")); let add=0, skipGas=0;
for(const s of S){ if(s.status==="incomplete"||s.role==="controller_maker") continue; for(const o of CAT.fromSupplier(s,[])){ if(o.kind!=="engine"||!o.model||!keys.has(CAT.keyOf(o.model))) continue; const t=`${s.id}|${o.n}|${o.table}`; const r=bt.get(t); if(r&&+r.gasSign){ skipGas++; continue;} if(o.fuel) continue; m[`${t}|${CAT.keyOf(o.model)}`]=1; add++; } }
fs.writeFileSync("out/fueltab-B.json",JSON.stringify(m)); console.log("B: thêm",add,"bản ghi động cơ theo khoá Volvo Penta; bỏ",skipGas,"vì bảng có dấu khí/xăng");
