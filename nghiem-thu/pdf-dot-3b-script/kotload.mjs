// node kotload.mjs <wt> <kot.json> <kots.json> <ocr/out/koten-power> <báo cáo.tsv> — nạp dòng OCR đợt 3B của koten vào cn/:
//  (1) dòng (model + động cơ) đã có bản ghi koten: KHÔNG thêm bản ghi. Nếu dòng đó nằm ở bảng OCR cũ (4001–4015) CÙNG URL và cùng
//      công suất → thêm 3 ô Cylinders / Displacement (L) / Governor vào chính dòng cũ (ô cũ giữ nguyên từng chữ). Còn lại: ghi báo cáo.
//  (2) dòng mới (model + động cơ chưa có): bảng mới n 4016+ cho mỗi tệp, tiêu đề = tên tệp (mang "50HZ" / "60HZ").
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const [, , wt, kf, sf, ocrDir, repF] = process.argv;
await import(pathToFileURL(path.join(wt, "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const ID = "koten-power", recF = path.join(wt, "suppliers/cn", ID + ".json"), srcDir = path.join(wt, "suppliers/sources", ID);
const S = JSON.parse(fs.readFileSync(recF, "utf8"));
const recs = C.fromSupplier(S, []).filter((o) => o.kind === "engine" && o.genset);
const TODAY = "2026-12-14";
const RUNS = "GitHub Actions nhánh pdf-dot-3/ocr, run 49272873524 (A, B) + 49280422007 (D)";
const pw = (p, s) => [p[0], p[1], s[0], s[1]];
const pwOf = (o) => [o.power?.prime?.kW, o.power?.prime?.kVA, o.power?.standby?.kW, o.power?.standby?.kVA];
const rows = [];
for (const f of JSON.parse(fs.readFileSync(kf, "utf8"))) for (const r of f.rows) if (r.keep.engine) rows.push({ file: f, sha12: f.sha12, url: f.url, name: f.name, hz: f.hz, ...r, sheet: false });
for (const r of JSON.parse(fs.readFileSync(sf, "utf8"))) if (r.keep.engine) rows.push({ sha12: r.sha12, url: r.url, name: r.name, hz: r.keep.hz, model: r.model, keep: r.keep, sheet: true });
const report = [];
const HEAD_OLD = "| Genset model | Prime kW | Prime kVA | Standby kW | Standby kVA | Engine model | Alternator";
const HEAD_ADD = "| Genset model | Prime kW | Prime kVA | Standby kW | Standby kVA | Engine model | Alternator | Cylinders | Displacement (L) | Governor |";
const HEAD_NEW = "| Genset model | Prime kW | Prime kVA | Standby kW | Standby kVA | Engine model | Cylinders | Displacement (L) | Governor |";
const cellsOf = (line) => line.replace(/^\|\s*/, "").replace(/\s*\|?\s*$/, "").split("|").map((x) => x.trim());
const urlOfN = new Map(S.sources.map((s) => [s.n, s.url]));
const augment = new Map(); // n → Map(row index → [cyl, disp, gov])
const fresh = new Map(); // url → rows
for (const r of rows) {
  const mine = pw(r.keep.prime, r.keep.standby);
  const same = recs.filter((o) => C.keyOf(o.genset) === C.keyOf(r.model) && C.keyOf(o.model) === C.keyOf(r.keep.engine));
  const add = [r.keep.cyl ?? "", r.keep.disp ?? "", r.keep.gov ?? ""];
  const base = [r.name, r.sheet ? "tờ đơn" : `p${r.page}`, r.model, r.keep.engine, mine.join("/"), add.join("/")];
  // Bảng OCR cũ có mã đọc sai "S" thay "5" (n4005 KB30DS / KB60DS, n4014 KP180DS5): dòng mới cùng động cơ mà mã chỉ khác ở đó là
  // cùng một máy — không thêm bản ghi thứ hai, không tự sửa mã cũ (không gộp mã gần giống): ghi báo cáo.
  const s5 = (g) => C.keyOf(g).replace(/DS5$/i, "D5").replace(/DS$/i, "D5");
  const near = recs.filter((o) => C.keyOf(o.model) === C.keyOf(r.keep.engine) && C.keyOf(o.genset) !== C.keyOf(r.model) && s5(o.genset) === s5(r.model));
  if (!same.length && near.length) { report.push(["trung-ma-ocr-cu-doc-sai", ...base, near.map((o) => `n${o.n}:${o.genset}:${pwOf(o).join("/")}`).join(" ")]); continue; }
  if (!same.length) { (fresh.get(r.url) || fresh.set(r.url, []).get(r.url)).push(r); report.push(["nap-moi", ...base, ""]); continue; }
  const old = same.find((o) => o.n >= 4001 && o.n <= 4015 && urlOfN.get(o.n) === r.url);
  const info = same.map((o) => `n${o.n}:${pwOf(o).join("/")}`).join(" ");
  if (old && JSON.stringify(pwOf(old)) === JSON.stringify(mine) && add.some(Boolean) && !r.sheet) {
    const m = augment.get(old.n) || augment.set(old.n, new Map()).get(old.n);
    m.set(old.row, add);
    report.push(["them-o-vao-dong-cu", ...base, info]);
  } else if (old) report.push([JSON.stringify(pwOf(old)) === JSON.stringify(mine) ? "trung-bang-cu-cung-url-khong-o-moi" : "khac-cong-suat-bang-cu-cung-url", ...base, info]);
  else report.push([same.every((o) => JSON.stringify(pwOf(o)) === JSON.stringify(mine)) ? "da-co-o-nguon-khac" : "da-co-khac-cong-suat", ...base, info]);
}
// (1) Thêm ô vào dòng cũ.
for (const [n, m] of augment) {
  const t = S.specTables.find((x) => x.n === n);
  if (t.header[0] !== HEAD_OLD) throw new Error(`n${n}: đầu bảng khác ${t.header[0]}`);
  t.header = [HEAD_ADD];
  t.rows = t.rows.map((line, i) => {
    const c = cellsOf(line);
    while (c.length < 7) c.push("");
    const a = m.get(i) || ["", "", ""];
    return `| ${[...c, ...a].join(" | ")} |`.replace(/ {2,}/g, " ");
  });
  const f = path.join(srcDir, `${n}.md`), old = fs.readFileSync(f, "utf8");
  const sha12 = rows.find((r) => r.url === urlOfN.get(n)).sha12, meta = JSON.parse(fs.readFileSync(path.join(ocrDir, sha12, "meta.json"), "utf8"));
  const note = [`Cập nhật ${TODAY} (PDF đợt 3B): thêm ô Cylinders / Displacement (L) / Governor cho ${m.size} dòng mà 3 lượt OCR mới (${RUNS}; sha256 ${meta.sha256}) đọc cùng model + động cơ + công suất; ô chỉ nhận khi ≥ 2 lượt giống, không lượt nào ra giá trị khác hợp lệ, và bằng giá trị nhiều NCC khác nhất của cùng động cơ (≥ 2 NCC). Các ô khác của dòng giữ nguyên lượt ocr-specs ${old.match(/^Accessed: (.*)$/m)?.[1] || ""}.`, "", HEAD_ADD, ...t.rows, "", "--- Bản trước (ocr-specs) ---"].join("\n");
  const lines = old.split("\n"), at = lines.findIndex((l) => !l.trim());
  fs.writeFileSync(f, [...lines.slice(0, at), "", note, ...lines.slice(at + 1), "", ...ocrText(sha12, meta)].join("\n"));
}
function ocrText(sha12, meta) {
  const out = [];
  for (const pass of ["A", "B", "D"]) for (let p = 1; p <= meta.pages; p++) {
    const f = path.join(ocrDir, sha12, `p${p}.${pass}.txt`);
    if (fs.existsSync(f)) out.push(`--- Chữ OCR lượt ${pass} trang ${p} (${(meta.passes || {})[pass] || ""}; chưa kiểm) ---`, fs.readFileSync(f, "utf8").replace(/\f/g, "").replace(/[ \t]+$/gm, "").replace(/\n{3,}/g, "\n\n"));
  }
  return out;
}
// (2) Bảng mới.
let n = Math.max(4015, ...S.specTables.filter((t) => t.n >= 4000 && t.n < 5000).map((t) => t.n)) + 1;
const nOf = [];
for (const [url, rs] of fresh) {
  const r0 = rs[0], meta = JSON.parse(fs.readFileSync(path.join(ocrDir, r0.sha12, "meta.json"), "utf8"));
  const title = `${r0.name.replace(/\.pdf$/i, "")}${r0.sheet ? ` ${r0.hz}Hz` : ""} (OCR)`;
  const lines = rs.map((r) => `| ${[r.model, ...pw(r.keep.prime, r.keep.standby), r.keep.engine, r.keep.cyl ?? "", r.keep.disp ?? "", r.keep.gov ?? ""].join(" | ")} |`.replace(/ {2,}/g, " "));
  const body = [`URL: ${url}`, `Accessed: ${TODAY}`,
    `Via: OCR (${meta.tesseract}, eng; 3 lượt: A ${meta.passes.A}; B ${meta.passes.B}; D ${meta.passes.D}; ${RUNS}); sha256 ${meta.sha256}. Chỉ giữ dòng có model + động cơ chưa có ở koten; mỗi ô nhận khi ≥ 2 lượt giống, không lượt nào ra giá trị khác hợp lệ, và qua kiểm chéo: kW = 0,8 × kVA, số trong mã = kVA, mã động cơ có ở NCC khác, xi lanh / dung tích / điều tốc bằng giá trị nhiều NCC khác nhất (tờ đơn: thêm nòng × hành trình × xi lanh = dung tích). Đã đối chiếu từng dòng với ảnh trang.`,
    ...(r0.sheet ? [`Mã tổ máy ${r0.model}: dòng tiêu đề chữ đậm của tờ không có trong chữ OCR (cả 3 lượt); lấy theo tên tệp của URL ("${r0.name}") và đã đối chiếu với ảnh trang (tờ in "${r0.model}"). Tần số ${r0.hz} Hz: dòng "Frequency" của tờ, khớp đuôi mã và tốc độ ${r0.keep.speed} RPM.`] : []),
    "", title, HEAD_NEW, ...lines, "", ...ocrText(r0.sha12, meta)].join("\n");
  fs.writeFileSync(path.join(srcDir, `${n}.md`), body);
  S.sources.push({ n, url, accessedAt: TODAY, tier: "A", quote: [lines[0]], file: `sources/${ID}/${n}.md` });
  S.specTables.push({ n, title, header: [HEAD_NEW], rows: lines });
  nOf.push([n, r0.name, rs.length]);
  n++;
}
S.sources.sort((a, b) => a.n - b.n);
S.specTables.sort((a, b) => a.n - b.n);
fs.writeFileSync(recF, JSON.stringify(S, null, 2) + "\n");
fs.writeFileSync(repF, report.map((r) => r.join("\t")).join("\n") + "\n");
const cnt = {};
for (const r of report) cnt[r[0]] = (cnt[r[0]] || 0) + 1;
console.log(cnt, "bảng mới", nOf, "dòng cũ thêm ô", [...augment].map(([k, m]) => `n${k}:${m.size}`).join(" "));
