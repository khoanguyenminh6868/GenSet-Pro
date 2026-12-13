import { load } from "./lib.mjs";
const N = await load("w1656");
const rn=N.records();
const S=N.S.find(s=>s.id==="fdk-energy");
const title=(o)=>String(S.specTables[o.table]?.title||"");
const pw=(o)=>["prime","standby","rated"].map(k=>o.power?.[k]?`${k[0]}${o.power[k].kVA??"·"}/${o.power[k].kW??"·"}`:"").filter(Boolean).join(" ");
const fdk=[...rn.values()].filter(o=>o.supplierId==="fdk-energy"&&o.kind==="engine");
const isSheet=(o)=>/^Datasheet:/.test(title(o))&&!/Download/.test(title(o));
for (const n of [1077,1103,1108,1141,1172,1188,1213,1230,1271,1312,1314,1318,1339]) {
  const sh=fdk.find(o=>o.n===n&&isSheet(o)); if(!sh) continue;
  const web=fdk.filter(o=>!isSheet(o)&&!/^Datasheet:/.test(title(o))&&String(o.genset).toUpperCase()===String(sh.genset).toUpperCase());
  console.log(`n${n} sheet ${sh.sheetGenset}→${sh.genset} eng=${sh.model} ${pw(sh)} f${sh.freq} | web: ${web.map(w=>w.model+" "+pw(w)+" f"+w.freq).join(" ; ")}`);
}
