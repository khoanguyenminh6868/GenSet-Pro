// Bộ kiểm riêng PR #1618 (voltgent n1552–1593): mọi giá trị bản ghi ↔ chữ tờ sources/voltgent/N.md, hai chiều.
// node soat-1618-kiem.mjs <cây PR> <out.tsv>   (không dùng bộ đọc voltgentIR của tác giả; chỉ lấy bản ghi đã nạp qua fromSupplier)
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const dir = path.resolve(process.argv[2]), OUT = process.argv[3];
const { loadSide } = await import(pathToFileURL(path.join(dir, "suppliers/spec-diff.mjs")).href);
const side = loadSide(dir), sup = side.S.find((x) => x.id === "voltgent");
const recs = side.C.fromSupplier(sup).filter((r) => r.n >= 1552 && r.n <= 1593);
const N = (s) => String(s).replace(/[（(]/g, "(").replace(/[）)]/g, ")").replace(/\s+/g, " ").trim().toLowerCase();
// ---- bảng nhãn TỰ VIẾT: nhãn tờ (chuẩn hoá) → khoá bản ghi kỳ vọng ----
const LABEL_KEY = [
  [/^power factor \(cos phi\)$/, "pf"], [/^phase$/, "phase"], [/^standard voltage \(v\)$/, "voltage"], [/^rated speed \(rpm\)$/, "speed"],
  [/^engine type$/, "engType"], [/^governor type$/, "gov"], [/^aspiration type$/, "asp"], [/^number of cylinders and arrangement$/, "cyl"],
  [/^bore and stroke \(mm\*mm\)$/, "bore"], [/^displacement \(l\)$/, "disp"], [/^cooling system$/, "cooling"], [/^compression ratio$/, "compr"],
  [/^fuel consumption @100% load prp \(l\/h\)$/, "fuel"], [/^fuel consumption @75% load prp \(l\/h\)$/, "fuel75"], [/^fuel consumption @50% load prp \(l\/h\)$/, "fuel50"],
  [/^intake air flow \(l\/s\)$/, "intakeAir"], [/^cooling air flow \(l\/s\)$/, "coolAir"], [/^maximum exhaust temperature \( ?°c ?\)$/, "exhTemp"],
  [/^exhaust gas flow \( ?l\/s ?\)$/, "exhFlow"], [/^maximum allowed back pressure \(kpa\)$/, "backPress"], [/^starting power\(kw\)$/, "starterKw"],
  [/^auxiliary voltage \(vdc\)$/, "elecv"], [/^engine oil capacity \(l\)$/, "oil"], [/^total coolant capacity \(l\)$/, "coolant"],
];
const keyOfLabel = (l) => { const n = N(l); for (const [re, k] of LABEL_KEY) if (re.test(n)) return k; return null; };
// nhãn tờ CHỦ Ý không nạp (lý do): đầu phát không có model, ắc quy chữ, ...
const NOT_READ = [
  [/^item$/, "tiêu đề bảng"], [/^available voltages \(v\)$/, "không đọc: nhiều điện áp"], [/^injection type$/, "không đọc"], [/^lube oil consumption/, "không đọc"], [/^air filter$/, "không đọc"],
  [/^recommended battery \(ah\)$/, "ắc quy: trường chữ, mất Ah"], [/^number of batteries$/, "không đọc"], [/^winding connections/, "không đọc"], [/^coupling system$/, "không đọc"], [/^coating type$/, "không đọc"],
  [/^number of phase$/, "đầu phát (tờ không ghi model đầu phát)"], [/^power factor \(cos phi\)$/, "(PF đầu phát: xem cột 2)"], [/^poles$/, "đầu phát (không model)"], [/^insulation$/, "đầu phát (không model)"],
  [/^enclosure\(according iec-34-5\)$/, "đầu phát (không model)"], [/^excitation system$/, "đầu phát (không model)"], [/^voltage regulator$/, "đầu phát (không model)"], [/^no\. of bearings$/, "đầu phát (không model)"],
  [/^engine brand$/, "→ makes (tờ ghi hãng)"], [/^engine model$/, "→ model"], [/^diesel engine$/, "→ model"], [/^frequency \(hz\)$/, "→ freq"],
  [/^(standby|prime) power \(k(va|w)\)$/, "→ power"], [/^fuel consumption @100% load esp \(l\/h\)$/, "tiêu hao ESP (không khoá)"],
];
const rows = [["n", "genset", "loại kiểm", "nhãn tờ", "giá trị tờ", "giá trị bản ghi", "kết quả", "ghi chú"]];
const tally = {};
const add = (r, kind, label, sv, rv, res, note = "") => { rows.push([r.n, r.genset, kind, label, sv, rv, res, note]); const k = kind + "|" + res; tally[k] = (tally[k] || 0) + 1; };
for (const r of recs) {
  const src = fs.readFileSync(path.join(dir, "suppliers/sources/voltgent", r.n + ".md"), "utf8").split(/\r?\n/).slice(4);
  // bảng nhãn | giá trị (2 ô) của tờ, giữ thứ tự + phần (General / Engine / Alternator)
  const pairs = []; let part = "General";
  src.forEach((l, i) => {
    if (/^\s*Engine Data/.test(l)) part = "Engine"; else if (/^\s*Alternator Data/.test(l)) part = "Alternator";
    const c = l.split("|").map((x) => x.trim()); if (l.trim().startsWith("|") && c.length >= 3) { const cells = c.slice(1).filter((x, j, a) => !(j === a.length - 1 && x === "")); if (cells.length === 2) pairs.push({ i, part, label: cells[0], value: cells[1] }); }
  });
  // tên tổ máy dòng 1 (sau 4 dòng đầu)
  const title = src[0].trim();
  add(r, "tên", "dòng 1", title, r.genset, title === r.genset ? "KHỚP" : "LỆCH");
  const get = (re, part) => pairs.find((p) => re.test(N(p.label)) && (!part || p.part === part));
  // power / freq
  const pw = [["standby", "kVA", /^standby power \(kva\)$/], ["standby", "kW", /^standby power \(kw\)$/], ["prime", "kVA", /^prime power \(kva\)$/], ["prime", "kW", /^prime power \(kw\)$/]];
  for (const [lv, u, re] of pw) { const p = get(re, "General"), rv = r.power?.[lv]?.[u]; if (!p) { add(r, "công suất", `${lv} ${u}`, "(không có)", rv ?? "", rv == null ? "KHỚP (cả hai trống)" : "THỪA"); continue; } add(r, "công suất", p.label, p.value, rv ?? "", rv != null && Number(p.value) === rv ? "KHỚP" : rv == null ? "THIẾU" : "LỆCH"); }
  { const p = get(/^frequency \(hz\)$/, "General"); add(r, "tần số", p.label, p.value, r.freq, Number(p.value) === r.freq ? "KHỚP" : "LỆCH"); }
  { const p = get(/^engine model$/, "Engine") || get(/^engine model$/); if (!p) { console.log("không có Engine model", r.n); } else add(r, "model", p.label, p.value, r.model, p.value === r.model ? "KHỚP" : "LỆCH"); }
  { const p = get(/^diesel engine$/, "General"); add(r, "model (General)", p.label, p.value, r.model, p.value === r.model ? "KHỚP" : "KHÁC (tờ General ghi mã khác Engine Data)"); }
  // nhãn → khoá → giá trị (hai chiều)
  const used = new Set(), specs = r.specs;
  for (const p of pairs) {
    const key = keyOfLabel(p.label);
    if (!key) {
      const nr = NOT_READ.find(([re]) => re.test(N(p.label)));
      if (!nr) add(r, "tờ → bản ghi", p.label, p.value, "", "NHÃN LẠ (chưa phân loại)"); else add(r, "không nạp (chủ ý)", p.label, p.value, "", "CHỦ Ý", nr[1]);
      continue;
    }
    if (key === "pf" && p.part === "Alternator") { add(r, "không nạp (chủ ý)", p.label, p.value, "", "CHỦ Ý", "PF đầu phát"); continue; }
    if (key === "phase" && p.part === "Alternator") continue;
    // ô cắt hai dòng (asp): giá trị tờ = ô + dòng tiếp theo khi bản ghi dài hơn
    const cand = specs.filter((s) => s.key === key);
    const blank = /^\/?$/.test(p.value) || p.value === "/";
    if (!cand.length) { add(r, "tờ → bản ghi", p.label, p.value, "", blank ? "KHỚP (tờ để '/', bản ghi trống)" : "TỜ GHI, BẢN GHI KHÔNG CÓ"); continue; }
    const hit = cand.find((s) => s.value === p.value || s.value === p.value.replace(/\s+/g, " ") || (key === "asp" && s.value.startsWith(p.value)));
    if (hit) { used.add(hit); add(r, "tờ → bản ghi", p.label, p.value, hit.value, "KHỚP", hit.label === p.label ? "" : `nhãn bản ghi "${hit.label}"`); }
    else add(r, "tờ → bản ghi", p.label, p.value, cand.map((s) => s.value).join(" ; "), "LỆCH");
  }
  // bản ghi → tờ: mỗi spec phải có nguồn (đã dùng ở trên) hoặc nằm trong khối riêng
  for (const s of specs) {
    if (used.has(s)) continue;
    if (s.key === "emission") { add(r, "bản ghi → tờ", s.label, "", s.value, /Emission: Stage V/.test(src.join("\n")) && s.value === "Stage V" ? "KHỚP" : "LỆCH", "dòng '| Emission: Stage V |'"); continue; }
    if (s.key === "controller") { add(r, "bản ghi → tờ", s.label, "", s.value, src.some((l) => /The InteliLite AMF 25 offers:/.test(l)) && s.value === "InteliLite AMF 25" ? "KHỚP" : "LỆCH", "dòng 'The InteliLite AMF 25 offers:'"); continue; }
    if (s.key === "gsType") { add(r, "bản ghi → tờ", s.label, "", s.value, src.some((l) => l.includes("| " + s.value + " |")) ? "KHỚP" : "LỆCH", "cột Constructure của dòng kích thước"); continue; }
    if (s.key === "weight" || s.key === "tank") continue; // ở dưới
    add(r, "bản ghi → tờ", s.label, "", s.value, "KHÔNG CÓ NGUỒN");
  }
  // dòng kích thước: | <tên> | Open set | A | B | C | kg | L
  const dim = src.map((l) => l.split("|").map((x) => x.trim()).filter((x) => x !== "")).filter((c) => c.length === 7 && /^(Open|Silent) set$/.test(c[1]));
  const own = dim.filter((c) => c[0] === r.genset);
  const all = [...r.specs, ...(r.encSpecs || [])];
  for (const [build, kind] of [["open", "Open set"], ["enclosed", "Silent set"]]) {
    const c = own.find((x) => x[1] === kind);
    for (const [key, idx, nm] of [["weight", 5, "Dry Weight"], ["tank", 6, "Fuel Tank Capacity"]]) {
      const rv = all.find((s) => s.key === key && s.build === build);
      if (!c) { add(r, "kích thước", `${nm} ${kind}`, "(tờ không có dòng đúng tên " + r.genset + ")" + (dim.length ? " dòng khác: " + dim.map((x) => x[0]).join("/") : ""), rv?.value ?? "", rv ? "THỪA" : "KHỚP (cả hai trống)"); continue; }
      const sv = c[idx];
      add(r, "kích thước", `${nm} ${kind}`, sv, rv?.value ?? "", rv && rv.value === sv ? "KHỚP" : !rv && /^(\/|-)?$/.test(sv) ? "KHỚP (tờ '/', bản ghi trống)" : rv ? "LỆCH" : "THIẾU", rv ? "" : "bản ghi không có (có thể do luật kg/kVA)");
    }
  }
}
fs.writeFileSync(OUT, rows.map((r) => r.join("\t")).join("\n"));
console.log(recs.length, "bản ghi,", rows.length - 1, "mục kiểm");
for (const [k, v] of Object.entries(tally).sort()) console.log(String(v).padStart(6), k);
