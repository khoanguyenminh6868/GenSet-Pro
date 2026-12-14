// Điều tra powerLabel "kWm": mục power_kwm (cột kwm) mà màn in "kWm". Nguồn ghi gì (ô `raw`, nhãn cột của dòng), số có bằng kW
// điện của CHÍNH dòng tổ máy không, chia theo nguồn hãng (NCC trong `makers` của doc) / NCC.
import fs from "node:fs";
const d = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const out = [];
const eng = { all: new Set(), kwOnly: new Set(), eqGen: new Set(), mkKwOnly: new Set(), mkEq: new Set(), nccKwOnly: new Set(), nccEq: new Set() };
let items = 0, itKwOnly = 0, itEq = 0;
const said = (txt) => /kwm|kw\s*m\b|mech|bhp|gross|net\s*engine|engine\s*power|机械|柴油机功率|发动机功率/i.test(txt);
for (const doc of d.docs) {
  const mk = new Set(doc.makers);
  for (const it of doc.power_kwm) {
    const v = it.value;
    if (!v || typeof v !== "object" || !("kwm" in v)) continue;
    items++; eng.all.add(doc.key);
    const u = (it.src && d.uses[`${it.src.supplierId}|${it.src.n}|${it.src.table}|${it.src.row}`]) || [];
    const labels = u.flatMap((x) => x.labels.map(([l]) => l)).join(" ; ");
    const text = `${it.raw || ""} ${labels}`;
    const kwm = /kwm/i.test(text) || /kw\s*m\b/i.test(text);
    if (kwm) continue; // nguồn ghi kWm thật
    itKwOnly++; eng.kwOnly.add(doc.key);
    const ids = it.ids || [], fromMk = ids.some((i) => mk.has(i)), fromNcc = ids.some((i) => !mk.has(i));
    if (fromMk) eng.mkKwOnly.add(doc.key); if (fromNcc) eng.nccKwOnly.add(doc.key);
    const nums = typeof v.kwm === "number" ? [v.kwm] : Array.isArray(v.kwm) ? v.kwm : v.kwm && typeof v.kwm === "object" ? [v.kwm.min, v.kwm.max] : [];
    const gen = u.flatMap((x) => Object.entries(x.power || {}).map(([lvl, p]) => [lvl, p && p.kW])).filter(([, k]) => k);
    const eq = nums.some((n) => gen.some(([, k]) => Math.abs(k - n) < 1e-9));
    if (eq) { itEq++; eng.eqGen.add(doc.key); if (fromMk) eng.mkEq.add(doc.key); if (fromNcc) eng.nccEq.add(doc.key); }
    out.push([doc.key, doc.model, nums.join("/"), v.rating || "", it.raw || "", labels, gen.map(([l, k]) => `${l}:${k}`).join(" "), eq ? "BANG-KW-TO-MAY" : "", fromMk ? "hang" : "", fromNcc ? "ncc" : "", ids.join(","), it.src ? `${it.src.supplierId} n${it.src.n}` : "", said(labels) ? "nhan-noi-dong-co" : ""].join("\t"));
  }
}
fs.writeFileSync(process.argv[3], ["key\tmodel\tso\tmuc\to_nguon\tnhan_cot\tkw_to_may_cung_dong\tbang\thang\tncc\tids\tnguon\tnhan_noi_dong_co", ...out].join("\n") + "\n");
const n = (s) => s.size;
console.log(JSON.stringify({ mucKwm: items, mucNguonChiKw: itKwOnly, mucBangKwToMay: itEq, dongCo: n(eng.all), dongCoNguonChiKw: n(eng.kwOnly), dongCoBangKwToMay: n(eng.eqGen),
  hang: { chiKw: n(eng.mkKwOnly), bangKwToMay: n(eng.mkEq) }, ncc: { chiKw: n(eng.nccKwOnly), bangKwToMay: n(eng.nccEq) } }, null, 1));
