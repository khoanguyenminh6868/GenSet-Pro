// So MỌI bản ghi fromSupplier + gensetsOf giữa hai thư mục gốc repo (main ↔ PR). Script soát độc lập #1303.
// node cmp.mjs <main> <pr> <outdir>
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const [A, B, OUT] = process.argv.slice(2);
const { loadSide, records, gensetRecords } = await import(pathToFileURL(path.join(B, "suppliers/spec-diff.mjs")).href);
const sa = loadSide(A), sb = loadSide(B);
const ra = records(sa), rb = records(sb), ga = gensetRecords(sa), gb = gensetRecords(sb);
const supB = new Map(sb.S.map((s) => [s.id, s]));
const C = sb.C, SN = sb.SN;

const cellsOf = (line) => String(line || "").split("|").slice(1, -1).map((x) => x.trim());
const sm = (o) => { const m = new Map(); for (const s of o.specs || []) { let k = s.key, i = 0; while (m.has(k + "#" + i)) i++; m.set(k + "#" + i, s); } return m; };
const top = (o) => JSON.stringify({ model: o.model, genset: o.genset ?? null, power: o.power ?? null, freq: o.freq ?? null, other: o.other ?? null, kind: o.kind, makes: (o.makes || []).map((m) => m.name) });

const rows = [], recChg = new Set(), topChg = [];
let lostRec = 0, addRec = 0;
function cmpSet(MA, MB, tag) {
  for (const [k, oa] of MA) {
    const ob = MB.get(k);
    if (!ob) { lostRec++; rows.push([tag, k, "", "", "MẤT BẢN GHI", "", "", ""]); continue; }
    if (top(oa) !== top(ob)) topChg.push([tag, k, top(oa), top(ob)]);
    const a = sm(oa), b = sm(ob);
    for (const sk of new Set([...a.keys(), ...b.keys()])) {
      const x = a.get(sk), y = b.get(sk);
      if (x && y && x.value === y.value && x.label === y.label) continue;
      recChg.add(tag + k);
      let cls;
      if (x && !y) cls = "mất";
      else if (!x && y) cls = "thêm";
      else if (x.value === y.value) cls = "đổi nhãn";
      else if (x.key === "bore" && String(y.value).startsWith(String(x.value).replace(/\s*mm$/i, "").trim() + " × ")) cls = "cặp hoàn tất";
      else cls = "đổi";
      rows.push([tag, k, ob.model ?? oa.model, ob.genset ?? oa.genset ?? "", cls, sk.split("#")[0], x ? `${x.value} ⟨${x.label}⟩` : "", y ? `${y.value} ⟨${y.label}⟩${y.joinedCells ? " jc=" + JSON.stringify(y.joinedCells) : ""}${y.comboCyl ? " combo=" + y.comboCyl : ""}${y.unitCell ? " uc=" + y.unitCell : ""}` : "", ob.line ?? oa.line ?? ""]);
    }
  }
  for (const k of MB.keys()) if (!MA.has(k)) { addRec++; rows.push([tag, k, "", "", "THÊM BẢN GHI", "", "", ""]); }
}
cmpSet(ra, rb, "R");
cmpSet(ga, gb, "G");
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, "doi.tsv"), ["tập\tkhoá\tmodel\tgenset\tloại\ttrường\tmain\tPR\tdòng", ...rows.map((r) => r.join("\t"))].join("\n"));
const cnt = {};
for (const r of rows) { const k = `${r[4]}|${r[5]}`; cnt[k] = (cnt[k] || 0) + 1; }
const bySup = {};
for (const k of recChg) { const s = k.slice(1).split("|")[0]; bySup[s] = (bySup[s] || 0) + 1; }
console.log(JSON.stringify({ main: ra.size, pr: rb.size, gMain: ga.size, gPr: gb.size, recChanged: recChg.size, lostRec, addRec, topChanged: topChg.length, cnt, bySup }, null, 1));
fs.writeFileSync(path.join(OUT, "top.tsv"), topChg.map((r) => r.join("\t")).join("\n"));

// ---- hình học + NCC khác cho mọi bản ghi PR có bore cặp mới (thêm / cặp hoàn tất / đổi) ----
const normOf = (o) => { try { return SN.normalizeRecord(o, o.lines?.rows || (o.line ? [o.line] : [])); } catch { return []; } };
const pick = (norm, k) => norm.find((r) => r.key === k);
// số đông bore theo khoá động cơ, theo NCC (PR), chuỗi "b×s"
const boreByKey = new Map();
for (const [k, o] of rb) {
  if (o.kind !== "engine") continue;
  const key = C.keyOf(o.model || ""); if (!key) continue;
  const nb = pick(normOf(o), "bore")?.bore; if (!nb?.bore || !nb?.stroke) continue;
  const v = `${+nb.bore}×${+nb.stroke}`;
  if (!boreByKey.has(key)) boreByKey.set(key, new Map());
  const m = boreByKey.get(key); if (!m.has(v)) m.set(v, new Set()); m.get(v).add(o.supplierId);
}
const geo = [];
for (const r of rows) {
  if (r[0] !== "R" || r[5] !== "bore" || !["thêm", "cặp hoàn tất", "đổi"].includes(r[4])) continue;
  const o = rb.get(r[1]); const norm = normOf(o);
  const b = pick(norm, "bore")?.bore, z = pick(norm, "cyl")?.count, d = pick(norm, "disp");
  const L = d && d.num != null && (d.unit === "L" || !d.unit) ? d.num : null;
  const g = b?.bore && b?.stroke && z ? Math.PI / 4 * b.bore ** 2 * b.stroke * z / 1e6 : null;
  const off = g && L ? (g - L) / L * 100 : null;
  const key = o.kind === "engine" ? C.keyOf(o.model || "") : null;
  const others = key && boreByKey.get(key) ? [...boreByKey.get(key)].map(([v, ss]) => [v, [...ss].filter((s) => s !== o.supplierId)]).filter(([, ss]) => ss.length) : [];
  const mine = b?.bore ? `${+b.bore}×${+b.stroke}` : "?";
  const oth = others.sort((x, y) => y[1].length - x[1].length);
  const verdictN = !oth.length ? "không NCC khác" : oth[0][0] === mine ? (oth.length === 1 ? "khớp NCC khác" : "khớp số đông NCC khác") : oth.some(([v]) => v === mine) ? "khớp một phần" : "KHÁC NCC khác";
  geo.push([r[1], o.kind, o.model, o.genset ?? "", mine, z ?? "", L ?? "", g ? g.toFixed(3) : "", off != null ? off.toFixed(1) : "", off != null && Math.abs(off) > 5 ? "LỆCH>5%" : off != null ? "ok" : "thiếu số", verdictN, oth.map(([v, ss]) => `${v}:${ss.length}`).join(" "), r[4], o.line ?? ""]);
}
fs.writeFileSync(path.join(OUT, "hinh-hoc.tsv"), ["khoá\tloại\tmodel\tgenset\td×s\tz\tdisp L\thình học L\tlệch %\thình học\tNCC khác\tphiếu NCC khác\tloại đổi\tdòng", ...geo.map((r) => r.join("\t"))].join("\n"));
const gc = {}; for (const g of geo) { const k = `${g[1]}|${g[9]}|${g[10]}`; gc[k] = (gc[k] || 0) + 1; }
console.log(JSON.stringify(gc, null, 1));

// ---- giá trị "thêm" không phải bore/cyl ở bản ghi có cặp hai ô: đối chiếu ô nguồn ----
const past = [];
for (const r of rows) {
  if (r[0] !== "R" || r[4] !== "thêm" || r[5] === "bore" || r[5] === "cyl") continue;
  const o = rb.get(r[1]); const s = supB.get(o.supplierId); const t = s.specTables[o.table];
  const sp = (o.specs || []).find((x) => x.key === r[5] && r[7].startsWith(String(x.value) + " ⟨"));
  const cells = cellsOf(o.line);
  const hits = cells.map((c, i) => [c, i]).filter(([c]) => c === String(sp?.value)).map(([, i]) => i);
  const hdr = (t.header || []).map(cellsOf);
  const titles = hits.map((i) => hdr.map((h) => h[i] ?? "∅").join(" / "));
  const ok = hits.length === 1 && hdr.some((h) => h[hits[0]] === sp?.label);
  past.push([o.supplierId, o.n, o.genset ?? "", o.model, r[5], sp?.value, sp?.label, hits.join(","), titles.join(" ‖ "), ok ? "đúng cột" : hits.length > 1 ? "nhiều ô cùng chữ" : "XEM", o.line]);
}
fs.writeFileSync(path.join(OUT, "past.tsv"), ["NCC\tn\tgenset\tmodel\ttrường\tgiá trị\tnhãn\tcột\ttiêu đề cột\tsoát\tdòng", ...past.map((r) => r.join("\t"))].join("\n"));
const pc = {}; for (const p of past) { const k = `${p[0]}|${p[4]}|${p[9]}`; pc[k] = (pc[k] || 0) + 1; }
console.log(JSON.stringify(pc, null, 1));
