// Kết luận đọc manual bộ điều khiển ComAp (comap-manual-ket-luan PR 2, điều phối 14/12/2026; Khoa duyệt 14/12/2026).
// Dữ liệu: `manualFindings` của hồ sơ hãng BĐK (cn/comap.json): mỗi mục một model + tên manual + SW, mỗi dòng một kết luận bằng LỜI
// CỦA MÌNH (tiếng Việt) + trang. Repo công khai: KHÔNG chép câu nguyên văn của hãng (không có trường `quote`; verify kiểm).
// Luật (bàn giao PR 2 ở nghiem-thu/comap-nap-manual.md nhánh dieu-phoi, điều phối chốt 14/12/2026 + Khoa 14/12/2026):
//  - Khoá: model của manual ↔ khoá BĐK ĐÚNG model (MANUAL_KEYS). Tên trơn / không đời ("InteliGen NTC", "IG-NTC GC", "AMF25") không
//    lấy kết luận của đời nào (vẫn "cần xác nhận đời" như PR 1). InteliLite SW 1.9 (không số 4) có khoá riêng "… (SW 1.9)".
//  - Trạng thái một dòng (`rowVerdict`): có sẵn → yes (ghi chú "Chưa chắc…" → confirm); cần mô-đun → module; tuỳ cấu hình / cần
//    dongle → confirm (tính như chưa rõ, không tự đạt, không trượt); không có → no; không thấy trong manual → null (như chưa có tin).
//  - Một chức năng nhiều dòng (`tokenVerdict`, gộp theo tu_khoa): một dòng "có sẵn" là có (dòng "cần mô-đun" của cổng thứ hai chỉ là
//    ghi chú, không che); không có dòng "có sẵn" mà có dòng mô-đun / tuỳ cấu hình → module / confirm; mọi dòng "không có" → no.
//  - Bản chuẩn (`manualFields`): chỉ THÊM, không đè số datasheet: trường bool / số chỉ khi datasheet chưa ghi; protections / alarms
//    chỉ thêm ý (id PROT_CANON) mà datasheet chưa có. Giá trị `origin: "ctl-manual"`, `raw` = câu kết luận của mình, `src` = manual + trang.
//  - Chấm (`manualChecks`, cuối phần BĐK của `check`): lá "chưa rõ" → đạt / không đạt / cần xác nhận theo kết luận; lá "đạt" (datasheet,
//    agent) mà manual ghi không có / cần mô-đun / cần dongle / tuỳ cấu hình → "cần xác nhận" (manual trái datasheet: không chọn hộ).
//    Lá "không đạt" giữ nguyên. Kết quả giữ agent ở `codeWas` (commRestore trả lại: lũy đẳng), cờ `ctlManual`.
// Hàm thuần: không import config-bot.mjs (config-bot import tệp này).
import { subsOf, isRemoteGeneric } from "./ctl-module.mjs";
import { protClause, splitClauses, srcIds, ID_VI } from "./ctl-req.mjs";

export const MANUAL_STATUSES = ["có sẵn", "cần mô-đun", "tuỳ cấu hình", "không thấy trong manual", "không có", "cần dongle"];
// Model của manual → khoá BĐK (CAT.keyOf của tên đầy đủ; SW 1.9 là khoá riêng, không trùng "InteliLite AMF25" của NCC).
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

// verify.mjs: lỗi của `manualFindings` một hồ sơ (mảng chuỗi).
export function checkManualFindings(rec) {
  const out = [], list = rec.manualFindings;
  if (list == null) return out;
  if (!Array.isArray(list)) return ["manualFindings: phải là mảng"];
  if (rec.role !== "controller_maker") out.push("manualFindings: chỉ hồ sơ hãng bộ điều khiển (controller_maker)");
  const ids = new Set(), models = new Set();
  for (const [i, g] of list.entries()) {
    const where = `manualFindings[${i}] ${g?.model || ""}`.trim();
    for (const k of Object.keys(g || {})) if (!["model", "manual", "sw", "rows"].includes(k)) out.push(`${where}: khoá ${k} không khai`);
    if (!MANUAL_KEYS.has(g?.model)) out.push(`${where}: model không có ở MANUAL_KEYS (ctl-manual.mjs)`);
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

// Mọi mục manual của các hồ sơ hãng BĐK → Map khoá → { model, manual, sw, supplierId, rows }.
export function manualIndex(suppliers = []) {
  const out = new Map();
  for (const s of suppliers || []) {
    if (s?.role !== "controller_maker" || !Array.isArray(s.manualFindings)) continue;
    for (const g of s.manualFindings) { const key = MANUAL_KEYS.get(g.model); if (key && Array.isArray(g.rows)) out.set(key, { ...g, key, supplierId: s.id }); }
  }
  return out;
}
export const tokensOf = (r) => String(r?.tu_khoa || "").split(";").map((x) => x.trim()).filter(Boolean);
// Ghi chú "Chưa chắc…" (5 dòng: AMF8 / AMF9 công suất ngược, InteliGen 500 Modbus TCP + SNMP, NTC GC màn hình): cần xác nhận (điều phối 14/12/2026).
export function rowVerdict(r) {
  const unsure = /^Chưa chắc/.test(String(r?.ghi_chu || ""));
  switch (r?.trang_thai) {
    case "có sẵn": return unsure ? "confirm" : "yes";
    case "cần mô-đun": return unsure ? "confirm" : "module";
    case "tuỳ cấu hình": case "cần dongle": return "confirm";
    case "không có": return "no";
    default: return null;
  }
}
// Một chức năng (token) của một model → { v: yes | module | confirm | no | null, rows }.
export function tokenVerdict(doc, token) {
  const rows = (doc?.rows || []).filter((r) => tokensOf(r).includes(token));
  const vs = rows.map(rowVerdict);
  const v = vs.includes("yes") ? "yes" : vs.includes("module") ? "module" : vs.includes("confirm") ? "confirm" : vs.length && vs.every((x) => x === "no") ? "no" : null;
  return { v, rows };
}
export const sentenceOf = (doc, r) => `Kết luận đọc từ manual ${doc.manual}${r.trang ? `, trang ${r.trang}` : ""}: ${r.chuc_nang} — ${r.trang_thai}${r.mo_dun ? ` (${r.mo_dun})` : ""}${r.so_lieu ? `; ${r.so_lieu}` : ""}${r.ghi_chu ? `; ${r.ghi_chu}` : ""}.`;
const srcOf = (doc, r) => ({ supplierId: doc.supplierId, manual: doc.manual, page: r.trang || null, row: r.id });

// ---------- Bản chuẩn ----------
// Trường bool của bản chuẩn BĐK mà tu_khoa có thể nêu (spec-fields.json part controller, type bool).
export const MANUAL_BOOLS = ["auto_start_stop", "mains_failure", "remote_start", "scheduler", "prot_earth_fault", "prot_reverse_power", "prot_overcurrent",
  "prot_mains_decoupling", "emergency_stop", "ecu_support", "usb", "rs232", "rs485", "ethernet", "can", "modbus_rtu", "modbus_tcp", "snmp", "cellular_sms",
  "synchronising", "load_sharing", "load_demand", "dead_bus"];
// Mức của dòng: "Mức: …" của ghi chú (dừng máy / mở máy cắt / mức 2 / phía lưới → protections; chỉ cảnh báo → alarms); không ghi mức
// thì theo mục (bảo vệ / cảnh báo); mục khác không vào hai trường này.
export function levelOf(r) {
  const m = String(r.ghi_chu || "").match(/Mức:\s*([^.]*)/);
  if (m) return /dừng máy|mở máy cắt|mức 2|bảo vệ/.test(m[1]) ? "protections" : /cảnh báo/.test(m[1]) ? "alarms" : null;
  return r.muc === "bảo vệ" ? "protections" : r.muc === "cảnh báo" ? "alarms" : null;
}
// fields (doc bản chuẩn đã có datasheet) + doc manual của CHÍNH model → fields mới (khoá sắp xếp). Chỉ thêm.
export function manualFields(fields, doc) {
  if (!doc) return fields;
  const out = { ...fields }, item = (r, value, extra = {}) => ({ value, raw: sentenceOf(doc, r), src: srcOf(doc, r), origin: "ctl-manual", suppliers: 1, ids: [doc.supplierId], ...extra });
  for (const fid of MANUAL_BOOLS) {
    if (out[fid]?.length) continue;
    const { v, rows } = tokenVerdict(doc, fid);
    const r = v === "yes" && rows.find((x) => rowVerdict(x) === "yes");
    if (r) out[fid] = [item(r, true)];
  }
  // Protections / alarms: một ý một mục (dòng "có sẵn" đầu tiên của ý đó), chỉ ý datasheet chưa ghi ở trường đó.
  const have = (fid) => new Set((out[fid] || []).flatMap((it) => (it.origin === "ctl-manual" ? it.canon || [] : srcIds(it.value))));
  for (const fid of ["protections", "alarms"]) {
    const got = have(fid), add = [];
    for (const r of doc.rows) {
      if (rowVerdict(r) !== "yes" || levelOf(r) !== fid) continue;
      for (const t of tokensOf(r)) {
        if (!ID_VI.has(t)) continue;
        if (got.has(t)) continue;
        got.add(t);
        add.push(item(r, r.chuc_nang, { canon: [t] }));
      }
    }
    if (add.length) out[fid] = [...(out[fid] || []), ...add];
  }
  // Nhật ký: chỉ số dòng ghi trơn ("1.000 dòng"); số kèm điều kiện ("500 dòng, 750 khi có khoá phần mềm") không ghi.
  if (!out.event_log?.length) {
    const r = doc.rows.find((x) => rowVerdict(x) === "yes" && tokensOf(x).includes("event_log") && /^\d{1,3}(?:\.\d{3})* dòng$/.test(String(x.so_lieu || "")));
    if (r) out.event_log = [item(r, Number(r.so_lieu.replace(/\D/g, "")))];
  }
  return Object.fromEntries(Object.keys(out).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)).map((k) => [k, out[k]]));
}

// Kiểm chéo (spec-standard-check.mjs): mọi giá trị `origin: "ctl-manual"` nằm ở doc BĐK có manual của CHÍNH khoá, `src.row` là dòng
// "có sẵn" (không "Chưa chắc") của doc đó nêu trường / id, `raw` đúng câu kết luận của dòng. → { checked, bad: [{ id, why }] }.
export function checkManualValues(docs, suppliers = []) {
  const idx = manualIndex(suppliers), out = { checked: 0, bad: [] };
  for (const d of docs || []) {
    const lists = d.part === "genset" ? Object.values(d.models || {}).map((m) => m.fields) : [d.fields || {}];
    for (const fields of lists) for (const [fid, items] of Object.entries(fields)) for (const it of items) {
      if (it?.origin !== "ctl-manual") continue;
      out.checked++;
      const bad = (why) => out.bad.push({ id: `${d.id} ${fid}`, why });
      const doc = d.part === "controller" ? idx.get(d.key) : null, r = doc?.rows.find((x) => x.id === it.src?.row);
      if (!doc || !r) { bad("không có dòng manual của chính khoá"); continue; }
      if (rowVerdict(r) !== "yes") bad("dòng manual không phải có sẵn");
      if (it.raw !== sentenceOf(doc, r)) bad("raw không phải câu kết luận của dòng");
      const want = fid === "protections" || fid === "alarms" ? (it.canon || []) : [fid];
      if (!want.length || !want.every((t) => tokensOf(r).includes(t))) bad("dòng manual không nêu trường / id này");
    }
  }
  return out;
}

// ---------- Chấm lá check ----------
// Cổng truyền thông (SUBS.k của ctl-module) → token; Modbus là MỘT trong hai.
const SUB_TOKENS = { RS485: ["rs485"], RS232: ["rs232"], USB: ["usb"], Ethernet: ["ethernet"], CAN: ["can"], SNMP: ["snmp"], BMS: ["ctl_words:BMS"],
  Modbus: { any: ["modbus_rtu", "modbus_tcp"] }, "GSM/SMS": ["cellular_sms"], "4G": ["cellular_sms"], "5G": ["cellular_sms"], "4G/5G": ["cellular_sms"] };
// Chức năng khác (tên phần không có chữ số: phần có ngưỡng số để ctl-req chấm theo bản chuẩn).
const FN_TOKENS = [
  [/\bAMF\b|mất (?:điện )?lưới|\bATS\b|chuyển (?:đổi )?nguồn tự động/i, "mains_failure"],
  [/h[oò]a (?:đồng bộ|lưới)|vận hành song song|chạy song song/i, "synchronising"],
  [/chia tải|phân chia tải/i, "load_sharing"],
  [/khởi động từ xa/i, "remote_start"],
  [/hẹn giờ/i, "scheduler"],
  [/nhật ký|lịch sử (?:sự kiện|cảnh báo|lỗi)/i, "event_log"],
  [/giờ (?:chạy|máy|vận hành)|đếm giờ/i, "ctl_words:engine hours"],
  [/hệ số công suất/i, "ctl_words:power factor"],
];
// Tên phần → danh sách nhóm token [{ any: [...] }] (mọi nhóm phải có), hoặc null (không đọc được: giữ nguyên).
export function tokenGroupsOf(name) {
  const t = String(name || "").normalize("NFC");
  if (!t.trim() || isRemoteGeneric(t)) return null;
  const subs = subsOf(t);
  if (subs.length) {
    const gs = subs.map((s) => SUB_TOKENS[s.k]);
    if (gs.some((g) => !g)) return null;
    return gs.map((g) => (Array.isArray(g) ? { any: g } : g));
  }
  const { parts } = splitClauses(t);
  const pcs = parts.map((p) => protClause(p));
  if (parts.length && pcs.every(Boolean)) return pcs.flatMap((pc) => pc.ids.map((id) => ({ any: [id === "short_circuit" ? "ctl_words:short circuit" : id] })));
  if (/\d/.test(t)) return null;
  const hit = FN_TOKENS.filter(([re]) => re.test(t));
  return hit.length === 1 ? [{ any: [hit[0][1]] }] : null;
}
const RANK = { yes: 4, module: 3, confirm: 2, null: 1, no: 0 };
// Một phần của một model → { v, rows } (v như tokenVerdict; nhóm "any" lấy kết quả tốt nhất).
export function partVerdict(doc, name) {
  const groups = tokenGroupsOf(name);
  if (!doc || !groups) return null;
  const per = groups.map((g) => g.any.map((t) => tokenVerdict(doc, t)).reduce((a, b) => (RANK[b.v] > RANK[a.v] ? b : a)));
  const vs = per.map((p) => p.v), rows = per.flatMap((p) => p.rows);
  const v = vs.includes("no") ? "no" : vs.every((x) => x === "yes") ? "yes" : vs.includes(null) ? null : vs.includes("confirm") ? "confirm" : "module";
  return { v, rows, per };
}
const VI = { yes: "có sẵn", module: "cần mô-đun", confirm: "cần xác nhận", no: "không có" };
// Các lá BĐK của một cấu hình (đã qua commWords / ctlStd / commModules / ctlOptions) + doc manual của BĐK cấu hình (khoá đúng model).
export function manualChecks(parts = [], doc, { stash }) {
  if (!doc) return;
  for (const x of parts) {
    if (x.part !== "controller" || x.ctlManual) continue;
    const pv = partVerdict(doc, x.name || x.item);
    if (!pv || !pv.v) continue;
    const first = pv.rows.find((r) => rowVerdict(r) === (pv.v === "module" ? "module" : pv.v)) || pv.rows[0];
    const quote = sentenceOf(doc, first), also = pv.rows.filter((r) => r !== first).map((r) => ({ sub: r.chuc_nang, supplierId: doc.supplierId, n: null, line: sentenceOf(doc, r) }));
    const set = (status, note, open) => {
      stash(x);
      if (x.unverified) { x.codeWas.unverifiedWas = true; delete x.unverified; }
      Object.assign(x, { status, offered: `Theo manual ${doc.model}: ${VI[pv.v]}`, sourceQuote: quote, factSrc: { supplierId: doc.supplierId, n: null, line: quote, manual: doc.manual, page: first.trang || null },
        note, ctlManual: { key: doc.key, v: pv.v, rows: pv.rows.map((r) => r.id), ...(open ? { open: true } : {}) } });
      if (also.length) x.alsoQuotes = also; else delete x.alsoQuotes;
      if (status === "confirm") x.confirm = "order"; else delete x.confirm;
      delete x.hint; delete x.wordsMissing;
    };
    if (x.status === "unclear") {
      if (pv.v === "yes") set("met", `Code chấm theo kết luận đọc manual ${doc.manual}.`);
      else if (pv.v === "no") set("not_met", `Code chấm theo kết luận đọc manual ${doc.manual}: bộ điều khiển không có chức năng này.`);
      else set("confirm", `Manual ${doc.manual} ghi ${VI[pv.v]}${pv.v === "module" ? ` (${[...new Set(pv.rows.map((r) => r.mo_dun).filter(Boolean))].join("; ")})` : ""}: cần NCC xác nhận cấu hình có chức năng này.`, true);
    } else if (x.status === "met" && pv.v !== "yes" && !(pv.v === "module" && x.viaModule?.length)) {
      set("confirm", `Datasheet / câu trả lời ghi có, nhưng manual ${doc.manual} ghi ${VI[pv.v]}: hai tài liệu hãng trái nhau, cần NCC xác nhận.`, true);
    }
  }
}
// Cổng của pairScore (bộ thấp nhất đủ): tên phần → v của manual (null = không có kết luận).
export const manualPairOf = (doc) => (doc ? (name) => partVerdict(doc, name)?.v ?? null : null);
