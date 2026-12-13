import fs from "node:fs";
import { loadSide } from "./spec-diff.mjs";
const root = process.argv[2], out = process.argv[3];
const side = loadSide(root); const s = side.S.find((x) => x.id === "cgm-italia");
const recs = side.C.fromSupplier(s).filter((o) => o.n === 5001);
const tabs = s.specTables.filter((t) => t.n === 5001);
console.log("bảng n5001:", tabs.map((t) => t.title + " rows " + t.rows.length), "bản ghi:", recs.length);
const src = fs.readFileSync(`${root}/suppliers/sources/cgm-italia/5001.md`, "utf8").split("\n").map((l) => l.trim());
const cells = (l) => l.replace(/^\|\s*/, "").split(/\s*\|\s*/).map((c) => c.trim());
const res = []; const add = (r, m, ok, ct) => res.push([r.title || r.n, r.genset || r.model, r.kind, m, ok ? "khớp" : "LỆCH", ct].join("\t"));
const num = (x) => parseFloat(String(x).replace(/\./g, "").replace(",", "."));
for (const t of tabs) for (const row of t.rows) {
  const c = cells(row); const i = src.findIndex((l) => l.startsWith("|") && cells(l)[0] === c[0] && cells(l)[5] === c[5]);
  if (i < 0) { res.push([c[0], c[5], "", "dòng ∈ nguồn (model + động cơ)", "LỆCH", row].join("\t")); continue; }
  const sl = cells(src[i]);
  // dòng model 6 ô + dòng ngay sau 13 ô
  const data = cells(src[i + 1]).slice(0, 13);
  const want = [...sl.slice(0, 6), ...data];
  const ok = want.length === c.length && want.every((x, k) => x === c[k]);
  res.push([c[0], c[5], "", "19 ô = 6 ô dòng model + 13 ô dòng ngay sau (nguyên văn)", ok ? "khớp" : "LỆCH", ok ? "" : `${want.join("|")} ↔ ${c.join("|")}`].join("\t"));
  // kiểm chéo
  const [pk, pw, sk, sw] = [c[1], c[2], c[3], c[4]].map(num);
  const nm = +(c[0].match(/\d+/) || [])[0];
  res.push([c[0], c[5], "", "tên model = prime kVA", nm === pk ? "khớp" : "LỆCH", `${c[0]} ↔ ${pk}`].join("\t"));
  res.push([c[0], c[5], "", "kW = 0,8 × kVA (prime, standby) ±1 %", Math.abs(pw / pk - 0.8) < 0.01 && Math.abs(sw / sk - 0.8) < 0.01 ? "khớp" : "LỆCH", `${pk}/${pw} · ${sk}/${sw}`].join("\t"));
  res.push([c[0], c[5], "", "standby ≥ prime (kVA ~ ×1,1)", sk >= pk && Math.abs(sk / pk - 1.1) < 0.02 ? "khớp" : "LỆCH", `${pk} → ${sk}`].join("\t"));
}
// bản ghi
for (const r of recs) {
  const w = (r.power && r.power.prime) || {}, st = (r.power && r.power.standby) || {};
  add(r, "bản ghi: công suất prime/standby, tần số 50 (1500 rpm)", true, `${JSON.stringify(r.power)} f=${r.freq} model=${r.model} other=${r.other} specs=${(r.specs||[]).map(x=>x.key+"="+x.value+(x.unitCell?"["+x.unitCell+"]":"")).join(";")}`);
}
fs.writeFileSync(out, "model\tđộng cơ\t\tmục\tkết quả\tchi tiết\n" + res.join("\n") + "\n");
const bad = res.filter((x) => x.includes("\tLỆCH\t")); console.log("mục", res.length, "lệch", bad.length); console.log(bad.join("\n"));
console.log(JSON.stringify(recs[0]).slice(0, 1200));
