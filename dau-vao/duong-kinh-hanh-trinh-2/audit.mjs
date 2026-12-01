// Soát TỪNG giá trị mới của mục 1 (đọc tiếp sau cặp đường kính × hành trình).
// node audit.mjs <m1.tsv> <newDir> <out.tsv>
import fs from "node:fs";
import { loadSide, records } from "/home/user/GenSet-Pro/suppliers/spec-diff.mjs";
const [inTsv, dir, out] = process.argv.slice(2);
const B = loadSide(dir), { C, SN, S } = B;
const rec = records(B);
const sup = new Map(S.map((s) => [s.id, s]));
const COPY = new Set(["bdadl", "fukangsi", "pengpai"]); // bản chép cùng mẫu: tính một nguồn
const num = (v) => { const m = String(v).replace(/,/g, ".").match(/\d+(?:\.\d+)?/g); return m ? m.map(Number) : []; };
// Giá trị NCC khác cho ĐÚNG khoá model (keyOf), theo khoá thông số; bỏ chính NCC.
const byKey = new Map();
for (const [, o] of rec) {
  if (o.kind !== "engine") continue;
  const k = C.keyOf(o.model);
  for (const s of o.specs || []) {
    const m = byKey.get(k) || new Map(); byKey.set(k, m);
    const l = m.get(s.key) || []; m.set(s.key, l);
    l.push({ sid: COPY.has(o.supplierId) ? "bdadl/fukangsi/pengpai" : o.supplierId, v: s.value });
  }
}
const lines = fs.readFileSync(inTsv, "utf8").trim().split("\n").slice(1).map((l) => l.split("\t"));
const outRows = [], tally = {};
for (const [what, key, sid, n, table, row, kind, model, genset, label, , value, line] of lines) {
  if (what !== "thêm") continue;
  const s = sup.get(sid), t = s.specTables[+table];
  const recs = [...rec.values()].filter((o) => o.supplierId === sid && String(o.n) === n && String(o.table) === table && String(o.row ?? "") === row && o.kind === kind);
  const o = recs[0];
  const cells = C.cellsOf(o.line || "");
  // Cột: tiêu đề có nhãn ở dòng tiêu đề nào, lệch giữa chỉ số tiêu đề động cơ và chỉ số ô động cơ.
  let col = "", unit = "", cellOk = "không kiểm được";
  for (const h of t.header || []) {
    const hc = C.cellsOf(h), ti = hc.indexOf(label);
    if (ti < 0) continue;
    const ej = hc.findIndex((x) => /engine\s*model|enginemodel|柴油机型号/i.test(x) || /^engine\s*model$/i.test(x)), ec = cells.findIndex((x) => C.keyOf(x) === C.keyOf(model) || x.includes(model));
    if (ej >= 0 && ec >= 0) {
      const ci = ti + (ec - ej);
      const cv = cells[ci];
      cellOk = cv != null && String(cv).trim() === String(value).trim() ? `đúng ô ${ci} dưới "${label}"` : `KHÁC: ô ${ci} = "${cv}"`;
    }
    col = label;
  }
  // Đơn vị: ở nhãn, ô đơn vị cùng cột của dòng tiêu đề sau, hoặc ô.
  const norm = SN.normalizeRecord(o, t.rows).find((r) => r.key === key);
  unit = norm ? `${norm.unit || "∅"}${norm.missing?.length ? " (thiếu " + norm.missing.join(",") + ")" : ""}` : "";
  // Hình học của chính dòng (dung tích).
  let geo = "", other = "", verdict = "";
  const others = (byKey.get(C.keyOf(model))?.get(key) || []).filter((x) => x.sid !== sid);
  const otherSids = [...new Set(others.map((x) => x.sid))];
  other = otherSids.map((id) => `${id}:${[...new Set(others.filter((x) => x.sid === id).map((x) => x.v))].join("/")}`).join("; ");
  if (key === "disp") {
    const g = SN.selfCheck(SN.normalizeRecord(o, t.rows));
    geo = g ? `${g.cyl} × π/4 × ${g.bore}² × ${g.stroke} = ${g.calc} L, ghi ${g.disp}, lệch ${Math.round(g.gap * 1000) / 10} %` : "thiếu số";
    const v = num(value)[0];
    const agree = others.filter((x) => { const y = num(x.v)[0]; return y && Math.abs(y - v) / v <= 0.02; });
    const disagree = otherSids.filter((id) => !agree.some((x) => x.sid === id));
    const geoOk = g ? !g.bad : null;
    if (geoOk === false) verdict = "lệch hình học";
    else if (otherSids.length && !agree.length) verdict = "mâu thuẫn NCC khác";
    else if (geoOk && (agree.length || !otherSids.length)) verdict = agree.length ? "khớp (hình học + NCC khác)" : "khớp hình học (không NCC khác ghi mã này)";
    else verdict = agree.length ? "khớp NCC khác (không hình học)" : "không kiểm được";
    if (disagree.length && verdict.startsWith("khớp")) verdict += `; NCC ghi khác: ${disagree.join(", ")}`;
  } else {
    verdict = cellOk.startsWith("đúng") ? "khớp ô nguồn" : cellOk.startsWith("KHÁC") ? "lệch ô nguồn" : "không kiểm được";
  }
  const vk = verdict.split(";")[0].split(" (")[0];
  tally[key] = tally[key] || {}; tally[key][vk] = (tally[key][vk] || 0) + 1;
  outRows.push([sid, n, table, row, model, genset, key, label, value, unit, cellOk, geo, other, verdict, line].join("\t"));
}
fs.writeFileSync(out, ["NCC\tn\tbảng\tdòng\tmodel\ttổ máy\ttrường\tnhãn\tgiá trị\tđơn vị (spec-norm)\tô nguồn\thình học của dòng\tNCC khác ghi (đúng mã)\tkết luận\tdòng nguồn", ...outRows].join("\n") + "\n");
console.log(tally);
