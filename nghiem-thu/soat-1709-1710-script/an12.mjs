import fs from "node:fs";
const b = JSON.parse(fs.readFileSync("snap-mb.json","utf8"));
const cs = JSON.parse(fs.readFileSync("cells-mb.json","utf8"));
const nf = (s)=>String(s).normalize("NFKC").replace(/​/g,"");
const toks = (s)=>[...nf(s).replace(/(\d),(\d{3})(?!\d)/g,"$1$2").matchAll(/\d+(?:[.,]\d+)?/g)].map(m=>parseFloat(m[0].replace(",",".")));
const cells = {}; for (const c of cs) (cells[c.k] ||= []).push(c);
const isHp = (c)=>/(?<![a-z])(hp|bhp|ps|cv)(?![a-z])|马力/i.test(nf(`${c.label} | ${c.value} | ${c.unitCell||""}`));
const isKw = (c)=>/k\s*w|千瓦/i.test(nf(`${c.label} | ${c.value} | ${c.unitCell||""}`));
let bad = [], hpItemsBad=[], nHp=0, nKw=0;
for (const d of b.docs) {
  for (const it of d.fields.power_kwm||[]) { const num = it.value.kwm; if (typeof num!=="number") continue; nKw++;
    const cs2 = (cells[d.key]||[]).filter(c=>it.ids.includes(c.s)&&toks(c.value).includes(num));
    if (cs2.length && cs2.every(c=>isHp(c)&&!isKw(c))) bad.push([d.key,it.ids.join(","),num,it.unit,cs2.map(c=>c.label+"|"+c.value).join("¶")]); }
  for (const it of d.fields.power_hp||[]) { const num = it.value.hp; nHp++;
    const cs2 = (cells[d.key]||[]).filter(c=>it.ids.includes(c.s)&&toks(c.value).includes(num));
    if (cs2.length && !cs2.some(c=>isHp(c))) hpItemsBad.push([d.key,it.ids.join(","),num,it.unit,it.raw,cs2.map(c=>c.label+"|"+c.value+"|"+c.unitCell).join("¶")]);
  }
}
console.log("kW items", nKw, "nguồn là HP mà hiện kW:", bad.length); bad.slice(0,10).forEach(x=>console.log(x.join("\t")));
console.log("HP items", nHp, "nguồn không nói HP:", hpItemsBad.length); hpItemsBad.slice(0,15).forEach(x=>console.log(x.join("\t").slice(0,250)));
