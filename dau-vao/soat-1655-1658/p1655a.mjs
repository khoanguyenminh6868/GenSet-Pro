import { load } from "./lib.mjs";
const N = await load("w1655");
const rn = N.records();
const ns={"repower-gas":[1002,1003,1004,1005],"jichai-huanneng":[1001,1002,1003]};
const pw = (o) => ["prime","standby","rated"].map(k=>o.power?.[k]?`${k}:${o.power[k].kVA??"·"}kVA/${o.power[k].kW??"·"}kW`:"").filter(Boolean).join(" ");
for (const [id,l] of Object.entries(ns)) for (const o of rn.values()) { if(o.supplierId!==id||!l.includes(o.n)) continue;
 console.log(`\n### ${id} n${o.n} t${o.table} ${o.kind} model=${o.model} genset=${o.genset} pw=${pw(o)} f=${o.freq} other=${o.other} fuel=${o.fuel}/${o.fuelFrom} why=${(o.fuelWhy||"").slice(0,200)} makes=${(o.makes||[]).map(m=>m.name+"("+m.via+")").join(",")}`);
 for (const s of o.specs||[]) console.log("   spec",s.key,"|",s.label,"|",s.value,s.unitCell||"");
}
