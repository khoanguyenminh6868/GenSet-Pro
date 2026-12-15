// OCR sheets → supplier data (keypower-pr-du-lieu, điều phối 13/12/2026). Reads the OCR results of one supplier (branch
// `ocr/<ncc>-run`, folder `ocr-data/<ncc>/`: one `<id>.json` per web page, `_gate-<run>.json` per run) and writes, for every
// sheet the gate ACCEPTED in a run, whose model, engine and Hz the sheet itself prints and are the web page's own, a table
// "Datasheet: <model>" (n 1001… in the sheet number range, `isSheetNo`) into suppliers/cn/<ncc>.json and the sheet's lines into
// suppliers/sources/<ncc>/<n>.md. A value is a cell the gate KEPT (`judge.keep`), word for word; nothing is read again, mended,
// converted or guessed. The table keeps only the lines catalog.js's reader (SHEET_PICK.keypowerOCR) reads; the source file keeps
// every kept cell. Sheets not loaded are listed with the reason (--report <tsv>).
//
//   node suppliers/ocr-sheet-load.mjs keypower --ocr <dir> [--report <tsv>] [--dry]
//
// Earlier "Datasheet:" tables of the supplier in the sheet range are replaced (re-run safe); other tables are untouched.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { judge } from "./ocr-sheets.mjs";
const here = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(here, "..", "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;

// Model / engine of a web page table ("Model: KP-C25P", "Engine Model: 4B3.9-G1", "Frequency: 50Hz").
export function webRow(rows) {
  const get = (re) => { for (const r of rows || []) { const m = String(r).match(re); if (m) return m[1].trim(); } return null; };
  return { model: get(/^Model:\s*(.+)$/), engine: get(/^Engine Model:\s*(.+)$/), hz: get(/^Frequency:\s*(\d+)\s*Hz$/i), prime: get(/^Prime Power \(kW\/kVA\):\s*(.+)$/), standby: get(/^Standby Power \(kW\/kVA\):\s*(.+)$/) };
}
// Model trang ĐÃ SỬA theo tiêu đề (keypower-22 việc A, Khoa 15/12/2026; danh sách tường minh `KP_TEN_TRANG_SAI` của web/catalog.js,
// cùng điều kiện: n + ô Model nguyên văn + tiêu đề nguyên văn). `modelWas` = ô Model gốc của trang.
export function pageRow(t) {
  const w = webRow(t?.rows);
  const fx = (C.KP_TEN_TRANG_SAI || []).find((x) => x.n === t?.n && x.from === w.model && x.title === t?.title);
  return fx ? { ...w, model: fx.to, modelWas: fx.from } : w;
}
const same = (a, b) => a != null && b != null && String(a).replace(/\s+/g, "").toUpperCase() === String(b).replace(/\s+/g, "").toUpperCase();

// Accepted ids of every run (gate files): ids − rejected − no PDF. An id in two runs is an error (a sheet loaded twice).
export function acceptedIds(dir) {
  const ids = new Map(), seen = new Set();
  for (const f of fs.readdirSync(dir).filter((f) => /^_gate-.+\.json$/.test(f)).sort()) {
    const g = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
    const out = new Set([...(g.rejected || []), ...(g.noPdf || [])].map((r) => r.id));
    for (const id of g.ids || []) {
      if (seen.has(id)) throw new Error(`${id} ở hai lượt`);
      seen.add(id);
      if (!out.has(id)) ids.set(id, g.run);
    }
  }
  return ids;
}

// The lines of one sheet: frame rows in frame order, kept cells only ("-" for a column not kept in a two-column row).
export function sheetLines(sheet) {
  const k = sheet.judge.keep, f = sheet.sheet.fields, lines = [`| GENERATOR MODEL | ${k.model[0]}`];
  for (const r of C.KP_OCR_ROWS) {
    // The make cell as the sheet prints it ("Cummins®"; the gate keeps it upper-cased, without ®): the voted cell, only when kept.
    const v = r[0] === "engineMake" ? (k.engineMake ? [f.engineMake[0]] : null) : k[r[0]];
    if (!v || !v.some((x) => x != null)) continue;
    const vals = Array.from({ length: r[4] }, (_, i) => (v[i] == null ? "-" : String(v[i])));
    lines.push(C.kpOcrLine(r, vals));
  }
  return lines;
}

// Cells the gate did not keep, read by eye on the sheet's crop image (keypower-voltgent phần 2, điều phối 13/12/2026): two independent
// readers, equal character for character, no character in doubt; listed in suppliers/ocr-eye-<ncc>.json as
// { id, field, value, crop }. Only a cell the gate left empty is filled (a kept cell is never changed), only for `model` / `engine`.
export const EYE_DATE = "13/12/2026";
export function eyeCells(file) {
  const m = new Map();
  if (!file) return m;
  for (const e of JSON.parse(fs.readFileSync(file, "utf8")).cells) {
    if (!/^p\d+$/.test(e.id) || !["model", "engine"].includes(e.field) || !e.value) throw new Error(`ô soát mắt lạ: ${JSON.stringify(e)}`);
    // Tổ máy MỚI theo tờ (keypower-22 việc B, Khoa 15/12/2026, p178): ô model mang `newModel` = công suất PRP / ESP của tờ, hai người
    // đọc trùng trên ảnh; chỉ ô model, có ngày Khoa duyệt.
    const nm = e.newModel;
    if (nm && !(e.field === "model" && /^[\d.]+\/[\d.]+$/.test(nm.prime || "") && /^[\d.]+\/[\d.]+$/.test(nm.standby || "") && JSON.stringify(nm.reader1) === JSON.stringify([nm.prime, nm.standby])
      && JSON.stringify(nm.reader2) === JSON.stringify([nm.prime, nm.standby]) && /Khoa .*\d{2}\/\d{2}\/\d{4}/.test(nm.approved || ""))) throw new Error(`ô model tổ máy mới thiếu công suất hai người đọc trùng / ngày Khoa duyệt: ${JSON.stringify(e)}`);
    if (nm && e.alias) throw new Error(`ô model vừa alias vừa tổ máy mới: ${JSON.stringify(e)}`);
    // 0 / O (the keypower sheets print both with one glyph): only with the rule Khoa approved 13/12/2026 (two readers equal AND the
    // keypower page's own code, checked in main); keypower only.
    // Luật 0/O phải đứng ĐẦU chuỗi `rule` (soát #1706): chuỗi luật I/l ("I/l cùng điều kiện như 0/O …") không mở cổng 0/O.
    if (/[0O]/.test(e.value) && !(e.rule && /^0\/O/.test(e.rule))) throw new Error(`ô soát mắt có 0 / O mà không theo luật 0/O: ${JSON.stringify(e)}`);
    // I hoa / l thường (keypower-207, Khoa duyệt 14/12/2026): cùng điều kiện như 0 / O (hai người trùng + mã trang từng ký tự).
    if (/[Il]/.test(e.value) && !(e.rule && /I\/l/.test(e.rule))) throw new Error(`ô soát mắt có I / l mà không theo luật I/l: ${JSON.stringify(e)}`);
    if (e.reader1 !== e.value || e.reader2 !== e.value) throw new Error(`ô soát mắt: hai người đọc khác: ${JSON.stringify(e)}`);
    // Ngoại lệ tường minh MỘT tờ (`exception`: mã trang coi là cùng mã, ngày Khoa duyệt): không nới luật chung.
    // Cấu hình riêng (Khoa 13/12/2026, keypower-207 việc 4): ô động cơ tờ in khác trang, nạp như tờ in → `<model>@<động cơ>`.
    if (e.alias && !(e.field === "model" && e.alias.page && /Khoa .*\d{2}\/\d{2}\/\d{4}/.test(e.alias.approved || ""))) throw new Error(`ô model alias thiếu model trang / ngày Khoa duyệt: ${JSON.stringify(e)}`);
    if (e.config && !(e.field === "engine" && /Khoa .*\d{2}\/\d{2}\/\d{4}/.test(e.config.approved || ""))) throw new Error(`cấu hình riêng soát mắt thiếu ngày Khoa duyệt / không phải ô động cơ: ${JSON.stringify(e)}`);
    if (e.exception && !(e.exception.page && /Khoa .*\d{2}\/\d{2}\/\d{4}/.test(e.exception.approved || ""))) throw new Error(`ngoại lệ soát mắt thiếu mã trang / ngày Khoa duyệt: ${JSON.stringify(e)}`);
    if (!m.has(e.id)) m.set(e.id, []);
    m.get(e.id).push(e);
  }
  return m;
}
// Fills the listed cells into `judge.keep` (in place); returns the fields filled.
export function applyEye(sheet, cells) {
  const done = [];
  if (!cells || !sheet.judge) return done;
  sheet.judge.keep = sheet.judge.keep || {};
  for (const e of cells) {
    if (sheet.judge.keep[e.field]?.[0] != null) continue;
    sheet.judge.keep[e.field] = [e.value];
    done.push(e.field);
  }
  return done;
}

// Tờ cổng loại vì đọc sai ô MODEL (keypower-207 việc 4, Khoa duyệt 14/12/2026): id cổng loại (`rejected`, không tính `noPdf`) có ô
// model soát mắt. Trả về Map id → lượt.
export function rescuedIds(dir, eyeOf) {
  const out = new Map();
  for (const f of fs.readdirSync(dir).filter((f) => /^_gate-.+\.json$/.test(f)).sort()) {
    const g = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
    for (const r of g.rejected || []) if ((eyeOf.get(r.id) || []).some((e) => e.field === "model")) out.set(r.id, g.run);
  }
  return out;
}
// Ô model soát mắt (hai người trùng, = model trang TỪNG KÝ TỰ) thay chữ OCR của ô model, rồi chạy lại cổng (`judge`, cùng mã cổng
// với lượt đọc) cho mọi ô khác. Sửa `sheet` tại chỗ; trả { was } (chữ OCR cũ) hoặc { why } khi không cứu.
export function rescue(sheet, cells, web) {
  const m = (cells || []).find((e) => e.field === "model");
  if (!m) return { why: "cổng kiểm loại, không có ô model soát mắt" };
  // `alias` (keypower-22, Khoa duyệt 15/12/2026): tờ in tên KHÁC trang mà công suất + động cơ + Hz là của trang → nạp vào model
  // TRANG, chỉ cho tờ có ô này (tên in trên tờ giữ ở tệp nguồn). Ô công suất tờ khác trang thì bỏ (không đè số đang có).
  const alias = m.alias && m.alias.page === web?.model ? m.alias : null;
  if (m.alias && !alias) return { why: `ô model alias "${m.value}" → "${m.alias.page}" ≠ model trang "${web?.model ?? ""}": không cứu` };
  // Tổ máy MỚI theo tờ (`newModel`, p178): cổng so với chính tờ (model + công suất hai người đọc trùng), không so với máy của trang
  // (model khác, công suất khác, tiêu hao của máy khác → bỏ so); động cơ, Hz, tiêu đề (hãng) vẫn là của trang.
  if (m.newModel && web) web = { ...web, model: m.value, prime: m.newModel.prime, standby: m.newModel.standby, fuel: null, newModel: true };
  if (!web || (!alias && m.value !== web.model)) return { why: `ô model soát mắt "${m.value}" ≠ model trang "${web?.model ?? ""}" từng ký tự: không cứu` };
  const was = sheet.sheet.fields.model?.[0] ?? null, bad = { ...sheet.sheet.bad };
  delete bad.model;
  sheet.sheet = { ...sheet.sheet, fields: { ...sheet.sheet.fields, model: [alias ? web.model : m.value] }, bad };
  // Cổng so với model trang ĐÃ SỬA (pageRow) / tổ máy mới, không với ô Model gốc đã lưu trong tệp OCR.
  const gw = { ...sheet.web, model: web.model, ...(web.newModel ? { prime: web.prime, standby: web.standby, fuel: null } : {}) };
  sheet.judge = judge(sheet.sheet, gw, "keypower");
  if (sheet.judge.reject) return { why: `ô model soát mắt, chạy lại cổng vẫn loại: ${sheet.judge.reject}` };
  const dropped = [];
  // Tờ của trang sửa tên (p223 / p524 / p497): trước đây nạp qua `alias` (bỏ ô công suất tờ khác trang); giữ đúng cách đó.
  if (alias || web.modelWas) for (const o of sheet.judge.off || []) {
    const i = o.key === "prime" ? 0 : o.key === "standby" ? 1 : -1, k = sheet.judge.keep.power;
    if (i < 0 || !k || k[i] == null) continue;
    dropped.push(`${o.key} "${k[i]}" ↔ trang "${o.web}"`); k[i] = null;
    if (k.every((x) => x == null)) delete sheet.judge.keep.power;
  }
  if (alias || web.modelWas) sheet.judge.eye = (sheet.judge.eye || []).filter((x) => x !== "prime" && x !== "standby");
  return { was, alias: alias ? m.value : null, dropped, fixedPage: web.modelWas ?? null, newModel: web.newModel ? web : null };
}

// `exc`: ngoại lệ tường minh của chính tờ này ({ engine: { sheet, page } }, từ ô soát mắt có `exception`): mã tờ `sheet` coi là
// mã trang `page` chỉ khi cả hai đúng từng ký tự (p799 "6KTAA25-G321" ↔ "6KTAA25-G32.1", Khoa 14/12/2026).
export function decide(sheet, web, exc = {}) {
  const k = sheet.judge.keep;
  const eq = (f) => same(k[f][0], web[f]) || (exc[f] != null && exc[f].sheet === k[f][0] && (exc[f].config || exc[f].page === web[f]));
  if (sheet.judge.reject) return { why: `cổng kiểm loại: ${sheet.judge.reject}` };
  if (!k.model?.[0]) return { why: `tờ không đọc được model (${sheet.judge.drop?.model || "trống"})` };
  if (!same(k.model[0], web.model)) return { why: `model tờ "${k.model[0]}" ≠ trang "${web.model}"` };
  if (!k.engine?.[0]) return { why: `tờ không có mã động cơ đã nhận (${sheet.judge.drop?.engine || "trống"}; tờ đọc "${sheet.sheet.fields.engine?.[0] ?? ""}", trang "${web.engine}")` };
  if (!eq("engine")) return { why: `động cơ tờ "${k.engine[0]}" ≠ trang "${web.engine}"` };
  if (!k.hz?.[0]) return { why: `tờ không có tần số đã nhận (${sheet.judge.drop?.hz || "trống"})` };
  if (String(k.hz[0]) !== String(web.hz)) return { why: `tần số tờ ${k.hz[0]} ≠ trang ${web.hz}` };
  return { ok: true };
}

function main() {
  const args = process.argv.slice(2), opt = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
  const id = args[0], dir = opt("--ocr");
  if (id !== "keypower" || !dir) { console.error("usage: ocr-sheet-load.mjs keypower --ocr <dir> [--eye <json>] [--report <tsv>] [--dry]"); process.exit(2); }
  const cnFile = path.join(here, "cn", `${id}.json`), rec = JSON.parse(fs.readFileSync(cnFile, "utf8"));
  const ids = acceptedIds(dir);
  const eyeOf = eyeCells(opt("--eye"));
  // A sheet loaded before keeps its n (KP_SPEC_SKIP, CUT_JOIN_LINES-like lists and the standard's ids name it); a sheet loaded
  // for the first time takes the number after the last one (as sheet-datasheets.mjs).
  const oldN = new Map(rec.sources.filter((s) => C.isSheetNo(s.n)).map((s) => [s.url, s.n]));
  let next = Math.max(1000, ...oldN.values()) + 1;
  const pageTable = new Map();
  for (const s of rec.sources) { const m = String(s.url).match(/_(p\d+)\.html$/); if (!m) continue; const t = rec.specTables.find((t) => t.n === s.n); if (t) pageTable.set(m[1], t); }
  const isOld = (n) => C.isSheetNo(n);
  const report = [["id", "lượt", "n", "kết quả", "lý do / ghi chú", "model", "động cơ", "Hz", "công suất tờ", "công suất trang"]];
  const tables = [], sources = [];
  let n = 0;
  const rescued = rescuedIds(dir, eyeOf);
  for (const [pid, run] of [...ids, ...rescued].sort((a, b) => +a[0].slice(1) - +b[0].slice(1))) {
    const sheet = JSON.parse(fs.readFileSync(path.join(dir, `${pid}.json`), "utf8"));
    const t = pageTable.get(pid), page = t ? pageRow(t) : null;
    const res = rescued.has(pid) ? rescue(sheet, eyeOf.get(pid), page) : null;
    if (res?.why) { report.push([pid, run, "", "không nạp", res.why, "", "", "", "", ""]); continue; }
    // Tổ máy mới theo tờ (p178): so tờ với chính tờ (model + công suất soát mắt), động cơ + Hz với trang.
    const web = res?.newModel || page;
    const eyed = applyEye(sheet, eyeOf.get(pid));
    const k = sheet.judge?.keep || {};
    n = oldN.get(sheet.pdf) ?? next;
    const row = (res, why) => report.push([pid, run, res === "nạp" ? n : "", res, why, k.model?.[0] ?? "", k.engine?.[0] ?? "", k.hz?.[0] ?? "", (k.power || []).map((x) => x ?? "-").join(" · "), web ? `${web.prime ?? "-"} · ${web.standby ?? "-"}` : ""]);
    if (!web) { row("không nạp", "không có bảng trang máy của trang này trong cn/"); continue; }
    const exc = Object.fromEntries((eyeOf.get(pid) || []).filter((e) => (e.exception || e.config) && eyed.includes(e.field)).map((e) => [e.field, e.config ? { sheet: e.value, config: true } : { sheet: e.value, page: e.exception.page }]));
    const d = decide(sheet, web, exc);
    if (!d.ok) { row("không nạp", d.why); continue; }
    // Luật 0/O và I/l (chỉ keypower): the eye cell must be the page's code character for character (not only `same`); a
    // config cell (engine ≠ page by definition) with 0 / O or I / l is therefore never loaded (Khoa 14/12/2026: p280 p568 p269 p729).
    // Dấu cách KHÔNG tính (Khoa 15/12/2026, keypower-22 việc D: tờ "BF6M1013FC G2" = trang "BF6M1013FCG2"); mọi ký tự khác phải trùng.
    const oBad = (eyeOf.get(pid) || []).filter((e) => (eyed.includes(e.field) || (res && e.field === "model" && !e.alias)) && /[0OIl]/.test(e.value) && e.value.replace(/\s+/g, "") !== String(web[e.field] ?? "").replace(/\s+/g, ""));
    if (oBad.length) { row("không nạp", `ô soát mắt 0/O hoặc I/l không khớp trang từng ký tự: ${oBad.map((e) => `${e.field} "${e.value}" ↔ "${web[e.field]}"`).join(", ")}`); continue; }
    const lines = sheetLines(sheet), title = `Datasheet: ${k.model[0]}`;
    const o = C.sheetPick(id, lines);
    if (!o || o.genset !== k.model[0]) throw new Error(`${pid}: bộ đọc không đọc được tờ`);
    const eye = (sheet.judge.eye || []).length ? `công suất tờ khác trang (${sheet.judge.eye.join(", ")}): giữ cả hai` : "";
    const eyeNote = [res && "cứu tờ cổng loại: ô model soát mắt, chạy lại cổng", res?.alias && `tờ in tên "${res.alias}", nạp vào model trang (Khoa 15/12/2026)`, res?.fixedPage && `tên trang sửa theo tiêu đề: ô Model "${res.fixedPage}" → "${web.model}" (Khoa 15/12/2026)`, res?.newModel && `tổ máy MỚI theo tờ "${web.model}" (trang "${page.model}", Khoa 15/12/2026)`,res?.dropped?.length && `bỏ ô công suất tờ khác trang: ${res.dropped.join(", ")}`, exc.engine?.config && `cấu hình riêng @${exc.engine.sheet}`, eyed.length && `ô soát mắt ảnh: ${eyed.join(", ")}`].filter(Boolean).join("; ");
    row("nạp", [eye, eyeNote].filter(Boolean).join("; "));
    const accessed = String(sheet.readAt || "").slice(0, 10);
    const cellOf = (f) => (eyeOf.get(pid) || []).find((e) => e.field === f);
    const excMd = Object.entries(exc).map(([f, x]) => x.config ? ` CẤU HÌNH RIÊNG: tờ in động cơ "${x.sheet}", trang "${web[f]}" → tờ nạp như tờ in (cấu hình <model>@<động cơ> của tab Tổ máy / bản chuẩn, ${cellOf(f).config.approved}).`
      : ` NGOẠI LỆ ô ${f}: tờ in "${x.sheet}", trang "${x.page}", coi là cùng mã chỉ cho tờ này (${cellOf(f).exception.approved}).`).join("")
      + (res?.alias ? ` TÊN TRÊN TỜ: tờ in "${res.alias}" (hai người đọc trùng), trang là "${web.model}"; công suất + động cơ + Hz của tờ là của trang → nạp vào model trang, NGOẠI LỆ TƯỜNG MINH chỉ tờ này (${cellOf("model").alias.approved}); ô công suất tờ khác trang bỏ${res.dropped.length ? ` (${res.dropped.join(", ")})` : " (không có)"}.`
        : res?.fixedPage ? ` TÊN TRANG SỬA: ô "Model:" của trang ghi "${res.fixedPage}", tiêu đề trang "${t.title}" và tờ (in "${web.model}", hai người đọc trùng) ghi "${web.model}" → tên trang theo tiêu đề, NGOẠI LỆ TƯỜNG MINH (KP_TEN_TRANG_SAI của web/catalog.js, ${C.KP_TEN_TRANG_SAI.find((x) => x.n === t.n).khoa}); tờ nạp vào model đã sửa, ô công suất tờ khác trang bỏ${res.dropped.length ? ` (${res.dropped.join(", ")})` : " (không có)"}.`
        : res?.newModel ? ` TỔ MÁY MỚI THEO TỜ: cổng loại tờ vì model tờ khác trang; ô model + công suất SOÁT MẮT ảnh cắt: tờ in "${web.model}" (hai người đọc trùng), công suất PRP ${web.prime} · ESP ${web.standby} kW/kVA (hai người đọc trùng trên ảnh ${cellOf("model").newModel.crop}); trang chứa tờ là "${page.model}" (${page.prime} · ${page.standby}), cùng động cơ "${page.engine}" + ${page.hz} Hz → nạp thành tổ máy RIÊNG "${web.model}", không gắn vào "${page.model}" (${cellOf("model").newModel.approved}). Lưu ý: ${cellOf("model").newModel.note}.`
        : res ? ` Cổng loại tờ vì đọc sai ô model ("${res.was ?? ""}"); ô model SOÁT MẮT ảnh cắt (hai người đọc trùng, = trang từng ký tự, ${cellOf("model").date ?? EYE_DATE}) thay chữ OCR rồi chạy lại cổng cho các ô khác (keypower-207 việc 4).` : "");
    const eyeMd = !eyed.length ? excMd : ` Ô ${eyed.join(", ")}: cổng không nhận, SOÁT MẮT ảnh cắt của tờ (hai người đọc độc lập trùng từng ký tự, ${[...new Set((eyeOf.get(pid) || []).filter((e) => eyed.includes(e.field)).map((e) => e.date ?? EYE_DATE))].join(", ")}; danh sách suppliers/ocr-eye-${id}.json).${excMd}`;
    const md = [`URL: ${sheet.pdf}`, `Accessed: ${accessed}`, `From: ${sheet.url}`, "", `OCR tờ PDF ${id} (ảnh, không có lớp chữ): 6 lượt OCR bỏ phiếu, cổng kiểm nhận (lượt ${run}); chỉ ô cổng kiểm nhận. Dòng: nhãn | đơn vị (theo khung tờ sheet-templates/${id}.json) | giá trị in trên tờ (cột 2: bản vỏ SILENT TYPE; "-" = ô không nhận). PDF sha256 ${sheet.pdfSha256}.${eyeMd}`, "", ...lines, ""].join("\n");
    sources.push({ n, url: sheet.pdf, accessedAt: accessed, tier: "A", quote: [lines[0]], file: `sources/${id}/${n}.md`, _md: md });
    tables.push({ n, title, header: [], rows: o.rows });
    if (n === next) next++;
  }
  if (new Set(tables.map((t) => t.n)).size !== tables.length) throw new Error("hai tờ cùng số n");
  const loaded = report.filter((r) => r[3] === "nạp").length;
  console.log(`tờ nhận ${ids.size} + tờ cổng loại có ô model soát mắt ${rescued.size}, nạp ${loaded}, không nạp ${ids.size + rescued.size - loaded}`);
  if (opt("--report")) fs.writeFileSync(opt("--report"), report.map((r) => r.join("\t")).join("\n") + "\n");
  if (args.includes("--dry")) return;
  for (const s of rec.sources.filter((s) => isOld(s.n))) { const f = path.join(here, s.file || `sources/${id}/${s.n}.md`); if (fs.existsSync(f)) fs.unlinkSync(f); }
  rec.sources = [...rec.sources.filter((s) => !isOld(s.n)), ...sources.map(({ _md, ...s }) => s)].sort((a, b) => a.n - b.n);
  rec.specTables = [...rec.specTables.filter((t) => !isOld(t.n)), ...tables].sort((a, b) => a.n - b.n);
  for (const s of sources) fs.writeFileSync(path.join(here, s.file), s._md);
  fs.writeFileSync(cnFile, JSON.stringify(rec, null, 2) + "\n");
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) main();
