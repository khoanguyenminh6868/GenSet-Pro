// Đơn vị công suất động cơ trên CẢ HAI đường của màn (điều phối 14/12/2026): mỗi giá trị đang hiện của dòng "Công suất động cơ"
// xếp vào A nguồn ghi rõ kWm (hoặc kW cơ: flywheel / mechanical / gross / net engine), B nguồn ghi "kW" (ô hoặc nhãn cột công suất
// động cơ), C nguồn không ghi đơn vị, H nguồn ghi HP / PS; kèm mức (prime / standby) và tốc độ 1500 / 1800 khi nguồn ghi.
// node kwboth.mjs <repo> <new.json> <kw.json> <out.tsv>
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [ROOT, NEW, KW, OUT] = process.argv.slice(2);
await import(pathToFileURL(path.join(ROOT, "web", "spec-std.js")).href);
const S = globalThis.GenbidSpecStd;
const d = JSON.parse(fs.readFileSync(NEW, "utf8")), kw = JSON.parse(fs.readFileSync(KW, "utf8"));
const docs = new Map(d.docs.map((x) => [x.key, x]));
const MECH = /kwm|kw\s*m\b|flywheel|mechanical|\bmech\b|gross|net\s*engine|bhp|机械功率/i;
const HPRE = /\b(hp|ps|bhp)\b|马力/i, KWRE = /kw|千瓦/i;
const RATING = (t) => (/standby|stand-by|备用|esp|max(imum)?\s*(power|output)/i.test(t) ? "standby" : /prime|prp|主用|常用|continuous|cop/i.test(t) ? "prime" : "");
const SPEED = (t) => { const m = String(t).match(/(?<!\d)(1500|1800|3000|3600)(?!\d)/); return m ? m[1] : ""; };
const cat = (txt, unitFromStd) => (MECH.test(txt) ? "A" : HPRE.test(txt) && !KWRE.test(txt) ? "H" : KWRE.test(txt) || unitFromStd ? "B" : "C");
const rows = [], tally = {};
const add = (path_, eng, c, rating, rpm, raw, label, fromMk) => {
  const k = `${path_} ${c}`; (tally[k] ||= { muc: 0, dongCo: new Set(), muc_rating: 0, muc_rpm: 0, hang: new Set() });
  const t = tally[k]; t.muc++; t.dongCo.add(eng); if (rating) t.muc_rating++; if (rpm) t.muc_rpm++; if (fromMk) t.hang.add(eng);
  rows.push([path_, eng, c, rating, rpm, raw, label, fromMk ? "hang" : "ncc"].join("\t"));
};
for (const e of d.engines) {
  const doc = docs.get(e.key), mk = new Set(doc?.makers || []);
  // Khi cả màn về đường cũ (bản chuẩn lỗi / khác dấu): mọi giá trị catalog của dòng Công suất động cơ.
  for (const v of (e.specs || []).find((x) => x.key === "engPower")?.values || []) {
    const txt = `${v.value} ${v.label}`;
    add("ca-man-duong-cu", e.key, cat(txt, false), RATING(v.label), SPEED(txt), v.value, v.label, v.suppliers.some((s) => mk.has(s)));
  }
  const std = doc && S.groupOf("power", doc.fields);
  if (std) {
    for (const key of ["power_kwm", "power_hp"]) for (const it of doc.fields[key] || []) {
      const v = it.value; if (!v || typeof v !== "object") continue;
      const u = (it.src && kw.uses[`${it.src.supplierId}|${it.src.n}|${it.src.table}|${it.src.row}`]) || [];
      const label = u.flatMap((x) => x.labels.map(([l]) => l)).join(" ; ");
      const txt = `${it.raw || ""} ${label}`;
      const c = "hp" in v ? "H" : "figure" in v ? "C" : cat(txt, it.unit === "kW");
      add("ban-chuan", e.key, c, v.rating || RATING(label), v.rpm ? String(v.rpm) : SPEED(txt), it.raw || "", label, (it.ids || []).some((i) => mk.has(i)) && it.maker);
    }
    continue;
  }
  const g = (e.specs || []).find((x) => x.key === "engPower");
  if (!g) continue;
  for (const v of g.values) {
    const txt = `${v.value} ${v.label}`;
    add("duong-cu", e.key, cat(txt, false), RATING(v.label), SPEED(txt), v.value, v.label, v.suppliers.some((s) => mk.has(s)));
  }
}
fs.writeFileSync(OUT, ["duong\tkey\tloai\tmuc\ttoc_do\to_nguon\tnhan_cot\thang_ncc", ...rows].join("\n") + "\n");
for (const [k, t] of Object.entries(tally).sort()) console.log(`${k}\tmục ${t.muc}\tđộng cơ ${t.dongCo.size}\tcó mức ${t.muc_rating}\tcó tốc độ ${t.muc_rpm}\tđộng cơ có mục của hãng ${t.hang.size}`);
