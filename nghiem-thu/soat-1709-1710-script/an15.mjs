import fs from "node:fs";
const b = JSON.parse(fs.readFileSync("snap-mb.json","utf8"));
const docs = new Map(b.docs.map(d=>[d.key,d]));
let lines=0, bad=0, kwm=0, kw=0, hp=0, fig=0, unk=0; const ex=[];
for (const [k,e] of Object.entries(b.engines)) { const g = e.groups.power; if (!g) continue; const d = docs.get(k);
  const vals = [...(g.std.values||[])]; 
  for (const v of vals) { lines++; if (v.raw) { continue; }
    const m = v.label.match(/ (kWm|kW|HP|PS)(?= |\(|$)/); const u = m?.[1]; 
    const its = [...(d.fields.power_kwm||[]), ...(d.fields.power_hp||[])].filter(it => (it.ids||[]).some(i=>(v.ids||[]).includes(i)) && [it.value.kwm,it.value.hp,it.value.figure].some(x => (Array.isArray(x)&&x.some(y=>(v.nums||[]).includes(y))) || x===v.n || (v.nums||[]).includes(x) || (x&&typeof x==="object"&&(v.nums||[]).includes(x.min))));
    if (u==="kWm") { kwm++; if (!its.some(it=>it.unit==="kWm")) { bad++; ex.push([k,v.label]); } }
    else if (u==="kW") { kw++; if (!its.some(it=>it.unit==="kW")) { bad++; ex.push([k,v.label]); } }
    else if (u==="HP") { hp++; if (!its.some(it=>it.unit==="hp")) { bad++; ex.push([k,v.label]); } }
    else if (/nguồn không ghi đơn vị/.test(v.label)) fig++; else { unk++; ex.push([k,"?"+v.label]); } } }
console.log({lines,kwm,kw,hp,fig,unk,bad}, ex.slice(0,10));
