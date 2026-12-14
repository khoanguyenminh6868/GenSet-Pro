// node kotload2.mjs <wt> <kot2.json> <ocr/out/koten-power> <báo cáo.tsv> — koten-ocr-2 (Khoa duyệt 14/12/2026, bàn giao mục 1–3):
//  (1) bảng OCR cũ KHÁC URL (n4001/4002/4009–4012/4014/4015): dòng cùng tổ máy + động cơ + 4 số công suất với dòng của tệp mới cùng
//      series + Hz (khác số "(n)" trong tên) → chỉ THÊM 3 ô Cylinders / Displacement (L) / Governor vào dòng cũ; ô cũ giữ từng chữ.
//      Nguồn của ô thêm: ghi trong .md của bảng cũ (URL + sha256 tệp mới + số nguồn n chứa chữ OCR của tệp mới).
//  (2) mã đọc sai của lượt cũ (n4005 KB30DS / KB60DS, n4014 KP180DS5): chữ bảng giữ nguyên, sửa bằng ROW_EXCEPTIONS setgenset ở
//      web/catalog.js; ở đây coi mã đã sửa khi so dòng (để thêm ô theo (1) / quy tắc cùng URL của #1686).
//  (3) dòng tờ tự làm tròn kW (row.powerExc của kotdecide2): nạp như tờ in khi model + động cơ chưa có ở koten; bảng riêng mỗi tệp,
//      NỐI CUỐI mảng specTables (không dịch số thứ tự bảng cũ), n = nguồn của tệp đó (n ≥ 4016 sẵn có, hoặc nguồn mới).
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const [, , wt, kf, ocrDir, repF] = process.argv;
await import(pathToFileURL(path.join(wt, "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const ID = "koten-power", recF = path.join(wt, "suppliers/cn", ID + ".json"), srcDir = path.join(wt, "suppliers/sources", ID);
const raw0 = fs.readFileSync(recF, "utf8");
const S = JSON.parse(raw0);
const recs = C.fromSupplier(S, []).filter((o) => o.kind === "engine" && o.genset);
const TODAY = "2026-12-14";
const RUNS = "GitHub Actions nhánh pdf-dot-3/ocr, run 49272873524 (A, B) + 49280422007 (D)";
const TARGET = new Set([4001, 4002, 4009, 4010, 4011, 4012, 4014, 4015]);
const RENAME = { 4005: { KB30DS: "KB30D5", KB60DS: "KB60D5" }, 4014: { KP180DS5: "KP180D5" } };
const HEAD_OLD = "| Genset model | Prime kW | Prime kVA | Standby kW | Standby kVA | Engine model | Alternator";
const HEAD_ADD = "| Genset model | Prime kW | Prime kVA | Standby kW | Standby kVA | Engine model | Alternator | Cylinders | Displacement (L) | Governor |";
const HEAD_NEW = "| Genset model | Prime kW | Prime kVA | Standby kW | Standby kVA | Engine model | Cylinders | Displacement (L) | Governor |";
const cellsOf = (line) => line.replace(/^\|\s*/, "").replace(/\s*\|?\s*$/, "").split("|").map((x) => x.trim());
const lineOf = (c) => `| ${c.join(" | ")} |`.replace(/ {2,}/g, " ");
const base = (u) => decodeURIComponent(u.split("/").pop()).replace(/\(\d+\)(?=\.pdf$)/i, "");
const urlOfN = new Map(S.sources.map((s) => [s.n, s.url]));
const pwOf = (o) => [o.power?.prime?.kW, o.power?.prime?.kVA, o.power?.standby?.kW, o.power?.standby?.kVA];
const gOf = (o) => (RENAME[o.n] && RENAME[o.n][o.genset]) || o.genset;
const K = C.keyOf;
const metaOf = (sha12) => JSON.parse(fs.readFileSync(path.join(ocrDir, sha12, "meta.json"), "utf8"));
const rows = [];
for (const f of JSON.parse(fs.readFileSync(kf, "utf8"))) if (f.kind === "catalogue") for (const r of f.rows) if (r.keep.engine) rows.push({ sha12: f.sha12, url: f.url, name: f.name, hz: f.hz, ...r });
const report = [];
const augment = new Map(); // n → Map(row index → {add, r})
const load3 = new Map(); // url → rows
for (const r of rows) {
  const mine = [r.keep.prime[0], r.keep.prime[1], r.keep.standby[0], r.keep.standby[1]];
  const add = [r.keep.cyl ?? "", r.keep.disp ?? "", r.keep.gov ?? ""];
  const tag = [r.name, `p${r.page}`, r.model, r.keep.engine, mine.join("/"), add.join("/"), r.powerExc ? "lam-tron" : ""];
  const same = recs.filter((o) => K(gOf(o)) === K(r.model) && K(o.model) === K(r.keep.engine));
  const info = same.map((o) => `n${o.n}:${o.genset}:${pwOf(o).join("/")}`).join(" ");
  if (!same.length) {
    if (r.powerExc) { (load3.get(r.url) || load3.set(r.url, []).get(r.url)).push(r); report.push(["muc3-nap", ...tag, ""]); }
    else report.push(["khong-co-ban-ghi", ...tag, ""]);
    continue;
  }
  const elig = same.filter((o) => (TARGET.has(o.n) && urlOfN.get(o.n) !== r.url && base(urlOfN.get(o.n)) === base(r.url)) ||
    (RENAME[o.n] && RENAME[o.n][o.genset] && base(urlOfN.get(o.n)) === base(r.url)));
  if (r.powerExc) report.push(["muc3-da-co", ...tag, info]);
  if (!elig.length) { if (!r.powerExc) report.push(["khong-thuoc-viec-nay", ...tag, info]); continue; }
  if (elig.length > 1) { report.push(["nhieu-dong-cu", ...tag, info]); continue; }
  const o = elig[0];
  const t = S.specTables[o.table];
  if (t.n !== o.n) throw new Error(`bảng ${o.table} n${t.n} ≠ n${o.n}`);
  const line = t.rows[o.row];
  if (!line || cellsOf(line)[0] !== o.genset) throw new Error(`n${o.n} dòng ${o.row}: ${line} ≠ ${o.genset}`);
  if (JSON.stringify(pwOf(o)) !== JSON.stringify(mine)) { report.push(["giu-o-cu-khac-cong-suat", ...tag, `n${o.n}:${o.genset}:${pwOf(o).join("/")}`]); continue; }
  if (!add.some(Boolean)) { report.push(["khong-co-o-them", ...tag, `n${o.n}:${o.genset}`]); continue; }
  const m = augment.get(o.n) || augment.set(o.n, new Map()).get(o.n);
  if (m.has(o.row)) throw new Error(`n${o.n} dòng ${o.row} hai lần`);
  m.set(o.row, { add, r });
  report.push(["muc1-them-o", ...tag, `n${o.n}:${o.genset}${o.genset !== gOf(o) ? "→" + gOf(o) : ""}`]);
}
// Dòng của bảng đích cùng mã tổ máy mà khác động cơ với mọi dòng mới: liệt kê (không đụng).
for (const n of TARGET) {
  const t = S.specTables.find((x) => x.n === n);
  for (const line of t.rows) {
    const g = cellsOf(line)[0];
    const gg = (RENAME[n] && RENAME[n][g]) || g;
    const hit = rows.filter((r) => K(r.model) === K(gg) && base(r.url) === base(urlOfN.get(n)));
    if (hit.length && !hit.some((r) => K(r.keep.engine) === K(cellsOf(line)[5] || ""))) report.push(["cung-ma-khac-dong-co", n, line, hit.map((r) => `${r.name} ${r.model} ${r.keep.engine}`).join(" ; ")]);
  }
}
// Nguồn của tệp mới: n ≥ 4016 cùng URL sẵn có, hoặc nguồn mới (4025+), chữ OCR 3 lượt trong .md của nó.
let nextN = Math.max(...S.sources.map((s) => s.n).filter((n) => n >= 4000 && n < 5000)) + 1;
const srcOfUrl = new Map();
for (const s of S.sources) if (s.n >= 4016 && s.n < 5000 && !srcOfUrl.has(s.url)) srcOfUrl.set(s.url, s.n);
const newSrc = [];
function ocrText(sha12, meta) {
  const out = [];
  for (const pass of ["A", "B", "D"]) for (let p = 1; p <= meta.pages; p++) {
    const f = path.join(ocrDir, sha12, `p${p}.${pass}.txt`);
    if (fs.existsSync(f)) out.push(`--- Chữ OCR lượt ${pass} trang ${p} (${(meta.passes || {})[pass] || ""}; chưa kiểm) ---`, fs.readFileSync(f, "utf8").replace(/\f/g, "").replace(/[ \t]+$/gm, "").replace(/\n{3,}/g, "\n\n"));
  }
  return out;
}
function srcFor(r) {
  if (srcOfUrl.has(r.url)) return srcOfUrl.get(r.url);
  const n = nextN++, meta = metaOf(r.sha12);
  srcOfUrl.set(r.url, n);
  const txt = fs.readFileSync(path.join(ocrDir, r.sha12, `p${r.page}.A.txt`), "utf8").split("\n").map((l) => l.replace(/[ \t]+$/, ""));
  const tok = r.raw.A ? r.raw.A.split(" ")[0] : r.model;
  const ql = txt.find((l) => l.includes(tok) && l.length >= 8);
  const q = ql.slice(ql.indexOf(tok)).replace(/\s+/g, " ").trim(); // đoạn của dòng chữ OCR từ mã tổ máy (verify so sau khi gộp khoảng trắng)
  newSrc.push({ n, url: r.url, sha12: r.sha12, meta, quote: q, name: r.name, blocks: [] });
  return n;
}
// (1) Thêm ô vào dòng cũ.
const changed = [];
for (const [n, m] of [...augment].sort((a, b) => a[0] - b[0])) {
  const ti = S.specTables.findIndex((x) => x.n === n), t = S.specTables[ti];
  const before = t.rows.slice();
  const srcs = new Map();
  for (const { r } of m.values()) { const sn = r.url === urlOfN.get(n) ? n : srcFor(r); srcs.set(sn, r); }
  if (t.header[0] === HEAD_OLD) t.header = [HEAD_ADD];
  else if (t.header[0] !== HEAD_ADD) throw new Error(`n${n}: đầu bảng ${t.header[0]}`);
  t.rows = t.rows.map((line, i) => {
    const a = m.get(i);
    if (!a) return line;
    const c = cellsOf(line);
    if (c.length > 10 || c.slice(7).some(Boolean)) throw new Error(`n${n} dòng ${i} đã có ô 8–10: ${line}`);
    while (c.length < 7) c.push("");
    return lineOf([...c.slice(0, 7), ...a.add]);
  });
  t.rows.forEach((l, i) => { if (l !== before[i]) changed.push([n, i, before[i], l]); });
  const f = path.join(srcDir, `${n}.md`), old = fs.readFileSync(f, "utf8");
  const srcTxt = [...srcs].map(([sn, r]) => `${decodeURIComponent(r.url.split("/").pop())} (URL ${r.url}; sha256 ${metaOf(r.sha12).sha256}; chữ OCR 3 lượt ở sources/${ID}/${sn}.md, nguồn n${sn})`).join("; ");
  const ren = Object.entries(RENAME[n] || {}).filter(([g]) => [...m.keys()].some((i) => cellsOf(before[i])[0] === g));
  const note = `Cập nhật ${TODAY} (koten-ocr-2): thêm ô Cylinders / Displacement (L) / Governor cho ${m.size} dòng. NGUỒN CỦA CÁC Ô THÊM: ${srcTxt}${srcs.has(n) ? "" : " — KHÁC URL của bảng này"}; 3 lượt OCR (${RUNS}) đọc cùng model + động cơ + 4 số công suất với dòng cũ; ô chỉ nhận khi ≥ 2 lượt giống, không lượt nào ra giá trị khác hợp lệ, và bằng giá trị nhiều NCC khác nhất của cùng động cơ (≥ 2 NCC). Các ô khác của dòng (model, công suất, động cơ, đầu phát) giữ nguyên lượt ocr-specs, từng chữ.${ren.length ? ` Mã tổ máy đọc sai của lượt cũ (${ren.map(([a, b]) => `"${a}" = ${b}`).join(", ")}; đã đối chiếu ảnh trang, Khoa duyệt 14/12/2026): chữ bảng giữ nguyên, sửa bằng ngoại lệ ROW_EXCEPTIONS setgenset ở web/catalog.js.` : ""}`;
  const lines = old.split("\n");
  if (/^Cập nhật 2026-12-14 \(PDF đợt 3B\)/m.test(old)) {
    // Bảng cùng URL đã thêm ô ở #1686: thay dòng trong khối bảng đầu tệp, thêm ghi chú.
    const at = lines.findIndex((l) => l.startsWith("Cập nhật 2026-12-14 (PDF đợt 3B)"));
    for (const [, i, b, a] of changed.filter((x) => x[0] === n)) {
      const k = lines.findIndex((l, j) => j > at && l === b);
      if (k < 0) throw new Error(`n${n}: không thấy dòng ${b} trong .md`);
      lines[k] = a;
    }
    lines.splice(at + 1, 0, "", note);
    fs.writeFileSync(f, lines.join("\n"));
  } else {
    const at = lines.findIndex((l) => !l.trim());
    fs.writeFileSync(f, [...lines.slice(0, at), "", note, "", HEAD_ADD, ...t.rows, "", "--- Bản trước (ocr-specs) ---", ...lines.slice(at + 1)].join("\n"));
  }
}
// (3) Dòng tờ làm tròn: bảng riêng mỗi tệp, nối cuối mảng.
const tables3 = [];
for (const [url, rs] of load3) {
  const n = srcFor(rs[0]), r0 = rs[0];
  const title = `${r0.name.replace(/\.pdf$/i, "")} (OCR, kW làm tròn như tờ in)`;
  const ls = rs.map((r) => lineOf([r.model, r.keep.prime[0], r.keep.prime[1], r.keep.standby[0], r.keep.standby[1], r.keep.engine, r.keep.cyl ?? "", r.keep.disp ?? "", r.keep.gov ?? ""]));
  const why = rs.map((r) => `${r.model} ${r.keep.prime.join("/")} · ${r.keep.standby.join("/")} (lượt ${Object.keys(r.raw).join("")})`).join("; ");
  const block = [`Cập nhật ${TODAY} (koten-ocr-2 mục 3, Khoa duyệt 14/12/2026): ${rs.length} dòng tờ tự làm tròn kW nên kW ≠ 0,8 × kVA (${why}). NGOẠI LỆ TƯỜNG MINH từng dòng, không nới luật chung: nạp 4 số công suất NHƯ TỜ IN vì ≥ 2 lượt OCR cùng số và đã đối chiếu ảnh trang; vẫn qua: standby > prime, số trong mã = kVA, mã động cơ ≥ 2 lượt + có ở NCC khác, xi lanh / dung tích / điều tốc như luật của bảng (≥ 2 lượt + bằng giá trị nhiều NCC khác nhất). Model + động cơ chưa có ở koten.`, "", title, HEAD_NEW, ...ls];
  tables3.push({ n, title, header: [HEAD_NEW], rows: ls, block, url });
}
// Ghi nguồn mới (.md) + khối bảng mục 3 vào .md sẵn có.
for (const s of newSrc) {
  const t3 = tables3.find((t) => t.n === s.n);
  const body = [`URL: ${s.url}`, `Accessed: ${TODAY}`,
    `Via: OCR (${s.meta.tesseract}, eng; 3 lượt: A ${s.meta.passes.A}; B ${s.meta.passes.B}; D ${s.meta.passes.D}; ${RUNS}); sha256 ${s.meta.sha256}. Nguồn của các ô Cylinders / Displacement (L) / Governor thêm vào bảng OCR cũ cùng series + Hz (koten-ocr-2, ghi ở .md của bảng đó)${t3 ? " và của bảng mục 3 dưới đây" : ""}.`,
    "", ...(t3 ? [...t3.block, ""] : []), ...ocrText(s.sha12, s.meta)].join("\n");
  fs.writeFileSync(path.join(srcDir, `${s.n}.md`), body);
}
for (const t of tables3) {
  if (newSrc.some((s) => s.n === t.n)) continue;
  const f = path.join(srcDir, `${t.n}.md`), lines = fs.readFileSync(f, "utf8").split("\n");
  const at = lines.findIndex((l) => l.startsWith("--- Chữ OCR"));
  lines.splice(at, 0, ...t.block, "");
  fs.writeFileSync(f, lines.join("\n"));
}
// sources: chèn nguồn mới sau nguồn n lớn nhất < 5000 (giữ thứ tự theo n như hiện có).
for (const s of newSrc) {
  const at = S.sources.findIndex((x) => x.n > s.n);
  S.sources.splice(at < 0 ? S.sources.length : at, 0, { n: s.n, url: s.url, accessedAt: TODAY, tier: "A", quote: [s.quote], file: `sources/${ID}/${s.n}.md` });
}
for (const t of tables3) S.specTables.push({ n: t.n, title: t.title, header: t.header, rows: t.rows });
fs.writeFileSync(recF, JSON.stringify(S, null, 2) + "\n");
for (const [n, i, b, a] of changed) report.push(["dong-doi", n, i, b, a]);
for (const t of tables3) for (const l of t.rows) report.push(["dong-moi-muc3", t.n, l]);
for (const s of newSrc) report.push(["nguon-moi", s.n, s.url, s.meta.sha256, s.quote]);
fs.writeFileSync(repF, report.map((r) => r.join("\t")).join("\n") + "\n");
const cnt = {};
for (const r of report) cnt[r[0]] = (cnt[r[0]] || 0) + 1;
console.log(cnt, "thêm ô", [...augment].map(([k, m]) => `n${k}:${m.size}`).join(" "), "mục 3", tables3.map((t) => `n${t.n}:${t.rows.length}`).join(" "), "nguồn mới", newSrc.map((s) => s.n).join(" "));
