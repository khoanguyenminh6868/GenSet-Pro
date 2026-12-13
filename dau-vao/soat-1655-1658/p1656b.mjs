import { load } from "./lib.mjs";
import fs from "node:fs";
const N = await load("w1656"), B = await load("wb1656");
const rn = N.records(), rb = B.records();
const pw = (o) => ["prime","standby","rated"].map(k=>o.power?.[k]?`${k[0]}${o.power[k].kVA??"·"}/${o.power[k].kW??"·"}`:"").filter(Boolean).join(" ");
const fdkN = [...rn.values()].filter(o=>o.supplierId==="fdk-energy");
const S = N.S.find(s=>s.id==="fdk-energy");
const title = (o)=>String(S.specTables[o.table]?.title||"");
const isSheet = (o)=>/^Datasheet:/.test(title(o)) && !/Download/.test(title(o));
const sheetTabs = new Map(); const webRec = [];
for (const o of fdkN){ if(o.kind!=="engine") continue; if(isSheet(o)){ const k=o.n+"|"+o.table; if(!sheetTabs.has(k)) sheetTabs.set(k,[]); sheetTabs.get(k).push(o);} else if(!/^Datasheet:/.test(title(o))) webRec.push(o);}
console.log("sheet tables", sheetTabs.size, "web engine records", webRec.length);
const F=(g)=>String(g).replace(/^FDK-/,"").replace(/\//g,"-").toUpperCase();
const E=(m)=>String(m||"").toUpperCase().replace(/[^A-Z0-9]/g,"");
const out=[];
for (const [k,l] of sheetTabs){
  const o0=l[0]; const sg=o0.sheetGenset||o0.genset; 
  const raw = [...new Set(l.map(o=>o.sheetGenset||o.genset))];
  const f=F(sg);
  const web=webRec.filter(w=>F(w.genset)===f);
  const webNames=[...new Set(web.map(w=>w.genset))];
  out.push({k, n:o0.n, sheetName:sg, newName:o0.genset, renamed: o0.genset!==sg, sheetEng:[...new Set(l.map(o=>o.model))].join("+"), sheetFreq:[...new Set(l.map(o=>o.freq))].join("/"), sheetPow:[...new Set(l.map(pw))].join(" | "), webNames:webNames.join(" / "), webEng:[...new Set(web.map(w=>w.model))].join("+"), webFreq:[...new Set(web.map(w=>w.freq))].join("/"), webPow:[...new Set(web.map(pw))].join(" | "), nweb:web.length, other:[...new Set(l.map(o=>o.other))].join("/"), webOther:[...new Set(web.map(w=>w.other))].join("/")});
}
fs.writeFileSync("p1656-pairs.json", JSON.stringify(out,null,1));
const ren=out.filter(x=>x.renamed), cand=out.filter(x=>x.nweb>0), notRen=cand.filter(x=>!x.renamed);
console.log("renamed",ren.length,"with web name candidates",cand.length,"cand not renamed",notRen.length);
for (const x of notRen) console.log("NOT", x.n, x.sheetName, x.sheetEng, "| web", x.webNames, x.webEng);
const nocand = out.filter(x=>x.nweb===0); console.log("sheet tables with no web name",nocand.length);
