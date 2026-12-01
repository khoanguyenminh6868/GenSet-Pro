// Every record old ↔ new: what changed; geometry of the new bore × stroke figures; build() keys whose bore changed.
// node check.mjs <oldDir> <newDir> <out.tsv>
import fs from "node:fs";
import { loadSide } from "/home/user/GenSet-Pro/suppliers/spec-diff.mjs";
const [oldDir, newDir, outTsv] = process.argv.slice(2);
const A = loadSide(oldDir), B = loadSide(newDir);
const keyed = (side) => {
  const m = new Map();
  for (const s of side.S) {
    if (s.status === "incomplete") continue;
    const seen = new Map();
    for (const o of side.C.fromSupplier(s)) {
      let k = [o.supplierId, o.n, o.table, o.row ?? "L", o.kind].join("|");
      const c = seen.get(k) || 0; seen.set(k, c + 1); m.set(k + "#" + c, o);
    }
  }
  return m;
};
const ma = keyed(A), mb = keyed(B);
const rowsMap = new Map();
for (const s of B.S) for (const [ti, t] of (s.specTables || []).entries()) rowsMap.set(`${s.id}|${ti}`, t.rows || []);
const strip = (o) => JSON.stringify({ ...o, specs: (o.specs || []).filter((x) => x.key !== "bore").map((x) => JSON.stringify(x)).sort() });
const cats = {}, bad = [], tsv = [], geo = { khop: 0, lech: 0, thieu: 0 }, geoBad = [];
const nums = (v) => (String(v).match(/\d+(?:\.\d+)?/g) || []).map(Number);
for (const [k, b] of mb) {
  const a = ma.get(k);
  if (!a) { bad.push(["chỉ mới", k]); continue; }
  if (JSON.stringify(a) === JSON.stringify(b)) continue;
  if (strip(a) !== strip(b)) { bad.push(["đổi ngoài bore", k]); continue; }
  const ab = (a.specs || []).filter((x) => x.key === "bore"), bb = (b.specs || []).filter((x) => x.key === "bore");
  let cat;
  if (!ab.length && bb.length === 1) cat = "thêm (∅ → cặp)";
  else if (ab.length === 1 && bb.length === 1 && nums(ab[0].value).length === 1 && nums(bb[0].value).length === 2 && nums(ab[0].value)[0] === nums(bb[0].value)[0]) cat = "hoàn tất (đường kính giữ, thêm hành trình)";
  else { bad.push(["bore cũ đổi / mất", k, JSON.stringify(ab), JSON.stringify(bb)]); continue; }
  cats[cat] = (cats[cat] || 0) + 1;
  // geometry of the row itself
  const norm = B.SN.normalizeRecord(b, rowsMap.get(`${b.supplierId}|${b.table}`));
  const g = B.SN.selfCheck(norm);
  let gtxt = "";
  if (!g) { geo.thieu++; gtxt = "thiếu xi lanh / dung tích (L)"; }
  else { const pct = Math.round(g.gap * 1000) / 10; if (g.bad) { geo.lech++; geoBad.push([b.supplierId, b.n, b.kind, b.model, bb[0].value, g.cyl, g.disp, g.calc, pct, b.line || ""]); } else geo.khop++; gtxt = `${g.bad ? "LỆCH" : "khớp"} ${pct}% (tính ${g.calc} L / ghi ${g.disp} L, ${g.cyl} xi lanh)`; }
  const nb = norm.find((x) => x.key === "bore");
  tsv.push([b.supplierId, b.n, b.table, b.row ?? "", b.kind, b.model, b.genset || "", cat, ab[0]?.value ?? "", bb[0].value, bb[0].label, nb?.bore ? `${nb.bore.bore}/${nb.bore.stroke}${nb.missing?.length ? " thiếu:" + nb.missing.join(",") : ""}` : "", gtxt].join("\t"));
}
for (const k of ma.keys()) if (!mb.has(k)) bad.push(["chỉ cũ", k]);
fs.writeFileSync(outTsv, ["NCC\tn\tbảng\tdòng\tvai\tmodel\ttổ máy\tloại\tcũ\tmới\tnhãn mới\tchuẩn hoá (đường kính/hành trình)\thình học của chính dòng", ...tsv].join("\n") + "\n");
fs.writeFileSync(outTsv.replace(/\.tsv$/, "-lech.tsv"), ["NCC\tn\tvai\tmodel\tđường kính × hành trình\txi lanh\tdung tích ghi (L)\ttính (L)\tlệch %\tdòng", ...geoBad.map((r) => r.join("\t"))].join("\n") + "\n");
console.log({ changed: tsv.length, cats, geo, bad: bad.length });
for (const x of bad.slice(0, 30)) console.log(x.join(" | "));
// suppliers of new figures
const sup = new Map(); for (const l of tsv) { const s = l.split("\t")[0]; sup.set(s, (sup.get(s) || 0) + 1); }
console.log("NCC", sup.size, [...sup].map(([s, n]) => `${s} ${n}`).join(", "));
// build(): engine keys whose bore values / win changed
const ba = A.C.build(A.S.filter((s) => s.status !== "incomplete")), bbuild = B.C.build(B.S.filter((s) => s.status !== "incomplete"));
const eng = (bld) => new Map((bld.engines || []).map((e) => [e.key || e.model, e]));
const ea = eng(ba), eb = eng(bbuild), keyRows = [];
const boreOf = (e) => (e?.specs || []).find((x) => x.key === "bore");
for (const [k, e] of eb) {
  const x = boreOf(ea.get(k)), y = boreOf(e);
  const sx = JSON.stringify({ v: x?.values, w: x?.win, vo: x?.votes }), sy = JSON.stringify({ v: y?.values, w: y?.win, vo: y?.votes });
  if (sx !== sy) keyRows.push([k, e.model, x?.win ?? "", y?.win ?? "", JSON.stringify(x?.votes || x?.values || null), JSON.stringify(y?.votes || y?.values || null)].join("\t"));
}
fs.writeFileSync(outTsv.replace(/\.tsv$/, "-build.tsv"), ["khoá\tmodel\twin cũ\twin mới\tphiếu / giá trị cũ\tphiếu / giá trị mới", ...keyRows].join("\n") + "\n");
console.log("build engines", ea.size, "→", eb.size, "| khoá đổi bore:", keyRows.length);
