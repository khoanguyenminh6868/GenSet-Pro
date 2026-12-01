// Mục 2–5: mọi bản ghi có bore / cyl mới; hình học của chính dòng; NCC khác cho đúng mã.
// node audit4.mjs <mX.tsv> <dir> <out.tsv>
import fs from "node:fs";
import { loadSide, records } from "/home/user/GenSet-Pro/suppliers/spec-diff.mjs";
const [inTsv, dir, out] = process.argv.slice(2);
const B = loadSide(dir), { C, SN, S } = B, rec = records(B), sup = new Map(S.map((s) => [s.id, s]));
const COPY = new Set(["bdadl-shanghai", "fukangsi-yangzhou", "pengpai-yangzhou"]);
const others = new Map();
for (const [, o] of rec) {
  if (o.kind !== "engine") continue;
  const n = SN.normalizeRecord(o, sup.get(o.supplierId).specTables[o.table]?.rows);
  const b = n.find((r) => r.key === "bore" && r.bore?.stroke != null), z = n.find((r) => r.key === "cyl" && r.count != null);
  const k = C.keyOf(o.model), m = others.get(k) || { bore: new Map(), cyl: new Map() }; others.set(k, m);
  const id = COPY.has(o.supplierId) ? "bdadl/fukangsi/pengpai" : o.supplierId;
  if (b) (m.bore.get(id) || m.bore.set(id, new Set()).get(id)).add(`${Math.round(b.bore.bore)}×${Math.round(b.bore.stroke)}`);
  if (z) (m.cyl.get(id) || m.cyl.set(id, new Set()).get(id)).add(z.count);
}
const rows = [], tally = {};
const seen = new Set();
for (const l of fs.readFileSync(inTsv, "utf8").trim().split("\n").slice(1)) {
  const [what, key, sid, n, table, row, kind] = l.split("\t");
  if (what !== "thêm" || (key !== "bore" && key !== "cyl") || kind !== "engine") continue;
  const id = [sid, n, table, row].join("|"); if (seen.has(id)) continue; seen.add(id);
  const o = [...rec.values()].find((x) => x.supplierId === sid && String(x.n) === n && String(x.table) === table && String(x.row ?? "") === row && x.kind === "engine");
  const t = sup.get(sid).specTables[o.table], norm = SN.normalizeRecord(o, t.rows);
  const b = norm.find((r) => r.key === "bore"), z = norm.find((r) => r.key === "cyl"), g = SN.selfCheck(norm);
  const item = sid === "hipower" ? "2 (inch)" : sid === "kubota-japan" ? "3 (hai đơn vị)" : "4 (ô gộp)";
  const geo = g ? `${g.bad ? "LỆCH" : "khớp"} ${Math.round(g.gap * 1000) / 10} % (tính ${g.calc} / ghi ${g.disp} L)` : "không kiểm được (thiếu xi lanh / dung tích L)";
  const ob = others.get(C.keyOf(o.model)), bb = b?.bore ? `${Math.round(b.bore.bore)}×${Math.round(b.bore.stroke)}` : "";
  const oth = ob ? [...ob.bore].filter(([x]) => x !== sid).map(([x, v]) => `${x}:${[...v].join("/")}`) : [];
  const agree = oth.filter((x) => x.split(":")[1].split("/").includes(bb)).length, dis = oth.length - agree;
  const ocyl = ob ? [...ob.cyl].filter(([x]) => x !== sid).map(([x, v]) => `${x}:${[...v].join("/")}`) : [];
  const v = g?.bad ? "lệch hình học" : !oth.length ? (g ? "khớp hình học, không NCC khác" : "không kiểm được") : agree && !dis ? "khớp NCC khác" : agree ? "khớp một phần NCC khác" : "khác NCC khác";
  tally[item] = tally[item] || {}; tally[item][v] = (tally[item][v] || 0) + 1;
  rows.push([item, sid, n, table, row, o.model, o.genset || "", b?.raw?.value ?? "", b?.bore ? `${b.bore.bore} × ${b.bore.stroke} ${b.unit || "∅"}${b.conv ? " (mm_from_in)" : ""}` : "", z?.count ?? "", geo, oth.join("; ").slice(0, 300), ocyl.join("; ").slice(0, 200), v, o.line || ""].join("\t"));
}
fs.writeFileSync(out, ["mục\tNCC\tn\tbảng\tdòng\tmodel\ttổ máy\tô nguồn\tđường kính × hành trình (chuẩn hoá)\txi lanh\thình học của dòng\tNCC khác ghi đường kính × hành trình (đúng mã)\tNCC khác ghi xi lanh\tkết luận\tdòng nguồn", ...rows].join("\n") + "\n");
console.log(tally);
