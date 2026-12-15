// Checks every supplier record against its saved sources, no AI: node suppliers/verify.mjs [--json]
// A record passes only when each quote is found word for word in the source file it names, each number in a
// product line's power range is in the quote it cites, and every src points at a real source.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const ROLES = new Set(["genset_oem", "engine_maker", "alternator_maker", "controller_maker", "distributor", "other"]);
const STATUS = new Set(["verified", "partial", "incomplete"]);
const FUELS = new Set(["diesel", "gas", "dual", "hfo", "gasoline", "other"]);
const RATINGS = new Set(["prime", "standby", "continuous", "unspecified"]);
const UNITS = new Set(["kVA", "kW", "hp", "PS"]);
const TIERS = new Set(["A", "B", "C"]);
const KINDS = new Set(["genset", "engine", "alternator", "controller"]);
const CONTACTS = new Set(["email", "phone", "whatsapp", "wechat"]);
const MFG_SCOPES = new Set(["manufacture", "design"]);
const MFG_KEYS = new Set(["country", "city", "scope", "products", "src", "quote", "khoa", "note"]);
// Dấu hiệu tàu của câu trích `marine[]` (may-tau-phan-loai): chữ nguồn nói bản tàu / đăng kiểm tàu.
export const MARINE_SIGN = /marine|mariner|船用|船舶|渔船|船机|船检|\bship|boat|vessel|yacht|offshore|\bccs\b|\bimo\b|\bdnv\b|\blloyd/i;

// Keys a record may carry: whatever suppliers/schema.json declares (a missing schema file = no key check).
let SCHEMA_KEYS = null;
try {
  const sch = JSON.parse(fs.readFileSync(path.join(ROOT, "schema.json"), "utf8"));
  SCHEMA_KEYS = { top: new Set(Object.keys(sch.properties)), table: new Set(Object.keys(sch.properties.specTables.items.properties)) };
} catch { /* no schema next to this file */ }

// Same text either side: whitespace collapsed, full-width tildes and dashes read as their ASCII forms.
export const norm = (s) => String(s ?? "").normalize("NFKC").replace(/[～〜]/g, "~").replace(/[‐-―−]/g, "-").replace(/\s+/g, " ").trim().toLowerCase();
// "3 000" and "3.750" (space or dot thousands, as European sources write them) also read as 3000 and 3750.
export const numbersIn = (s) => {
  const t = norm(s).replace(/(\d),(\d{3})/g, "$1$2");
  return [...(t.match(/\d+(?:\.\d+)?/g) || []), ...(t.match(/\b\d{1,3}(?:[ .]\d{3})+\b/g) || []).map((g) => g.replace(/[ .]/g, ""))].map(Number);
};

// Kết luận đọc manual BĐK (comap-manual-ket-luan, điều phối 14/12/2026): lời kết luận của mình + tên manual + trang, không câu
// nguyên văn của hãng (repo công khai). Đặt ở đây (không import): bot chép riêng tệp này vào thư mục `_check`.
export const MANUAL_STATUSES = ["có sẵn", "cần mô-đun", "tuỳ cấu hình", "không thấy trong manual", "không có", "cần dongle"];
// Model của manual → khoá BĐK (CAT.keyOf của tên đầy đủ, BỎ NGOẶC: "InteliLite AMF25 (SW 1.9)" → keyOf "INTELILITEAMF25(SW19)", tra
// bằng manualKeyOf của ctl-manual.mjs; SW 1.9 là khoá riêng, không trùng "InteliLite AMF25" của NCC).
export const MANUAL_KEYS = new Map([
  ["InteliLite 4 AMF25", "INTELILITE4AMF25"], ["InteliLite 4 AMF20", "INTELILITE4AMF20"], ["InteliLite 4 AMF8", "INTELILITE4AMF8"],
  ["InteliLite 4 AMF9", "INTELILITE4AMF9"], ["InteliLite 4 MRS16", "INTELILITE4MRS16"],
  ["InteliLite AMF25 (SW 1.9)", "INTELILITEAMF25SW19"], ["InteliLite AMF20 (SW 1.9)", "INTELILITEAMF20SW19"],
  ["InteliGen 200", "INTELIGEN200"], ["InteliGen4 200", "INTELIGEN4200"], ["InteliGen 500", "INTELIGEN500"], ["InteliGen 500 G2", "INTELIGEN500G2"],
  ["InteliGen 1000", "INTELIGEN1000"], ["InteliGen NTC GC", "INTELIGENNTCGC"], ["InteliGen NTC BaseBox", "INTELIGENNTCBASEBOX"],
  ["InteliLite NT AMF25", "INTELILITENTAMF25"], ["InteliLite NT AMF20", "INTELILITENTAMF20"],
]);
const ROW_KEYS = new Set(["id", "muc", "chuc_nang", "hsmt", "ansi", "tu_khoa", "trang_thai", "mo_dun", "so_lieu", "ghi_chu", "trang"]);
const TEXT_KEYS = ["chuc_nang", "ghi_chu", "so_lieu", "mo_dun"];
// Năm từ Latinh liền nhau trở lên = có thể là câu chép của hãng (kết luận của mình viết tiếng Việt; tên mô-đun / cổng ngắn vẫn được).
const LATIN_RUN = /(?:\b[A-Za-z][A-Za-z0-9\-/.]*\b[\s,]+){4,}[A-Za-z]/;

// Khe cắm mô-đun của một model (`khe`, comap-khe-cam, Khoa duyệt 15/12/2026): `so` số khe manual ghi, `mo_dun` mô-đun cắm khe manual kể,
// `cung_luc` các cặp mô-đun manual đánh dấu cắm cùng lúc được, `khong_cung` cặp manual đánh dấu không được. Manual không ghi số khe thì
// KHÔNG có `khe` (không đoán). Trả mảng lỗi.
const KHE_KEYS = new Set(["so", "trang", "mo_dun", "cung_luc", "khong_cung", "trang_cung_luc", "ghi_chu"]), PAGES = /^\d+(?:, \d+)*$/;
function checkSlots(khe, w) {
  const out = [], mods = Array.isArray(khe?.mo_dun) ? khe.mo_dun : [];
  for (const k of Object.keys(khe || {})) if (!KHE_KEYS.has(k)) out.push(`${w}: khoá ${k} không khai`);
  if (!Number.isInteger(khe?.so) || khe.so < 1) out.push(`${w}: so phải là số khe ≥ 1`);
  if (!PAGES.test(String(khe?.trang || ""))) out.push(`${w}: cần trang (số, cách bằng ", ")`);
  if (!mods.length || new Set(mods).size !== mods.length) out.push(`${w}: mo_dun trống hoặc trùng`);
  const seen = new Set();
  for (const k of ["cung_luc", "khong_cung"]) for (const p of khe?.[k] || []) {
    const id = Array.isArray(p) ? [...p].sort().join(" + ") : "";
    if (!Array.isArray(p) || p.length !== 2 || p[0] === p[1]) out.push(`${w}: ${k} phải là cặp hai mô-đun khác nhau`);
    else if (seen.has(id)) out.push(`${w}: cặp ${id} ghi hai lần`);
    seen.add(id);
  }
  if (khe?.cung_luc?.length && khe.so < 2) out.push(`${w}: một khe thì không có cặp cắm cùng lúc`);
  if (seen.size && !PAGES.test(String(khe?.trang_cung_luc || ""))) out.push(`${w}: cần trang_cung_luc`);
  for (const t of [khe?.ghi_chu, ...mods]) if (LATIN_RUN.test(String(t || ""))) out.push(`${w}: có cụm chữ Latinh dài (không chép câu của hãng)`);
  return out;
}

// Lỗi của `manualFindings` một hồ sơ (mảng chuỗi). ctl-manual.mjs dùng lại MANUAL_KEYS / MANUAL_STATUSES.
export function checkManualFindings(rec) {
  const out = [], list = rec.manualFindings;
  if (list == null) return out;
  if (!Array.isArray(list)) return ["manualFindings: phải là mảng"];
  if (rec.role !== "controller_maker") out.push("manualFindings: chỉ hồ sơ hãng bộ điều khiển (controller_maker)");
  const ids = new Set(), models = new Set();
  for (const [i, g] of list.entries()) {
    const where = `manualFindings[${i}] ${g?.model || ""}`.trim();
    for (const k of Object.keys(g || {})) if (!["model", "manual", "sw", "khe", "rows"].includes(k)) out.push(`${where}: khoá ${k} không khai`);
    if (g?.khe != null) out.push(...checkSlots(g.khe, `${where} khe`));
    if (!MANUAL_KEYS.has(g?.model)) out.push(`${where}: model không có ở MANUAL_KEYS (verify.mjs)`);
    if (models.has(g?.model)) out.push(`${where}: model trùng`);
    models.add(g?.model);
    if (!String(g?.manual || "").trim() || !String(g?.sw || "").trim()) out.push(`${where}: cần tên manual và SW`);
    if (!Array.isArray(g?.rows) || !g.rows.length) { out.push(`${where}: không có dòng`); continue; }
    for (const r of g.rows) {
      const w = `${where} ${r?.id || "?"}`;
      for (const k of Object.keys(r || {})) if (!ROW_KEYS.has(k)) out.push(`${w}: khoá ${k} không khai${k === "quote" ? " (không chép câu nguyên văn của hãng)" : ""}`);
      if (!r?.id || ids.has(r.id)) out.push(`${w}: id trống hoặc trùng`);
      ids.add(r?.id);
      if (!String(r?.muc || "").trim() || !String(r?.chuc_nang || "").trim()) out.push(`${w}: cần muc và chuc_nang`);
      if (!MANUAL_STATUSES.includes(r?.trang_thai)) out.push(`${w}: trang_thai "${r?.trang_thai}" ngoài danh sách`);
      if (r?.trang_thai !== "không thấy trong manual" && !/^\d+(?:, \d+)*$/.test(String(r?.trang || ""))) out.push(`${w}: cần trang (số, cách bằng ", ")`);
      if (["cần mô-đun", "cần dongle"].includes(r?.trang_thai) && !String(r?.mo_dun || "").trim()) out.push(`${w}: ${r.trang_thai} phải ghi mo_dun`);
      for (const k of TEXT_KEYS) if (LATIN_RUN.test(String(r?.[k] || ""))) out.push(`${w}: ${k} có cụm chữ Latinh dài (kết luận viết bằng lời mình, không chép câu của hãng)`);
    }
  }
  return out;
}

export function checkRecord(rec, file) {
  const errors = [], warnings = [];
  const err = (m) => errors.push(m), warn = (m) => warnings.push(m);
  if (!/^[a-z0-9-]+$/.test(rec.id || "")) err("id: a-z 0-9 -");
  if (file && path.basename(file, ".json") !== rec.id) err(`id ${rec.id} khác tên file`);
  if (!rec.country || !/^[A-Z]{2}$/.test(rec.country)) err("country: mã 2 chữ");
  if (!ROLES.has(rec.role)) err(`role ${rec.role}`);
  if (!STATUS.has(rec.status)) err(`status ${rec.status}`);
  if (!rec.names?.en && !rec.names?.zh) err("names: cần tên");
  if (SCHEMA_KEYS) {
    for (const k of Object.keys(rec)) if (!SCHEMA_KEYS.top.has(k)) err(`khoá ${k} không khai trong schema.json`);
    for (const [i, t] of (rec.specTables || []).entries()) for (const k of Object.keys(t)) if (!SCHEMA_KEYS.table.has(k)) err(`specTables[${i}]: khoá ${k} không khai trong schema.json`);
  }
  const sources = new Map();
  for (const s of rec.sources || []) {
    if (sources.has(s.n)) err(`source ${s.n} trùng`);
    if (!/^https?:\/\//.test(s.url || "")) err(`source ${s.n}: url`);
    if (!TIERS.has(s.tier)) err(`source ${s.n}: tier`);
    let text = null;
    const f = s.file && path.join(ROOT, s.file);
    if (!f || !fs.existsSync(f)) err(`source ${s.n}: thiếu file ${s.file}`);
    else text = norm(fs.readFileSync(f, "utf8"));
    const quotes = Array.isArray(s.quote) ? s.quote : [s.quote];
    if (!quotes.length || quotes.some((q) => !q || String(q).length < 8)) err(`source ${s.n}: cần câu trích`);
    if (text != null) for (const q of quotes) if (q && !text.includes(norm(q))) err(`source ${s.n}: không tìm thấy câu trích "${String(q).slice(0, 80)}"`);
    sources.set(s.n, { ...s, quotes });
  }
  const srcOk = (src, where) => {
    if (!Array.isArray(src) || !src.length) { err(`${where}: thiếu src`); return []; }
    return src.map((n) => sources.get(n) || (err(`${where}: src ${n} không có`), null)).filter(Boolean);
  };
  const quoted = (list) => list.flatMap((s) => s.quotes).join(" | ");
  for (const [i, s] of (rec.strengths || []).entries()) { if (!s.text) err(`strengths[${i}]: text`); srcOk(s.src, `strengths[${i}]`); }
  for (const [i, c] of (rec.certifications || []).entries()) srcOk(c.src, `certifications[${i}] ${c.name}`);
  for (const [i, d] of (rec.vietnam?.distributors || []).entries()) srcOk(d.src, `vietnam.distributors[${i}]`);
  if (rec.founded != null) srcOk(rec.foundedSrc, "founded");
  // Contacts (contacts.mjs): the value is in a quote of its source, so it was read from the page, not typed.
  for (const [i, c] of (rec.contacts || []).entries()) {
    const where = `contacts[${i}] ${c.type} ${c.value}`;
    if (!CONTACTS.has(c.type)) err(`${where}: type`);
    if (!c.value) err(`${where}: value`);
    else if (!norm(quoted(srcOk(c.src, where))).includes(norm(c.value))) err(`${where}: không có trong câu trích nguồn`);
  }
  // Controllers (controllers.mjs): the line is in the saved page of each source it cites, and names the controller.
  for (const [i, c] of (rec.controllers || []).entries()) {
    const where = `controllers[${i}] ${c.brand} ${c.model || ""}`;
    if (!c.brand) err(`${where}: brand`);
    if (!c.text || !c.line || !norm(c.line).includes(norm(c.text))) err(`${where}: dòng nguồn không ghi "${c.text || ""}"`);
    for (const s of srcOk(c.src, where)) {
      const f = s.file && path.join(ROOT, s.file);
      if (f && fs.existsSync(f) && !norm(fs.readFileSync(f, "utf8")).includes(norm(c.line))) err(`${where}: không tìm thấy dòng trong nguồn ${s.n}`);
    }
  }
  // Where it is made (manufacturing[]): an entry with src has its quote word for word in the saved page of each source it
  // cites; one without src must be a decision of Khoa (khoa: "Khoa chốt dd/mm/yyyy"). Nothing is inferred from the model.
  if (rec.manufacturing != null && !Array.isArray(rec.manufacturing)) err("manufacturing: phải là mảng");
  for (const [i, m] of (Array.isArray(rec.manufacturing) ? rec.manufacturing : []).entries()) {
    const where = `manufacturing[${i}] ${m.country || ""} ${m.city || ""}`.trim();
    for (const k of Object.keys(m)) if (!MFG_KEYS.has(k)) err(`${where}: khoá ${k} không khai`);
    if (!/^[A-Z]{2}$/.test(m.country || "")) err(`${where}: country mã 2 chữ`);
    if (!MFG_SCOPES.has(m.scope)) err(`${where}: scope ${m.scope}`);
    const hasSrc = m.src != null || m.quote != null;
    if (m.khoa != null && !/^Khoa chốt \d{2}\/\d{2}\/\d{4}/.test(m.khoa)) err(`${where}: khoa phải bắt đầu "Khoa chốt dd/mm/yyyy"`);
    if (!hasSrc && m.khoa == null) err(`${where}: cần src + quote, hoặc khoa (quyết định của Khoa)`);
    if (m.products && !hasSrc) err(`${where}: products chỉ ghi được khi nguồn nói (cần src + quote)`);
    if (hasSrc) {
      const quotes = Array.isArray(m.quote) ? m.quote : [];
      if (!quotes.length || quotes.some((q) => !q || String(q).length < 8)) err(`${where}: cần quote (mảng câu trích nguyên văn)`);
      // Each quote is found word for word in the saved page of at least one source the entry cites.
      const pages = srcOk(m.src, where).map((s) => (s.file && fs.existsSync(path.join(ROOT, s.file)) ? norm(fs.readFileSync(path.join(ROOT, s.file), "utf8")) : ""));
      for (const q of quotes) if (q && !pages.some((t) => t.includes(norm(q)))) err(`${where}: không tìm thấy câu trích "${String(q).slice(0, 70)}" trong nguồn ${(m.src || []).join(", ")}`);
    }
  }
  // Phân loại tàu (marine[], may-tau-phan-loai, Khoa 15/12/2026): theo CHỮ NGUỒN, không suy theo mã. Mỗi mục: n có mục nguồn, quote nguyên
  // văn trong tệp nguồn n và có dấu hiệu tàu (MARINE_SIGN), lines (nếu có) là dòng của bảng cùng n; một n một mục.
  if (rec.marine != null && !Array.isArray(rec.marine)) err("marine: phải là mảng");
  const marineSeen = new Set();
  for (const [i, m] of (Array.isArray(rec.marine) ? rec.marine : []).entries()) {
    const where = `marine[${i}] n${m?.n}`;
    for (const k of Object.keys(m || {})) if (!["n", "lines", "quote"].includes(k)) err(`${where}: khoá ${k} không khai`);
    if (!Number.isInteger(m?.n)) { err(`${where}: n phải là số nguyên`); continue; }
    if (marineSeen.has(m.n)) err(`${where}: trùng n`);
    marineSeen.add(m.n);
    const s = sources.get(m.n);
    if (!s) { err(`${where}: src ${m.n} không có`); continue; }
    const text = s.file && fs.existsSync(path.join(ROOT, s.file)) ? norm(fs.readFileSync(path.join(ROOT, s.file), "utf8")) : "";
    if (!m.quote || !text.includes(norm(m.quote))) err(`${where}: không tìm thấy câu trích "${String(m.quote || "").slice(0, 70)}" trong nguồn ${m.n}`);
    if (!MARINE_SIGN.test(String(m.quote || ""))) err(`${where}: câu trích không có dấu hiệu tàu`);
    if (m.lines != null && (!Array.isArray(m.lines) || !m.lines.length)) err(`${where}: lines phải là mảng không rỗng`);
    for (const l of Array.isArray(m.lines) ? m.lines : []) if (!(rec.specTables || []).some((t) => t.n === m.n && (t.rows || []).includes(l))) err(`${where}: dòng "${String(l).slice(0, 60)}" không có trong bảng n${m.n}`);
  }
  if (rec.manufacturingNote != null && !String(rec.manufacturingNote).trim()) err("manufacturingNote: rỗng");
  // Kết luận đọc manual BĐK (comap-manual-ket-luan, điều phối 14/12/2026): nhánh riêng — lời kết luận của mình + tên manual + trang,
  // không câu nguyên văn (repo công khai), trạng thái trong danh sách đóng. Luật trích nguyên văn của mọi nguồn khác giữ nguyên.
  for (const m of checkManualFindings(rec)) err(m);
  for (const [i, p] of (rec.productLines || []).entries()) {
    const where = `productLines[${i}] ${p.series || ""}`;
    if (!KINDS.has(p.kind)) err(`${where}: kind ${p.kind}`);
    if (p.kind !== "alternator" && p.kind !== "controller" && !FUELS.has(p.fuel)) err(`${where}: fuel ${p.fuel}`);
    srcOk(p.src, where);
    if (p.power) {
      const pw = p.power;
      if (!UNITS.has(pw.unit)) err(`${where}: power.unit`);
      if (!RATINGS.has(pw.rating)) err(`${where}: power.rating`);
      if (!(pw.min > 0) || !(pw.max >= pw.min)) err(`${where}: power min/max`);
      const nums = numbersIn(quoted(srcOk(pw.src, `${where} power`)));
      for (const v of [pw.min, pw.max]) if (!nums.includes(v)) err(`${where}: số ${v} không có trong câu trích nguồn`);
    }
  }
  // Spec tables (crawl-specs.mjs): every header and row line must be in the saved page of its source.
  for (const [i, t] of (rec.specTables || []).entries()) {
    const s = sources.get(t.n);
    if (!s) { err(`specTables[${i}]: src ${t.n} không có`); continue; }
    if (!t.rows?.length) err(`specTables[${i}]: không có dòng`);
    const text = s.file && fs.existsSync(path.join(ROOT, s.file)) ? norm(fs.readFileSync(path.join(ROOT, s.file), "utf8")) : "";
    for (const l of [...(t.header || []), ...(t.rows || [])]) if (!text.includes(norm(l))) err(`specTables[${i}]: không tìm thấy dòng "${String(l).slice(0, 60)}"`);
  }
  if (rec.status === "verified") {
    if (!rec.website) err("verified: thiếu website");
  }
  if (rec.otherWebsites != null) {
    if (!Array.isArray(rec.otherWebsites)) err("otherWebsites: phải là danh sách");
    else for (const u of rec.otherWebsites) if (!/^https?:\/\/[^/\s]+/i.test(String(u))) err(`otherWebsites: "${u}" không phải địa chỉ http(s)`);
      else if (!rec.website) err("otherWebsites: có website khác mà không có website chính");
      else if (u === rec.website) err(`otherWebsites: "${u}" trùng website chính`);
  }
  if (rec.status === "verified") {
    if (!(rec.productLines || []).some((p) => p.power)) err("verified: cần ít nhất 1 dòng máy có dải công suất");
  }
  const tiers = [...sources.values()].map((s) => s.tier);
  if (rec.confidence === "high" && !tiers.includes("A")) warn("confidence high nhưng không có nguồn tier A");
  if (tiers.length && tiers.every((t) => t === "C") && rec.confidence !== "low") err("chỉ có nguồn tier C thì confidence phải là low");
  return { errors, warnings };
}

export function loadAll(dir = path.join(ROOT, "cn")) {
  return fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort().map((f) => {
    const file = path.join(dir, f);
    try { return { file, rec: JSON.parse(fs.readFileSync(file, "utf8")) }; }
    catch (e) { return { file, rec: null, parseError: e.message }; }
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const all = loadAll();
  let bad = 0;
  const count = (key) => all.reduce((m, { rec }) => (rec && (m[rec[key]] = (m[rec[key]] || 0) + 1), m), {});
  for (const { file, rec, parseError } of all) {
    if (parseError) { bad++; console.log(`✗ ${path.basename(file)}: JSON lỗi: ${parseError}`); continue; }
    const { errors, warnings } = checkRecord(rec, file);
    if (errors.length) bad++;
    console.log(`${errors.length ? "✗" : "✓"} ${rec.id} (${rec.role}, ${rec.status}, ${rec.confidence})`);
    for (const e of errors) console.log(`    lỗi: ${e}`);
    for (const w of warnings) console.log(`    lưu ý: ${w}`);
  }
  const ids = all.map(({ rec }) => rec?.id).filter(Boolean);
  for (const { rec } of all) for (const r of rec?.relatedIds || []) if (!ids.includes(r)) console.log(`lưu ý: ${rec.id} liên kết tới ${r} chưa có bản ghi`);
  console.log(`\n${all.length} bản ghi, ${bad} có lỗi`);
  console.log("role:", JSON.stringify(count("role")), " status:", JSON.stringify(count("status")), " confidence:", JSON.stringify(count("confidence")));
  // Giá trị một nguồn internet (one-source.json, one-source-check.mjs), cuối lượt; lỗi cộng vào mã thoát. `--one-source <tệp>`
  // kiểm tệp khác. Import động + .then, KHÔNG top-level await: one-source-check nạp config-bot, config-bot import tệp này;
  // await ở đây làm tệp này thành module async chưa xong → vòng chờ, node thoát 13.
  const i = process.argv.indexOf("--one-source");
  import("./one-source-check.mjs")
    .then((m) => m.runOneSource(i > 0 ? { file: path.resolve(process.argv[i + 1]) } : {}))
    .then((n) => process.exit(bad || n ? 1 : 0), (e) => { console.log(`✗ one-source.json: ${e.stack || e}`); process.exit(1); });
}
