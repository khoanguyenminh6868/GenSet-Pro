import { load } from "./lib.mjs";
const N = await load("w1655"); const rn = N.records();
const ns={"repower-gas":[1002,1003,1004,1005],"jichai-huanneng":[1001,1002,1003]};
const out=["ncc\tn\tto_may\tdong_co\tcong_suat\ttan_so\tnhien_lieu\tcan_cu_nhien_lieu\tthong_so"];
const pw=(o)=>["prime","standby","rated"].map(k=>o.power?.[k]?`${k} ${o.power[k].kVA??"·"}kVA/${o.power[k].kW??"·"}kW`:"").filter(Boolean).join(", ");
for(const [id,l] of Object.entries(ns)) for(const o of rn.values()){ if(o.supplierId!==id||!l.includes(o.n)) continue; out.push([id,o.n,o.genset,o.model,pw(o),o.freq,o.fuel+"/"+o.fuelFrom,o.fuelWhy,(o.specs||[]).map(s=>s.key+"="+s.value).join("; ")].join("\t")); }
console.log(out.join("\n"));
