// 419 tờ cổng nhận mà không nạp: phân loại TỰ TÍNH + thử mức "nạp thêm an toàn" theo phiếu OCR thô (sheet.raw).
//   node soat-1621-419.mjs <cây PR> <ocr-data/keypower> <out-prefix>
import fs from "node:fs";
import path from "node:path";
const [TREE, OCR, PFX] = process.argv.slice(2);
const J = (f) => JSON.parse(fs.readFileSync(f, "utf8"));
const cn = J(path.join(TREE, "suppliers/cn/keypower.json"));
const gates = fs.readdirSync(OCR).filter((f) => /^_gate-.+\.json$/.test(f)).sort().map((f) => J(path.join(OCR, f)));
const accepted = new Map();
for (const g of gates) { const o = new Set([...(g.rejected || []), ...(g.noPdf || [])].map((r) => r.id)); for (const id of g.ids) if (!o.has(id)) accepted.set(id, g.run); }
const loaded = new Set();
for (const t of cn.specTables) if (t.n >= 1001 && t.n <= 1999) { const md = fs.readFileSync(path.join(TREE, "suppliers/sources/keypower", t.n + ".md"), "utf8"); loaded.add(md.match(/From: .*_(p\d+)\.html/)[1]); }
const pageWeb = new Map();
for (const s of cn.sources) { const m = String(s.url).match(/_(p\d+)\.html$/); if (!m) continue; const t = cn.specTables.find((t) => t.n === s.n); if (!t) continue; const g = (re) => { for (const r of t.rows) { const q = String(r).match(re); if (q) return q[1].trim(); } return null; }; pageWeb.set(m[1], { model: g(/^Model:\s*(.+)$/), engine: g(/^Engine Model:\s*(.+)$/), hz: g(/^Frequency:\s*(\d+)\s*Hz$/i) }); }
const nrm = (s) => String(s ?? "").toUpperCase().replace(/\s+/g, "");
const nopunct = (s) => nrm(s).replace(/[^A-Z0-9]/g, "");
const rows = [["id", "lượt", "web model", "web động cơ", "web Hz", "model nhận", "động cơ nhận", "Hz nhận", "phân loại tự tính", "lý do gốc (judge.drop)", "phiếu động cơ khớp web đúng từng ký tự /6", "khớp bỏ dấu câu /6", "phiếu model khớp web /6", "phiếu Hz khớp /6", "đủ để nạp nếu hạ ngưỡng phiếu (≥ k/6, mọi trường)"]];
const cat = {}, kTier = {};
let n = 0;
const bump = (o, k) => (o[k] = (o[k] || 0) + 1);
for (const [pid, run] of [...accepted].sort((a, b) => +a[0].slice(1) - +b[0].slice(1))) {
  if (loaded.has(pid)) continue;
  n++;
  const sh = J(path.join(OCR, pid + ".json")), k = sh.judge.keep, w = pageWeb.get(pid), raw = sh.sheet?.raw || {};
  const eng = (raw.engine || [[]])[0] || [], mod = (raw.model || [[]])[0] || [], hz = (raw.hz || [[]])[0] || [];
  let c;
  if (!w) c = "trang không có bảng trong cn";
  else if (!k.model?.[0]) c = "model không nhận";
  else if (nrm(k.model[0]) !== nrm(w.model)) c = "model khác trang";
  else if (!k.engine?.[0]) {
    const why = String(sh.judge.drop?.engine || "");
    c = "động cơ không nhận: " + (/bỏ dấu câu/.test(why) ? "chỉ khớp khi bỏ dấu câu" : /dễ lẫn/.test(why) ? "chữ dễ lẫn" : /khác trang/.test(why) ? "khác trang" : /không đủ phiếu/.test(why) ? "không đủ phiếu" : "khác: " + why.slice(0, 60));
  } else if (nrm(k.engine[0]) !== nrm(w.engine)) c = "động cơ nhận khác trang";
  else if (!k.hz?.[0]) c = "Hz không nhận";
  else if (String(k.hz[0]) !== String(w.hz)) c = "Hz khác trang";
  else c = "ĐỦ ĐIỀU KIỆN mà không nạp";
  bump(cat, c);
  const e1 = w ? eng.filter((x) => nrm(x) === nrm(w.engine)).length : 0, e2 = w ? eng.filter((x) => nopunct(x) === nopunct(w.engine)).length : 0;
  const m1 = w ? mod.filter((x) => nrm(x) === nrm(w.model)).length : 0, h1 = w ? hz.filter((x) => String(x) === String(w.hz)).length : 0;
  const kk = Math.min(k.engine?.[0] ? 6 : e1, k.model?.[0] ? 6 : m1, k.hz?.[0] ? 6 : h1);
  if (w && /^(model không nhận|model khác trang|động cơ không nhận|động cơ nhận khác trang|Hz không nhận)/.test(c)) for (let t = 6; t >= 2; t--) if (kk >= t) bump(kTier, t);
  rows.push([pid, run, w?.model ?? "", w?.engine ?? "", w?.hz ?? "", k.model?.[0] ?? "", k.engine?.[0] ?? "", k.hz?.[0] ?? "", c, String(sh.judge.drop?.engine || sh.judge.drop?.model || "").replace(/\s+/g, " ").slice(0, 120), e1, e2, m1, h1, kk]);
}
fs.writeFileSync(PFX + "-419.tsv", rows.map((r) => r.join("\t")).join("\n"));
console.log("tờ nhận mà không nạp:", n);
for (const [k, v] of Object.entries(cat).sort((a, b) => b[1] - a[1])) console.log(String(v).padStart(5), k);
console.log("bậc phiếu (số tờ có MỌI trường còn thiếu đạt ≥ k/6 phiếu khớp trang đúng từng ký tự):", JSON.stringify(kTier));
