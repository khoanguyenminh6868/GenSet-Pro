import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
import { S, CAT, REPO, norm, nl } from "./lib.mjs";
const CB = await import(pathToFileURL(path.join(REPO,"suppliers/config-bot.mjs")).href);
const OUT="out";
const act=S.filter(s=>s.status!=="incomplete");
const built=CAT.build(act);
const sheets=CB.engineSheetsOf(built, act);
const withFuel=[...sheets].filter(([k,e])=>e.fuels.length);
console.log("khoá động cơ có tờ hãng 1 model:",sheets.size,"có dòng Fuel type/Thermodynamic cycle = Diesel:",withFuel.length);
const mk=new Map(); for(const [k,e] of withFuel){ const m=e.fuels[0].supplierId; mk.set(m,(mk.get(m)||0)+1);} console.log("theo hãng",[...mk]);
// uses của các khoá đó
let uses=0, usesNCC=new Set(), engKeysInCat=0;
const engByKey=new Map(built.engines.map(e=>[e.key,e]));
const fuelKeys=new Set(withFuel.map(([k])=>k));
for(const k of fuelKeys){ const e=engByKey.get(k); if(!e) continue; engKeysInCat++; for(const u of e.uses){ uses++; usesNCC.add(u.supplierId);} }
console.log("khoá có trong catalog",engKeysInCat,"uses (bản ghi động cơ của mọi NCC)",uses,"NCC",usesNCC.size);
// uses đã có fuel khác
let uf=0, ufl=[]; for(const k of fuelKeys){ const e=engByKey.get(k); if(!e) continue; for(const u of e.uses) if(u.fuel){ uf++; ufl.push(`${k}|${u.supplierId}|${u.n}|${u.fuel}/${u.fuelFrom}`);} }
console.log("uses của khoá có tờ hãng diesel mà đã ghi fuel khác:",uf,ufl.slice(0,20));
fs.writeFileSync(OUT+"/nl-to-hang-diesel.tsv","khoa\thang\tn\tdong\n"+withFuel.map(([k,e])=>[k,e.fuels[0].supplierId,e.fuels[0].n,norm(e.fuels[0].line).slice(0,100)].join("\t")).join("\n")+"\n");
// bảng đơn vị m3/h
const tb=fs.readFileSync(OUT+"/nl-bang.tsv","utf8").trim().split("\n").map(l=>l.split("\t")); const th=tb.shift(); const TB=tb.map(r=>Object.fromEntries(th.map((k,i)=>[k,r[i]])));
const g=TB.filter(t=>t.unitGas==="1"); const m=new Map(); for(const t of g){ const k=t.ncc+" | recFuel="+t.recFuels; m.set(k,(m.get(k)||0)+1);} console.log("bảng m³/h theo NCC / fuel hiện có",[...m].sort((a,b)=>b[1]-a[1]));
fs.writeFileSync(OUT+"/nl-m3h.tsv","ncc\tn\tti\ttitle\tnrec\trecFuels\n"+g.map(t=>[t.ncc,t.n,t.ti,t.title,t.nrec,t.recFuels].join("\t")).join("\n")+"\n");
