// Bộ kiểm riêng PR #1621 (keypower, tờ OCR n 1001–1389).
//   node soat-1621-kiem.mjs <cây PR> <thư mục ocr-data/keypower> <out-prefix>
// Không dùng ocr-sheet-load.mjs / bộ đọc keypowerOCR của tác giả để quyết "nạp hay không": tự đọc _gate-*.json, pNNN.json, bảng trang máy trong cn.
// Khung dòng lấy từ sheet-templates/keypower.json (tự dựng), không từ KP_OCR_ROWS.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const [TREE, OCR, PFX] = process.argv.slice(2,5).map((x) => (x.startsWith("/") || x.startsWith(".") ? path.resolve(x) : x));
const J = (f) => JSON.parse(fs.readFileSync(f, "utf8"));
const cn = J(path.join(TREE, "suppliers/cn/keypower.json")), tpl = J(path.join(TREE, "suppliers/sheet-templates/keypower.json"));
const { loadSide } = await import(pathToFileURL(path.join(TREE, "suppliers/spec-diff.mjs")).href);
const side = loadSide(TREE), sup = side.S.find((x) => x.id === "keypower"), C = side.C;
const out = { tsv: [], sum: {} };
const bump = (k, n = 1) => (out.sum[k] = (out.sum[k] || 0) + n);
const T = (...a) => out.tsv.push(a.join("\t"));
T("phần", "id/n", "mục", "nhãn / chi tiết", "giá trị A", "giá trị B", "kết quả");

// ---- khung tờ tự dựng từ template ----
const frame = []; // {key,label,unit,ncol}
for (const b of tpl.blocks) for (const r of b.rows) frame.push({ key: r.key, label: r.label, unit: r.unit || null, ncol: (r.cols || b.cols || [1]).length });
// ---- cổng: id nhận ----
const gates = fs.readdirSync(OCR).filter((f) => /^_gate-.+\.json$/.test(f)).sort().map((f) => ({ f, g: J(path.join(OCR, f)) }));
const accepted = new Map(), idRun = new Map(); let dupIds = 0, totalIds = 0;
for (const { g } of gates) {
  const out_ = new Set([...(g.rejected || []), ...(g.noPdf || [])].map((r) => r.id));
  for (const id of g.ids) { totalIds++; if (idRun.has(id)) dupIds++; idRun.set(id, g.run); if (!out_.has(id)) accepted.set(id, g.run); }
}
bump("id trong mọi lượt", totalIds); bump("id ở ≥ 2 lượt", dupIds); bump("nhận (ids − rejected − noPdf)", accepted.size);
// ---- bảng trang máy trong cn: pid → web ----
const norm = (s) => String(s ?? "").replace(/\s+/g, "").toUpperCase();
const pageWeb = new Map();
for (const s of cn.sources) { const m = String(s.url).match(/_(p\d+)\.html$/); if (!m) continue; const t = cn.specTables.find((t) => t.n === s.n); if (!t) continue; const g = (re) => { for (const r of t.rows) { const q = String(r).match(re); if (q) return q[1].trim(); } return null; }; pageWeb.set(m[1], { model: g(/^Model:\s*(.+)$/), engine: g(/^Engine Model:\s*(.+)$/), hz: g(/^Frequency:\s*(\d+)\s*Hz$/i) }); }
// ---- bảng tờ đã nạp ----
const loaded = new Map(); // pid → {n, rows, md}
for (const t of cn.specTables) if (t.n >= 1001 && t.n <= 1999) {
  const md = fs.readFileSync(path.join(TREE, "suppliers/sources/keypower", t.n + ".md"), "utf8").split(/\r?\n/);
  const from = (md.find((l) => l.startsWith("From: ")) || "").slice(6), m = from.match(/_(p\d+)\.html$/);
  if (!m) { T("nạp", t.n, "không có From", from, "", "", "LỖI"); bump("tờ nạp không suy được id trang"); continue; }
  if (loaded.has(m[1])) { bump("id nạp hai lần"); T("nạp", t.n, "nạp hai lần", m[1], "", "", "LỖI"); }
  loaded.set(m[1], { n: t.n, t, md, url: md[0].slice(5) });
}
bump("tờ nạp (bảng Datasheet n 1001–1999)", loaded.size);
// ---- đọc từng tệp p*.json ----
const EYE = J(process.argv[5]).cells; // [5] = tệp ocr-eye (để kiểm, không dùng bộ nạp của tác giả)
const eyeUsed = new Set(); let eyeBad = 0, eyeFilled = 0, eyeVsWeb = 0;
const page = (id) => {
  const sh = J(path.join(OCR, id + ".json"));
  sh.judge.keep = sh.judge.keep || {};
  for (const e of EYE.filter((x) => x.id === id)) {
    if (sh.judge.keep[e.field]?.[0] != null) continue; // cổng đã nhận: không đụng
    if (!(e.reader1 === e.reader2 && e.reader2 === e.value)) { eyeBad++; T("ô mắt", id, "hai người đọc KHÔNG trùng giá trị nạp", e.field, e.reader1, e.reader2, "LỖI"); continue; }
    sh.judge.keep[e.field] = [e.value]; eyeUsed.add(id + "|" + e.field); eyeFilled++;
    const w = e.field === "engine" ? sh.web.engine : sh.web.model; if (norm(w) !== norm(e.value)) { eyeVsWeb++; T("ô mắt", id, "giá trị ≠ trang", e.field, e.value, w, "LỖI"); }
  }
  return sh;
};
const cellStr = (v) => (v == null ? "-" : String(v));
const expectedLines = (sh) => {
  const k = sh.judge.keep, f = sh.sheet.fields, lines = [`| GENERATOR MODEL | ${(k.model || [])[0]}`];
  for (const r of frame) {
    if (r.key === "model") continue;
    const v = r.key === "engineMake" ? (k.engineMake ? [f.engineMake[0]] : null) : k[r.key];
    if (!v || !v.some((x) => x != null)) continue;
    const vals = Array.from({ length: r.ncol }, (_, i) => cellStr(v[i]));
    lines.push(`| ${[r.label, ...(r.unit ? [r.unit] : []), ...vals].join(" | ")}`);
  }
  return lines;
};
let cellsAll = 0, cellsOk = 0, lineBad = 0, urlBad = 0, shaBad = 0, nonAcc = 0, webBad = 0, powSwap = 0, powSame = 0, powDiffWeb = 0, powNoWeb = 0;
const loadedPower = [];
for (const [pid, L] of loaded) {
  const sh = page(pid), k = sh.judge.keep, w = pageWeb.get(pid);
  if (!accepted.has(pid)) { nonAcc++; T("nạp", L.n, "nạp mà cổng không nhận", pid, "", "", "LỖI"); }
  // model / động cơ / Hz do cổng nhận = trang máy
  const ok = w && k.model?.[0] && norm(k.model[0]) === norm(w.model) && k.engine?.[0] && norm(k.engine[0]) === norm(w.engine) && k.hz?.[0] && String(k.hz[0]) === String(w.hz);
  if (!ok) { webBad++; T("nạp", L.n, "model/động cơ/Hz ≠ trang máy hoặc không nhận", pid, `${k.model?.[0]}|${k.engine?.[0]}|${k.hz?.[0]}`, `${w?.model}|${w?.engine}|${w?.hz}`, "LỖI"); }
  // tên bảng / url / sha
  const t = L.t; if (t.title !== `Datasheet: ${k.model[0]}`) T("nạp", L.n, "tiêu đề", pid, t.title, k.model[0], "LỆCH");
  if (L.url !== sh.pdf) { urlBad++; T("nạp", L.n, "URL PDF", pid, L.url, sh.pdf, "LỆCH"); }
  if (!L.md.join("\n").includes(sh.pdfSha256)) { shaBad++; T("nạp", L.n, "sha256 PDF", pid, sh.pdfSha256, "(không có trong tệp nguồn)", "LỆCH"); }
  // dòng của tệp nguồn ↔ ô cổng nhận (kỳ vọng tự dựng)
  const exp = expectedLines(sh), got = L.md.filter((l) => l.startsWith("| "));
  const setE = new Set(exp), setG = new Set(got);
  for (const e of exp) { cellsAll++; if (setG.has(e)) cellsOk++; else { lineBad++; T("dòng nguồn", L.n, "thiếu / khác", pid, e, "", "LỆCH"); } }
  for (const g of got) if (!setE.has(g)) { lineBad++; T("dòng nguồn", L.n, "THỪA (cổng không nhận)", pid, "", g, "LỆCH"); }
  // bảng cn ⊆ tệp nguồn, nguyên văn
  for (const r of t.rows) if (!setG.has(r)) { lineBad++; T("dòng bảng cn", L.n, "không có trong tệp nguồn", pid, "", r, "LỆCH"); }
  // công suất: cột 1 = prime, cột 2 = standby (so với dòng web)
  const pw = k.power || [], web = sh.web || {};
  const wp = norm(web.prime), ws = norm(web.standby);
  if (pw.length) {
    if (!web.prime && !web.standby) powNoWeb++;
    else {
      const a = norm(pw[0]), b = norm(pw[1]);
      const same = (!pw[0] || a === wp) && (!pw[1] || b === ws);
      const swap = (a && a === ws) || (b && b === wp);
      if (same) powSame++; else if (swap) { powSwap++; T("công suất", L.n, "đảo cột prime/standby so với trang", pid, pw.join(" ; "), `${web.prime} ; ${web.standby}`, "ĐẢO"); } else { powDiffWeb++; T("công suất", L.n, "khác trang (giữ cả hai)", pid, pw.join(" ; "), `${web.prime} ; ${web.standby}`, "khác"); }
    }
  }
}
bump("tờ nạp mà cổng không nhận", nonAcc); bump("tờ nạp mà model/động cơ/Hz ≠ trang hoặc không nhận", webBad); bump("URL PDF lệch", urlBad); bump("sha256 PDF không có trong tệp nguồn", shaBad);
bump("ô khung kỳ vọng (dòng) / khớp tệp nguồn", cellsAll); bump("  trong đó khớp", cellsOk); bump("dòng lệch/thừa (tệp nguồn + bảng cn)", lineBad);
bump("công suất: cột đúng thứ tự so trang", powSame); bump("công suất: ĐẢO prime/standby so trang", powSwap); bump("công suất: khác trang (không phải đảo)", powDiffWeb); bump("công suất: trang không ghi", powNoWeb);
// ---- bản ghi nạp: mỗi spec phải là ô cổng nhận đúng nhãn ----
const LABEL_OF = { speed: "Rated speed", voltage: "Available voltages", phase: "Phase", pf: "Power factor", fuel: "Fuel cons 100%", starterKw: "Starting power", weight: "Dry weight", tank: "Fuel tank", cyl: "Number of cylinders", asp: "Aspiration", bore: "Bore x Stroke", disp: "Displacement", compr: "Compression ratio", engPower: null, gov: "Speed governor", fuelsys: "Fuel system", oil: "Total lubrication system capacity", coolant: null, start: "Start type", exhTemp: "Maximum exhaust temperature", exhFlow: "Exhaust gas flow", backPress: "Maximum allowed back pressure", intakeAir: "Intake air flow", coolAir: "Cooling air flow", fuel75: "Consumption @ 75% load PRP", fuel50: "Consumption @ 50% load PRP" };
const recs = C.fromSupplier(sup).filter((r) => r.n >= 1001 && r.n <= 1999);
let sv = 0, svOk = 0, svBad = 0, noKeep = 0;
const byN = new Map(); for (const r of recs) { if (!byN.has(r.n)) byN.set(r.n, []); byN.get(r.n).push(r); }
bump("bản ghi fromSupplier của tờ OCR", recs.length);
for (const [pid, L] of loaded) {
  const sh = page(pid), k = sh.judge.keep, rs = byN.get(L.n) || [];
  const lines = new Map(); for (const l of L.md.filter((x) => x.startsWith("| "))) { const c = l.split("|").map((x) => x.trim()).filter((x) => x !== ""); lines.set(c[0] + "|" + (c.length > 1 ? c[1] : ""), c); }
  const cellsOf = (label) => { for (const [kk, c] of lines) if (kk.split("|")[0] === label) return c.slice(1); return null; };
  for (const r of rs) for (const s of [...(r.specs || []), ...(r.encSpecs || [])]) {
    sv++;
    const lab = s.label, c = cellsOf(lab);
    if (!c) { svBad++; T("bản ghi", L.n, r.kind + " " + r.model, `${s.key} / ${lab}`, s.value, "(nhãn không có trong tờ)", "LỆCH"); continue; }
    // ô: bỏ cột đơn vị nếu có
    const vals = (c.length > 1 && s.unitCell && c[0] === s.unitCell) ? c.slice(1) : c;
    const want = s.build === "enclosed" ? vals[1] : vals[0];
    const alt = vals; // tờ một cột / chữ
    const okv = want === s.value || alt.includes(s.value) || (s.key === "engPower" && vals[0] != null && (vals[0] === `${s.value} ${s.unitCell}` || vals[0].replace(/\s+/g, "") === (s.value + s.unitCell).replace(/\s+/g, "")));
    if (okv) svOk++; else { svBad++; T("bản ghi", L.n, r.kind + " " + r.model, `${s.key} / ${lab} [${s.build || ""}]`, s.value, vals.join(" ; "), "LỆCH"); }
  }
}
bump("giá trị spec của bản ghi", sv); bump("  khớp ô tờ đúng nhãn / cột", svOk); bump("  LỆCH hoặc không có ô", svBad);
// ---- bản ghi: model động cơ / công suất / tần số ----
let pm = 0, pmBad = 0;
for (const [pid, L] of loaded) {
  const sh = page(pid), k = sh.judge.keep;
  for (const r of byN.get(L.n) || []) {
    pm++;
    const wantFreq = +k.hz[0], pw = k.power || [], ex = [];
    if (r.freq !== wantFreq) ex.push(`freq ${r.freq}≠${wantFreq}`);
    const pr = (pw[0] || "").match(/^(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)$/), st = (pw[1] || "").match(/^(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)$/);
    if (pr && !(r.power?.prime && r.power.prime.kW === +pr[1] && r.power.prime.kVA === +pr[2])) ex.push(`prime ${JSON.stringify(r.power?.prime)}≠${pw[0]}`);
    if (!pr && r.power?.prime) ex.push(`prime thừa ${JSON.stringify(r.power.prime)}`);
    if (st && !(r.power?.standby && r.power.standby.kW === +st[1] && r.power.standby.kVA === +st[2])) ex.push(`standby ${JSON.stringify(r.power?.standby)}≠${pw[1]}`);
    if (!st && r.power?.standby) ex.push(`standby thừa ${JSON.stringify(r.power.standby)}`);
    if (r.kind === "engine" && norm(r.model) !== norm(k.engine[0])) ex.push(`model ${r.model}≠${k.engine[0]}`);
    if (ex.length) { pmBad++; T("bản ghi", L.n, r.kind + " " + r.model, "model/công suất/Hz", ex.join("; "), "", "LỆCH"); }
  }
}
bump("bản ghi kiểm công suất / Hz / model", pm); bump("  lệch", pmBad);
const eyeAll = EYE.map((e) => e.id + "|" + e.field);
bump("ô mắt trong tệp", EYE.length); bump("ô mắt đã điền (cổng để trống, hai người trùng)", eyeFilled); bump("ô mắt hai người KHÔNG trùng", eyeBad); bump("ô mắt giá trị ≠ trang", eyeVsWeb);
for (const e of EYE) { const key = e.id + "|" + e.field; if (!eyeUsed.has(key)) { const gl = loaded.has(e.id); T("ô mắt", e.id, "không dùng", e.field, e.value, gl ? "tờ nạp, ô cổng đã nhận hoặc hai người không trùng" : "tờ không nạp", "GHI"); bump("ô mắt không dùng" + (gl ? " (tờ nạp)" : " (tờ không nạp)")); } }
fs.writeFileSync(PFX + "-kiem.tsv", out.tsv.join("\n"));
console.log(JSON.stringify(out.sum, null, 1));
