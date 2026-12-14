// So top 30 main (e7ffb411) ↔ main + PR #1686 (409d3c86): mỗi lượt (gói) đổi → liệt kê dòng vào / ra / đổi chỗ, giải thích bằng dữ liệu koten đổi.
// node topcmp.mjs <main.json> <merged.json> <wt-after/after.json> <before.json> <out.tsv>
import fs from "node:fs";
const [FA, FB, AFTER, BEFORE, OUT] = process.argv.slice(2);
const A = JSON.parse(fs.readFileSync(FA, "utf8")), B = JSON.parse(fs.readFileSync(FB, "utf8"));
const after = JSON.parse(fs.readFileSync(AFTER, "utf8")), before = JSON.parse(fs.readFileSync(BEFORE, "utf8"));
const topOf = (x) => (x && x.v ? x.v.top : x.top);
const get = (O) => (O.goi ? O.goi : O.results ? O.results : O);
const ia = get(A), ib = get(B);
const ids = Object.keys(ia);
const cells = (r) => r.split("|").slice(1, -1).map((x) => x.trim());
const newGen = new Set(); // mã tổ máy mới n4016–4024
for (const t of after.specTables.filter((x) => x.n >= 4016 && x.n <= 4024)) for (const r of t.rows) newGen.add(cells(r)[0].toUpperCase().replace(/[^A-Z0-9]/g, ""));
const oldCellRows = new Set(); // mã tổ máy của dòng cũ được thêm ô
for (const n of [4003, 4004, 4005, 4006, 4007, 4008, 4013]) for (const r of after.specTables.find((x) => x.n === n).rows) { const c = cells(r); if (c[7] || c[8] || c[9]) oldCellRows.add(c[0].toUpperCase().replace(/[^A-Z0-9]/g, "")); }
const rows = [];
let changed = 0, unexplained = 0;
for (const id of ids) {
  const ta = topOf(ia[id]), tb = topOf(ib[id]);
  if (!tb) { rows.push([id, "?", "thiếu ở merged"].join("\t")); unexplained++; continue; }
  if (JSON.stringify(ta) === JSON.stringify(tb)) continue;
  changed++;
  const sa = new Set(ta), sb = new Set(tb);
  const out = ta.filter((k) => !sb.has(k)), inn = tb.filter((k) => !sa.has(k));
  const moved = ta.filter((k) => sb.has(k) && ta.indexOf(k) !== tb.indexOf(k));
  const explain = (k) => {
    if (!k.startsWith("koten-power|")) return null;
    const p = k.split("|");
    const gen = p.slice(1).map((s) => s.toUpperCase().replace(/[^A-Z0-9]/g, ""));
    const hitNew = [...newGen].some((g) => gen.includes(g));
    const hitOld = [...oldCellRows].some((g) => gen.includes(g));
    return hitNew ? "koten dòng mới n4016–4024" : hitOld ? "koten dòng cũ thêm ô (chữ dòng dài hơn)" : "koten (không khớp mã mới / cũ)";
  };
  for (const k of out) rows.push([id, "-", explain(k) || "KHÔNG PHẢI KOTEN", k].join("\t"));
  for (const k of inn) rows.push([id, "+", explain(k) || "KHÔNG PHẢI KOTEN", k].join("\t"));
  if (!out.length && !inn.length && moved.length) rows.push([id, "đổi chỗ", "chỉ đổi thứ hạng", moved.length + " dòng"].join("\t"));
}
// pair "-" / "+" của cùng một dòng koten (cùng mã tổ máy + động cơ) → coi là "cùng dòng, chữ dài thêm"
fs.writeFileSync(OUT, ["goi\tloai\tgiai_thich\tkhoa", ...rows].join("\n"));
const bad = rows.filter((r) => /KHÔNG PHẢI KOTEN|không khớp|thiếu/.test(r));
console.log({ goi: ids.length, doi: changed, dong: rows.length, khongGiaiThich: bad.length });
const by = {}; for (const r of rows) { const [, l, e] = r.split("\t"); const k = l + " " + e; by[k] = (by[k] || 0) + 1; }
console.log(by);
