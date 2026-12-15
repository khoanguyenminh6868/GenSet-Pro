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
import { subsOf, isRemoteGeneric, COMM_MODULES, modShows, MODULE_LABEL } from "./ctl-module.mjs";
import { protClause, splitClauses, srcIds, ID_VI } from "./ctl-req.mjs";

// Danh sách trạng thái, khoá model và bộ kiểm `manualFindings` nằm ở verify.mjs: bot chép RIÊNG verify.mjs vào thư mục `_check`
// (findCheck của config-bot) nên verify.mjs không được import tệp nào khác.
export { MANUAL_STATUSES, MANUAL_KEYS, checkManualFindings } from "./verify.mjs";
import { MANUAL_KEYS } from "./verify.mjs";

// Khoá tra: `CAT.keyOf` giữ ngoặc ("InteliLite AMF25 (SW 1.9)" → "INTELILITEAMF25(SW19)") mà MANUAL_KEYS không có ngoặc (soát #1695 (a)):
// get / has bỏ ngoặc trước khi tra. Không khoá nào của MANUAL_KEYS có ngoặc, nên tên không đời vẫn không nhận kết luận.
export const manualKeyOf = (k) => String(k ?? "").replace(/[()]/g, "");
class ManualIndex extends Map {
  get(k) { return super.get(manualKeyOf(k)); }
  has(k) { return super.has(manualKeyOf(k)); }
}
// Mọi mục manual của các hồ sơ hãng BĐK → Map khoá → { model, manual, sw, supplierId, rows }.
export function manualIndex(suppliers = []) {
  const out = new ManualIndex();
  for (const s of suppliers || []) {
    if (s?.role !== "controller_maker" || !Array.isArray(s.manualFindings)) continue;
    for (const g of s.manualFindings) { const key = MANUAL_KEYS.get(g.model); if (key && Array.isArray(g.rows)) out.set(key, { ...g, key, supplierId: s.id }); }
  }
  // Bộ chưa có manual mà datasheet hãng ghi số khe (SHEET_SLOTS): mục không có kết luận chức năng (rows rỗng), chỉ luật khe áp.
  for (const d of SHEET_SLOTS) {
    const s = (suppliers || []).find((y) => y?.id === d.supplierId && y.role === "controller_maker");
    if (s && !out.has(d.key) && (s.specTables || []).some((t) => t.n === d.n)) out.set(d.key, { model: d.model, manual: null, sheet: `datasheet ${d.sheet} [${d.supplierId} ${d.n}]`, rows: [], key: d.key, supplierId: s.id, khe: d.khe });
  }
  return out;
}
// Số khe theo datasheet hãng khi trên máy không có manual (comap-khe-cam C2, Khoa 15/12/2026): InteliNano AMF5 theo tờ [comap 1021], tờ ghi
// bộ có MỘT khe cắm mô-đun và bảng mô-đun cắm kể ba mô-đun dưới. Tờ không nói cặp nào (một khe: hai mô-đun cắm khe không cắm cùng lúc được).
// InteliSys Gas: tờ không ghi số khe → không có mục (Khoa giữ như cũ). Test comap-khe-cam.test.mjs kiểm câu và bảng trong tệp nguồn.
export const SHEET_SLOTS = [
  { model: "InteliNano AMF5", key: "INTELINANOAMF5", supplierId: "comap", n: 1021, sheet: "InteliNano AMF 5", khe: { so: 1, mo_dun: ["CM-RS232-485", "CM2-4G-GPS", "CM3-Ethernet"] } },
];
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
// Quá dòng THEO THỜI GIAN (IDMT, có trễ) là phần hẹp của "quá dòng" (Khoa duyệt 15/12/2026, câu C1 của soat-1695): dòng manual của nó
// mang từ khoá riêng `time_overcurrent`, không `overcurrent` / `prot_overcurrent` (InteliLite NT AMF20 chỉ có phần ngắn mạch: lá "bảo vệ
// quá dòng" chung không bị chấm "không đạt", vẫn chưa rõ → NCC xác nhận). HSMT hỏi đích danh phần này thì chấm theo dòng đó.
const TIME_OC = /quá dòng\s+(?:có\s+|theo\s+)?(?:thời gian|trễ)|\bIDMT\b|inverse definite/i;
export function tokenGroupsOf(name) {
  const t = String(name || "").normalize("NFC");
  if (!t.trim() || isRemoteGeneric(t)) return null;
  if (TIME_OC.test(t)) return [{ any: ["time_overcurrent"] }];
  const subs = subsOf(t);
  if (subs.length) {
    const gs = subs.map((s) => SUB_TOKENS[s.k]);
    if (gs.some((g) => !g)) return null;
    return gs.map((g, i) => ({ ...(Array.isArray(g) ? { any: g } : g), sub: subs[i] }));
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

// ---------- Đạt qua mô-đun theo manual (comap-mo-dun, Khoa duyệt 14/12/2026 câu C1 của comap-pr2) ----------
// Cổng mà luật Q2 (ctl-module.mjs) chỉ tính từ chính bộ điều khiển: khi manual của CHÍNH bộ (đúng đời, khoá MANUAL_KEYS) ghi chức năng có
// nhờ mô-đun cắm cùng hãng và nêu TÊN mô-đun, thì tính đạt qua mô-đun đó, như cổng Ethernet: bộ chọn kèm mô-đun (controller.modules, nhãn
// "Mô-đun chọn theo tài liệu hãng, NCC chưa chào", rfqOf hỏi NCC chào kèm), ghi chú "RS232 nằm trên mô-đun CM-RS232-485, không có sẵn trên
// bộ điều khiển". Giữ nguyên: manual không nêu tên mô-đun / cần dongle / tuỳ cấu hình / "Chưa chắc" → cần xác nhận; mô-đun manual nêu
// mà không có trong COMM_MODULES (IL-NT RS232-485, IL-NT-S-USB, IB-Lite, CM-Ethernet: chưa có tờ, chưa có mã) → cần xác nhận; phần chỉ
// gồm 4G / GSM / Internet / Ethernet → luật mô-đun cũ (commModules, tờ mô-đun). Cấu hình cần ≥ 2 mô-đun: theo khe cắm của manual (slotFit).
export const MODULE_PORTS = new Set(["RS485", "RS232", "USB", "BMS", "Modbus", "SNMP", "CAN"]);
// Mô-đun của một dòng manual (`mo_dun`, "A hoặc B" = một trong hai) có trong COMM_MODULES, đúng tên model.
export const namedModules = (r) => String(r?.mo_dun || "").split(/\s+hoặc\s+|\s*[;,]\s*/).map((x) => x.trim()).flatMap((x) => COMM_MODULES.filter((m) => m.model === x));
export const portNote = (ks, model) => `${ks.join(", ")} nằm trên mô-đun ${model}, không có sẵn trên bộ điều khiển.`;
// Khe cắm mô-đun (comap-khe-cam, Khoa duyệt 15/12/2026; `khe` của manualFindings). Các mô-đun `models` (tên) cắm cùng lúc vào bộ của `doc`:
//  "ok"      một mô-đun, hoặc mọi cặp được manual đánh dấu cắm cùng lúc được và không quá số khe;
//  "no"      quá số khe, hoặc có cặp manual đánh dấu không cắm cùng lúc;
//  "unknown" manual không ghi số khe, hoặc cặp manual không nêu (mô-đun lạ, InternetBridge-NT đặt ngoài) → cần xác nhận.
export function slotFit(doc, models = []) {
  const ms = [...new Set(models)], khe = doc?.khe;
  if (ms.length < 2) return "ok";
  if (!khe) return "unknown";
  const plug = ms.filter((m) => khe.mo_dun.includes(m)), has = (list, a, b) => (list || []).some((p) => p.includes(a) && p.includes(b));
  const pairs = ms.flatMap((a, i) => ms.slice(i + 1).map((b) => [a, b]));
  if (plug.length > khe.so || pairs.some(([a, b]) => has(khe.khong_cung, a, b))) return "no";
  return pairs.every(([a, b]) => has(khe.cung_luc, a, b)) ? "ok" : "unknown";
}
// Tài liệu ghi số khe: manual (kèm trang) hoặc datasheet hãng (SHEET_SLOTS).
const docName = (doc) => (doc.manual ? `Manual ${doc.manual}` : `Theo ${doc.sheet}`);
export const SLOT_NOTE = (doc, mods) => {
  const khe = doc.khe, names = mods.join(" + ");
  if (!khe) return `${docName(doc)} không ghi số khe cắm mô-đun: cần NCC xác nhận ${doc.model} cắm được cùng lúc ${names}.`;
  const has = `${docName(doc)} ghi ${doc.model} có ${khe.so} khe cắm mô-đun${khe.trang ? ` (trang ${khe.trang})` : ""}`;
  // Hết khe / cặp không cắm cùng lúc (C1, Khoa 15/12/2026): không đạt.
  return slotFit(doc, mods) === "no" ? `${has}: không cắm cùng lúc được ${names} nên không đạt với bộ này, cần NCC chọn bộ điều khiển khác hoặc nêu cách đáp ứng khác.`
    : `${has} nhưng không nói ${names} cắm cùng lúc được: cần NCC xác nhận.`;
};
const SLOT_OK = (doc, mods) => `${mods.join(" + ")} cắm cùng lúc được: ${doc.model} có ${doc.khe.so} khe (manual ${doc.manual}, trang ${doc.khe.trang_cung_luc}).`;
// Phần cần một trong các mô-đun `alts` mà mọi mô-đun đó cùng các mô-đun `inCfg` đều quá khe / không cắm cùng lúc (C1: không đạt).
export const noSlotFor = (doc, inCfg = [], alts = []) => inCfg.length > 0 && alts.length > 0 && alts.every((m) => !inCfg.includes(m) && slotFit(doc, [...inCfg, m]) === "no");
const altsOf = (rows) => [...new Set(rows.flatMap((r) => String(r.mo_dun || "").split(/\s+hoặc\s+/)).map((m) => m.trim()).filter(Boolean))];
// Một phần → { groups: [{ sub, v, rows, mods, how }] } khi MỌI chức năng nó nêu có sẵn hoặc có mô-đun nêu tên, và ít nhất một là cổng Q2
// qua mô-đun; null thì phần đi luật cũ. how: "yes" có sẵn; "port" cổng Q2 qua mô-đun manual nêu; "sheet" 4G / Ethernet… qua mô-đun manual
// nêu mà tờ của mô-đun ghi chức năng (modShows, như luật cũ). `modFacts`: key mô-đun → dòng tờ của nó.
export function moduleRoute(doc, name, modFacts = new Map()) {
  const groups = tokenGroupsOf(name);
  if (!doc || !groups || !groups.every((g) => g.sub)) return null;
  const out = [];
  for (const g of groups) {
    const tvs = g.any.map((t) => tokenVerdict(doc, t)), tv = tvs.reduce((a, b) => (RANK[b.v] > RANK[a.v] ? b : a));
    if (tv.v === "yes") { out.push({ sub: g.sub, v: "yes", rows: tv.rows.filter((r) => rowVerdict(r) === "yes"), mods: [], how: "yes" }); continue; }
    if (tv.v !== "module") return null;
    const rows = tvs.flatMap((t) => t.rows).filter((r) => rowVerdict(r) === "module"), how = MODULE_PORTS.has(g.sub.k) ? "port" : "sheet";
    let mods = [...new Map(rows.flatMap(namedModules).map((m) => [m.key, m])).values()];
    if (how === "sheet") mods = mods.filter((m) => (modFacts.get(m.key) || []).some((f) => modShows(f.line, g.sub, m)));
    if (!mods.length) return null;
    out.push({ sub: g.sub, v: "module", rows, mods, how });
  }
  return out.some((g) => g.how === "port") ? { groups: out } : null;
}
// Chọn mô-đun cho các phần (mỗi chức năng cần mô-đun một mô-đun): mô-đun cấu hình đã có trước, rồi mô-đun được nhiều chức năng nêu nhất,
// rồi thứ tự COMM_MODULES. Ghi `use` vào từng nhóm; trả các mô-đun MỚI (chưa có ở `have`).
export function pickModules(routes = [], have = []) {
  const keys = new Set(have.map((m) => m.key)), count = new Map(), chosen = [];
  for (const r of routes) for (const g of r.groups) for (const m of g.mods) count.set(m.key, (count.get(m.key) || 0) + 1);
  for (const r of routes) for (const g of r.groups) {
    if (g.how === "yes") continue;
    let m = g.mods.find((y) => keys.has(y.key));
    if (!m) { m = [...g.mods].sort((a, b) => count.get(b.key) - count.get(a.key) || COMM_MODULES.indexOf(a) - COMM_MODULES.indexOf(b))[0]; keys.add(m.key); chosen.push(m); }
    g.use = m;
  }
  return chosen;
}
const modSrc = (doc, m, rows) => { const r = rows.find((y) => namedModules(y).some((z) => z.key === m.key)) || rows[0]; return { supplierId: doc.supplierId, n: null, line: sentenceOf(doc, r), by: "manual", manual: doc.manual, page: r.trang || null }; };
// Các phần qua mô-đun theo manual (gọi đầu manualChecks). `ctl`: c.controller (modules của commModules đã có).
function moduleChecks(parts, doc, { stash, ctl, modFacts }) {
  const routed = [];
  for (const x of parts) {
    if (x.part !== "controller" || x.ctlManual || !(x.status === "unclear" || (x.status === "met" && !x.viaModule?.length))) continue;
    const r = moduleRoute(doc, x.name || x.item, modFacts);
    if (r) routed.push({ x, r });
  }
  if (!routed.length) return;
  const have = (ctl?.modules || []).flatMap((m) => COMM_MODULES.filter((y) => y.model === m.model));
  const picked = pickModules(routed.map((y) => y.r), have), names = (ms) => [...new Set(ms.map((m) => m.model))];
  // Quá số khe: giữ mô-đun đã có, thêm mô-đun mới theo số phần nó phục vụ tới khi hết khe; phần của mô-đun không còn khe → cần xác nhận.
  const serves = (m) => routed.filter(({ r }) => r.groups.some((g) => g.use === m)).length, chosen = [];
  for (const m of [...picked].sort((a, b) => serves(b) - serves(a))) if (slotFit(doc, names([...have, ...chosen, m])) !== "no") chosen.push(m);
  const inCfg = names([...have, ...chosen]), unknown = chosen.length > 0 && slotFit(doc, inCfg) === "unknown";
  for (const { x, r } of routed) {
    const over = r.groups.filter((g) => g.use && !inCfg.includes(g.use.model)).map((g) => g.use.model);
    // Hết khe (over: mô-đun của phần không còn khe) → không đạt (C1, Khoa 15/12/2026); chỉ chưa rõ cặp → cần xác nhận.
    const full = over.length > 0, slot = unknown || full, all = [...new Set([...inCfg, ...over])];
    const mg = r.groups.filter((g) => g.use), used = [...new Map(mg.map((g) => [g.use.key, g.use])).values()];
    const first = mg.find((g) => g.how === "port").rows[0], quote = sentenceOf(doc, first);
    const also = r.groups.flatMap((g) => g.rows).filter((y) => y !== first).map((y) => ({ sub: y.chuc_nang, supplierId: doc.supplierId, n: null, line: sentenceOf(doc, y) }));
    const was = x.status;
    stash(x);
    if (x.unverified) { x.codeWas.unverifiedWas = true; delete x.unverified; }
    const notes = used.map((m) => { const ks = mg.filter((g) => g.use === m).map((g) => g.sub.k); return ks.every((k) => k === "Ethernet") ? `Ethernet nằm trên mô-đun ${m.model}, không phải trên bộ điều khiển.` : portNote(ks, m.model); });
    Object.assign(x, { sourceQuote: quote, factSrc: { supplierId: doc.supplierId, n: null, line: quote, manual: doc.manual, page: first.trang || null },
      ctlManual: { key: doc.key, v: "module", rows: r.groups.flatMap((g) => g.rows.map((y) => y.id)), modules: used.map((m) => m.model), ...(full ? { slot: all, full: true } : slot ? { open: true, slot: all } : {}) } });
    if (also.length) x.alsoQuotes = also; else delete x.alsoQuotes;
    delete x.hint; delete x.wordsMissing;
    if (full) {
      delete x.confirm;
      Object.assign(x, { status: "not_met", offered: `Theo manual ${doc.model}: cần mô-đun ${used.map((m) => m.model).join(" + ")}`,
        note: `${was === "met" ? "Datasheet / câu trả lời ghi có, nhưng manual ghi cần mô-đun. " : ""}${notes.join(" ")} ${SLOT_NOTE(doc, all)}` });
      continue;
    }
    if (slot) {
      Object.assign(x, { status: "confirm", confirm: "order", offered: `Theo manual ${doc.model}: cần mô-đun ${used.map((m) => m.model).join(" + ")}`,
        note: `${was === "met" ? "Datasheet / câu trả lời ghi có, nhưng manual ghi cần mô-đun. " : ""}${notes.join(" ")} ${SLOT_NOTE(doc, all)}` });
      continue;
    }
    delete x.confirm;
    Object.assign(x, { status: "met", viaModule: used.map((m) => m.model), moduleNote: MODULE_LABEL,
      offered: `Qua mô-đun ${used.map((m) => `${m.model}${m.order ? ` (mã ${m.order})` : ""}`).join(" + ")}: ${r.groups.map((g) => `${g.sub.k} (${g.use ? g.use.model : "bộ điều khiển"})`).join(", ")}`,
      note: `${MODULE_LABEL}. ${notes.join(" ")} Theo manual ${doc.manual}.${inCfg.length >= 2 && slotFit(doc, inCfg) === "ok" ? ` ${SLOT_OK(doc, inCfg)}` : ""}` });
  }
  if (unknown || !ctl) return;
  // Mô-đun vào cấu hình (thẻ web, rfqOf hỏi NCC); mô-đun commModules đã chọn thì chỉ thêm chức năng vào `why`.
  for (const m of [...have, ...chosen]) {
    const ks = [...new Set(routed.filter(({ x }) => x.status === "met").flatMap(({ r }) => r.groups.filter((g) => g.use?.key === m.key).map((g) => g.sub.k)))];
    if (!ks.length) continue;
    const cur = (ctl.modules || []).find((y) => y.model === m.model);
    if (cur) { cur.why = [...new Set([...(cur.why || []), ...ks])]; continue; }
    const rows = routed.flatMap(({ r }) => r.groups.filter((g) => g.use?.key === m.key).flatMap((g) => g.rows));
    (ctl.modules ||= []).push({ model: m.model, make: m.make, ...(m.order ? { order: m.order } : {}), compat: modSrc(doc, m, rows), offeredBy: null, label: MODULE_LABEL, why: ks, manual: true });
  }
}
// Các lá BĐK của một cấu hình (đã qua commWords / ctlStd / commModules / ctlOptions) + doc manual của BĐK cấu hình (khoá đúng model).
// `ctl` (c.controller) + `modFacts` (CM.moduleFacts): cho phần đạt qua mô-đun theo manual (moduleChecks); không truyền thì như cũ trừ việc
// phần cổng Q2 manual ghi cần mô-đun nêu tên vẫn được tính đạt (không ghi mô-đun vào cấu hình).
export function manualChecks(parts = [], doc, { stash, ctl = null, modFacts = new Map() }) {
  if (!doc) return;
  moduleChecks(parts, doc, { stash, ctl, modFacts });
  // Phần còn cần mô-đun (kể cả mô-đun chưa có tờ như EM-BIO8-EFCP) mà khe đã dùng hết cho mô-đun của cấu hình: nói rõ trong ghi chú.
  const inCfg = (ctl?.modules || []).map((m) => m.model);
  // Hết khe → không đạt (C1, Khoa 15/12/2026), ghi chú số khe + trang.
  const isFull = (rows) => noSlotFor(doc, inCfg, altsOf(rows)), fullNote = (rows) => ` ${SLOT_NOTE(doc, [...inCfg, altsOf(rows)[0]])}`;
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
      else if (pv.v === "module" && isFull(pv.rows)) set("not_met", `Manual ${doc.manual} ghi cần mô-đun (${[...new Set(pv.rows.map((r) => r.mo_dun).filter(Boolean))].join("; ")}).${fullNote(pv.rows)}`);
      else set("confirm", `Manual ${doc.manual} ghi ${VI[pv.v]}${pv.v === "module" ? ` (${[...new Set(pv.rows.map((r) => r.mo_dun).filter(Boolean))].join("; ")})` : ""}: cần NCC xác nhận cấu hình có chức năng này.`, true);
    } else if (x.status === "met" && pv.v !== "yes" && !(pv.v === "module" && x.viaModule?.length)) {
      if (pv.v === "module" && isFull(pv.rows)) set("not_met", `Datasheet / câu trả lời ghi có, nhưng manual ${doc.manual} ghi cần mô-đun (${[...new Set(pv.rows.map((r) => r.mo_dun).filter(Boolean))].join("; ")}).${fullNote(pv.rows)}`);
      else set("confirm", `Datasheet / câu trả lời ghi có, nhưng manual ${doc.manual} ghi ${VI[pv.v]}: hai tài liệu hãng trái nhau, cần NCC xác nhận.`, true);
    }
  }
}
// Cổng của pairScore (bộ thấp nhất đủ): tên phần → v của manual (null = không có kết luận).
// `route(name, modFacts)` / `mods(names)`: đạt qua mô-đun theo manual (moduleRoute) cho pairScore / bestPair.
export function manualPairOf(doc) {
  if (!doc) return null;
  const fn = (name) => partVerdict(doc, name)?.v ?? null;
  fn.route = (name, modFacts) => moduleRoute(doc, name, modFacts);
  fn.fits = (models) => slotFit(doc, models);
  // Phần manual ghi cần mô-đun mà mô-đun nào cũng hết khe bên cạnh mô-đun của cặp (C1: không đạt).
  fn.noSlot = (name, models = []) => { const pv = partVerdict(doc, name); return pv?.v === "module" && noSlotFor(doc, models, altsOf(pv.rows)); };
  // Mô-đun manual nêu cho các phần: ứng viên của bestPair (manual nêu tên = ghép được), kể cả khi datasheet không nêu.
  fn.mods = (names = [], modFacts = new Map()) => [...new Map(names.flatMap((n) => (fn(n) === "module" ? moduleRoute(doc, n, modFacts)?.groups || [] : []).filter((g) => g.how === "port").flatMap((g) => g.mods)).map((m) => [m.key, m])).values()];
  return fn;
}
