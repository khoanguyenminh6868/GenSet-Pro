// Bộ đọc ĐỘC LẬP (soát) cho tờ Stamford một pha: so với mục ratings của bản chuẩn.
import fs from "node:fs";
const [src, std, docKey] = process.argv.slice(2);
const L = fs.readFileSync(src, "utf8").split("\n");
const mine = [];
let hz = null;
for (let i = 0; i < L.length; i++) {
  const t = L[i].trim();
  if (/^(50|60)Hz$/.test(t)) { hz = +t.slice(0, 2); continue; }
  if (/^\| 105\/40°C 0\.8pf/.test(t)) {
    const rises = [...t.matchAll(/(\d{3}\/\d{2})°C/g)].map((m) => m[1]);
    const duty = { "105/40": "continuous", "125/40": "continuous", "150/40": "standby", "163/27": "standby" };
    const dd = L[i + 1].split("|").map((x) => x.trim()).filter(Boolean);
    if (dd[0] !== "Double Delta (V)") throw new Error("dd " + i);
    const volts = dd.slice(1).map(Number);
    const get = (lab) => { const l = L.slice(i + 2, i + 8).find((x) => x.startsWith(`| ${lab} |`)); return l.split("|").slice(2).flatMap((x) => x.trim().split(/\s+/)).map(Number); };
    const kva = get("kVA"), kw = get("kW"), eff = get("Efficiency (%)");
    volts.forEach((v, c) => { const r = rises[Math.floor(c / 3)]; mine.push([hz, duty[r], `${r}°C`, v, kva[c], kw[c], eff[c]].join("|")); });
  }
}
const theirs = [];
for (const f of fs.readdirSync(std)) {
  const j = JSON.parse(fs.readFileSync(`${std}/${f}`, "utf8"));
  if (j.id !== docKey) continue;
  for (const it of j.fields.ratings || []) if ((it.ids || []).includes("stamford-avk-china")) { const v = it.value; theirs.push([v.hz, v.duty, v.insulation_rise, v.voltage, v.kva, v.kw, v.efficiency_pct].join("|") + (v.phases !== 1 || v.connection !== "Double Delta" ? " PHA/NOI " + v.phases + v.connection : "")); }
}
const a = new Set(mine), b = new Set(theirs);
console.log(docKey, "nguồn", mine.length, "bản chuẩn", theirs.length, "chỉ nguồn", [...a].filter((x) => !b.has(x)), "chỉ chuẩn", [...b].filter((x) => !a.has(x)));
