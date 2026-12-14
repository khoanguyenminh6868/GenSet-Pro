import fs from "node:fs";
const b = JSON.parse(fs.readFileSync("snap-mb.json","utf8"));
const nf = (s)=>String(s).normalize("NFKC").replace(/​/g,"");
const toks = (s)=>[...nf(s).replace(/(\d),(\d{3})(?!\d)/g,"$1$2").matchAll(/\d+(?:[.,]\d+)?/g)].map(m=>parseFloat(m[0].replace(",",".")));
const kwmMine = (c)=>{ const t = nf(`${c.label} | ${c.value}`); return /kw\s*\(?\s*m\b\)?/i.test(t)||/kwm/i.test(t); };
const cells = {}; for (const c of b.cells) if (c.key==="engPower") (cells[c.k] ||= []).push(c);
const res = { ok:0, bad:[], unmatched:[], mixed:[] , byUnit:{}};
for (const d of b.docs) for (const it of d.fields.power_kwm||[]) {
  const num = it.value.kwm; if (typeof num!=="number") continue;
  const u = it.unit==="kWm"?"kWm":it.unit==="kW"?"kW":"none"; res.byUnit[u]=(res.byUnit[u]||0)+1;
  if (u==="none") continue;
  const cs = (cells[d.key]||[]).filter(c=>(it.ids||[]).includes(c.s) && toks(c.value).includes(num));
  if (!cs.length) { res.unmatched.push([d.key,it.ids.join(","),num,it.unit,it.raw]); continue; }
  const fl = new Set(cs.map(kwmMine));
  if (fl.size>1) { res.mixed.push([d.key,it.ids.join(","),num,it.unit]); continue; }
  const w = [...fl][0];
  if ((u==="kWm")===w) res.ok++; else res.bad.push([d.key,it.ids.join(","),num,it.unit,w, cs.map(c=>nf(c.label)+"|"+nf(c.value)).join(" ¶ ")]);
}
console.log(res.byUnit, "ok", res.ok, "bad", res.bad.length, "unmatched", res.unmatched.length, "mixed", res.mixed.length);
for (const x of res.bad.slice(0,30)) console.log("BAD", x.join("\t").slice(0,300));
for (const x of res.unmatched.slice(0,15)) console.log("UNM", x.join("\t"));
for (const x of res.mixed.slice(0,15)) console.log("MIX", x.join("\t"));
fs.writeFileSync("an8.json", JSON.stringify(res));
