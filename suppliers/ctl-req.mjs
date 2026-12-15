// Yêu cầu đặc biệt về BỘ ĐIỀU KHIỂN trong HSMT, chấm theo BẢN CHUẨN BĐK (việc C, đặc tả nghiem-thu/ctl-hsmt-de-xuat.md nhánh
// dieu-phoi; Khoa duyệt 03/12/2026 "10 câu như đề xuất"). Bước 1: từ điển + đọc ngưỡng số + nhãn (P1 + phần chấm của P2). Nguồn bản
// chuẩn cho lượt bot (remote / cổng dấu / tệp cho lệnh check của agent) là bước sau: ở đây `check` chỉ chấm khi được truyền `ctlStd`.
//  - Q1 phạm vi: mã ctl_protection / ctl_alarm_log / ctl_display_lang / other (part controller); bảo vệ + cảnh báo + mục có SỐ (nhật
//    ký ≥ N, hoà ≤ N tổ, số ngõ vào / ra, nhiệt độ làm việc, dải nguồn DC, IP, màn hình inch / px, ngôn ngữ) + UL. Đo lường để agent.
//  - Q2 chỉ GIÁ TRỊ bản chuẩn được chấm; dòng datasheet thô không bao giờ làm "đạt" (chỉ dùng ở Q7 để hạ "không đạt" → "cần xác nhận").
//  - Q3 code nâng "chưa rõ" → đạt / không đạt / cần xác nhận; hạ "đạt" của agent CHỈ khi bản chuẩn ghi SỐ trái HSMT; không có dữ liệu
//    → giữ check agent (bản agent giữ ở `codeWas`, gỡ lại mỗi lần check: lũy đẳng như commWords).
//  - Q4 HSMT ghi tắt / dừng máy / bảo vệ → ý đó phải ở `protections` (hoặc bool); chỉ "cảnh báo" → `protections` hoặc `alarms`.
//  - Q5 "đầy đủ chức năng bảo vệ / cảnh báo", "các bảo vệ cần thiết / cơ bản": đạt "(yêu cầu chung)" khi có đủ bộ cơ bản (áp dầu thấp,
//    nhiệt nước cao, quá tốc, quá + thấp áp, quá + thấp tần); danh sách kết thúc "…" / "v.v." chấm phần liệt kê, ghi chú phần không chấm.
//  - Q6 ngôn ngữ: danh sách hãng ghi ĐÓNG thiếu tiếng Việt → cần xác nhận; "Multiple language support" → chưa rõ; "Việt hoặc Anh" + có
//    English → đạt.
//  - Q7 số kém HSMT: datasheet có dòng khác (biến thể) đủ → cần xác nhận (dòng + tên biến thể); không có → không đạt kèm hai số.
//  - Q8 tên chuẩn ý ĐỘNG CƠ: thêm ở đây (ENGINE_SRC) cho tên nguồn mà bảng PROT_CANON của web/spec-std.js chưa gom (không trường mới,
//    không đổi màn Thông số).
//  - Q9 bản sao BĐK NCC chào (`ctlTwin`): chấm như mọi cấu hình. Q10: chỉ chấm lại khi check chạy lại (Gợi ý lại / keepFound).
// Hàm thuần: không import config-bot.mjs (config-bot import tệp này). Tên chuẩn bảo vệ của web/spec-std.js (protCanonAll) dùng lại.
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
await import(pathToFileURL(path.join(REPO, "web", "spec-std.js")).href);
const S = globalThis.GenbidSpecStd;

export const STATUS_VI = { met: "đạt", not_met: "không đạt", confirm: "cần xác nhận", unclear: "chưa rõ" };
// Trường bản chuẩn BĐK mà luật này đọc; doc không có trường nào trong số này = không có dữ liệu để chấm.
export const STD_FIELDS = ["protections", "alarms", "prot_overcurrent", "prot_reverse_power", "prot_earth_fault", "emergency_stop", "operating_temp", "dc_supply", "front_ip", "display", "languages", "event_log", "max_sets", "io", "ul"];
export const hasStdData = (fields) => !!fields && STD_FIELDS.some((k) => Array.isArray(fields[k]) && fields[k].length);
export const CTL_STD_CODES = new Set(["ctl_protection", "ctl_alarm_log", "ctl_display_lang", "other"]);
const low = (s) => String(s ?? "").normalize("NFC").toLowerCase().replace(/\s+/g, " ").trim();

// ---------- Tên nguồn (bản chuẩn) → id ----------
// Ý động cơ (Q8) + vài ý điện chưa có trong PROT_CANON. Chữ so trên tên đã chuẩn hoá như protCore của web/spec-std.js (chữ thường,
// "." "-" ":" "/" thành cách, bỏ hậu tố mức Shutdown / Warn / Warning / Alarm, bỏ tiền tố Gen / Genset / Generator / AC). Tên có tiền tố Aux / Mains / Bus / DC / mô-đun (AIN…) không vào đây.
// "Low Level", "Low Pressure" (không nói chất gì), "Temp. Sensor Open" (hở mạch cảm biến ≠ "sự cố cảm biến" của HSMT) không nhận vào ENGINE_SRC; từ 08/12/2026 web có id sensor_open (chỉ màn Thông số), vế HSMT không đòi id đó nên lá chấm không đổi.
// Từ 08/12/2026 (B4 câu 1) sáu ý Q8 nằm ở PROT_CANON của web/spec-std.js (MỘT bảng, id + regex y như bảng cũ): ENGINE_SRC chỉ đọc lại từ đó, thêm high_oil_temp
// (chưa được duyệt cho màn Thông số). Lá chấm HSMT không đổi.
const Q8_IDS = ["low_oil_pressure", "high_coolant_temp", "low_fuel_level", "low_coolant_level", "charge_fail", "loss_of_phase"];
export const ENGINE_SRC = [
  ...Q8_IDS.map((id) => { const c = S.PROT_CANON.find((x) => x[0] === id); return [id, c[1], c[4]]; }),
  ["high_oil_temp", "Nhiệt độ dầu cao", /^(high oil temp(erature)?|oil temp(erature)? high)$/],
];
// Tên tiếng Việt của id (PROT_CANON + ENGINE_SRC + ngắn mạch).
export const ID_VI = new Map([...S.PROT_CANON.map(([id, vi]) => [id, vi]), ...ENGINE_SRC.map(([id, vi]) => [id, vi]), ["short_circuit", "Ngắn mạch (quá dòng tức thời, ANSI 50)"]]);
function srcCore(text) {
  let t = low(text).replace(/\s\((?:ansi|ieee c?37\.2) [^)]*\)$/, "").replace(/[.\-:/]/g, " ").replace(/\s+/g, " ").trim();
  // Tên có số thứ tự ("High Temp. 1", "Low Fuel Level 2") của SmartGen là CẢM BIẾN LẬP TRÌNH ĐƯỢC ("programmable sensor 1 (sensor type
  // is temp. sensor)", HGM4020T): không gom.
  t = t.replace(/ (shutdown|warn|warning|wan|alarm)$/, "");
  const p = t.match(/^(genset|generator|gen|ac) (.+)$/);
  return p ? p[2] : t;
}
// Một giá trị protections / alarms → các id (bảng web trước; không khớp thì ENGINE_SRC). "short circuit" / mã 50, 50P → thêm short_circuit.
export function srcIds(value) {
  const v = String(value ?? ""), all = S.protCanonAll(v), ids = all.map((e) => e.id);
  if (!ids.length) { const t = srcCore(v); for (const [id, , re] of ENGINE_SRC) if (re.test(t)) { ids.push(id); break; } }
  if (/short[\s-]?circuit/i.test(v) || all.some((e) => e.id === "overcurrent" && e.codes.some((c) => /^50P?$/.test(c)))) ids.push("short_circuit");
  return [...new Set(ids)];
}
const BOOLS = [["prot_overcurrent", "overcurrent"], ["prot_reverse_power", "reverse_power"], ["prot_earth_fault", "earth_fault"], ["emergency_stop", "emergency_stop"]];
// Doc BĐK (fields của bản chuẩn) → Map id → [{ level: "prot" | "alarm", value, raw, src }] (giá trị một nguồn internet không dùng).
export function stdIds(fields = {}) {
  const out = new Map(), put = (id, e) => { if (!out.has(id)) out.set(id, []); out.get(id).push(e); };
  const ok = (it) => it && typeof it === "object" && it.origin !== "one-source";
  for (const [k, level] of [["protections", "prot"], ["alarms", "alarm"]]) for (const it of fields[k] || []) {
    if (!ok(it) || typeof it.value !== "string") continue;
    // Kết luận đọc manual (ctl-manual.mjs, origin "ctl-manual"): giá trị là lời tiếng Việt của mình, id ghi sẵn ở `canon`.
    for (const id of it.origin === "ctl-manual" ? it.canon || [] : srcIds(it.value)) put(id, { level, value: it.value, raw: it.raw, src: it.src });
  }
  for (const [k, id] of BOOLS) for (const it of fields[k] || []) if (ok(it) && it.value === true) put(id, { level: "prot", value: k, raw: it.raw, src: it.src });
  return out;
}

// ---------- Yêu cầu HSMT (tiếng Việt) → id ----------
// Một vế phải đọc TRỌN (neo đầu / cuối): còn chữ lạ thì không đọc (giữ check agent). Chủ đề có hướng: [mẫu chủ đề, id cao, id thấp].
const HI = "(?:quá cao|cao)", LO = "(?:quá thấp|thấp|yếu)";
const PAIR = `${HI}\\s*(?:\\/|và|hoặc|,)\\s*${LO}|${LO}\\s*(?:\\/|và|hoặc|,)\\s*${HI}`, DIRS = `${PAIR}|${HI}|${LO}`;
const BOTH = new RegExp(`^(?:${PAIR})$`), HI_RE = new RegExp(`^${HI}$`);
const TOPICS = [
  ["điện áp ắc quy(?: khởi động)?|ắc quy|điện áp dc|điện áp một chiều", "aux_overvoltage", "aux_undervoltage"],
  ["điện áp(?: (?:máy phát|đầu ra|ra|ac|xoay chiều|đầu phát))?", "overvoltage", "undervoltage"],
  ["tần số(?: (?:máy phát|đầu ra|ra|đầu phát))?", "overfrequency", "underfrequency"],
  ["tốc độ(?: (?:động cơ|vòng quay))?|vòng quay", "overspeed", "underspeed"],
  ["nhiệt độ (?:dầu|nhớt)(?: (?:động cơ|bôi trơn))?", "high_oil_temp", null],
  ["nhiệt độ(?: (?:nước làm mát ?\\/ ?động cơ|nước làm mát hoặc động cơ|nước(?: làm mát)?|làm mát|động cơ))?", "high_coolant_temp", "low_temperature"],
  ["(?:áp suất|áp lực|áp) (?:dầu|nhớt|dầu nhớt|dầu bôi trơn|nhớt bôi trơn)", null, "low_oil_pressure"],
  ["mức nhiên liệu|nhiên liệu", null, "low_fuel_level"],
  ["mức nước(?: làm mát)?|nước làm mát", null, "low_coolant_level"],
];
// Ý không hướng (đọc trọn vế).
const FIXED = [
  [/^(?:quá|cao) áp$/, ["overvoltage"]], [/^(?:thấp|sụt) áp$/, ["undervoltage"]], [/^quá tần(?: số)?$/, ["overfrequency"]], [/^thấp tần(?: số)?$/, ["underfrequency"]],
  [/^(?:quá|vượt) tốc(?: độ)?$/, ["overspeed"]], [/^(?:thấp|dưới) tốc(?: độ)?$/, ["underspeed"]],
  [/^(?:máy phát )?(?:quá tải|vượt công suất)$/, ["overload"]], [/^quá dòng(?: điện)?$/, ["overcurrent"]], [/^ngắn mạch$/, ["short_circuit"]],
  [/^(?:công suất ngược|phát ngược công suất|ngược công suất)$/, ["reverse_power"]],
  [/^(?:nút )?dừng (?:máy )?khẩn(?: cấp)?$/, ["emergency_stop"]],
  [/^khởi động (?:không (?:được|thành(?: công)?)|thất bại)$|^lỗi khởi động$/, ["fail_to_start"]], [/^dừng (?:máy )?không (?:được|thành(?: công)?)$/, ["fail_to_stop"]],
  [/^mất pha$/, ["loss_of_phase"]], [/^(?:sai )?lệch (?:điện )?áp(?: (?:ac|xoay chiều))?(?: giữa các pha)?(?: quá lớn)?$|^sai lệch điện áp(?: (?:ac|xoay chiều))? giữa các pha(?: quá lớn)?$/, ["voltage_unbalance"]],
  [/^sai thứ tự pha$|^ngược thứ tự pha$/, ["phase_sequence"]], [/^chạm đất$/, ["earth_fault"]],
  [/^(?:lỗi|hỏng|mất) sạc(?: ắc quy)?$|^sạc ắc quy (?:lỗi|hỏng)$|^lỗi máy sạc$/, ["charge_fail"]],
];
// Chữ mức / tác động đầu vế ("Cảnh báo", "Dừng khi", "Tác động nút…") và đuôi sau ":" chỉ toàn chữ mức ("Cảnh báo & tắt máy").
const LEAD = /^(?:(?:cảnh báo|báo động|báo|bảo vệ|tác động|(?:dừng|ngừng|tắt) máy khi|(?:dừng|ngừng|ngắt|tắt) khi|dừng máy|ngừng máy|tắt máy)(?:\s*(?:,|&|và|\/)\s*)?)+\s*/;
const LEVEL_ONLY = /^(?:(?:cảnh báo|báo động|tắt máy|dừng máy|ngừng máy|ngắt|bảo vệ|dừng|ngừng)(?:\s*(?:,|&|và|\/)\s*)?)+$/;
// Chữ mức "tắt / dừng / ngừng / ngắt máy, bảo vệ" (Q4: ý phải ở protections hoặc bool).
export const STOP_WORDS = /tắt|dừng|ngừng|ngắt|bảo vệ/;
const TAIL = /(?: (?:dưới|trên) mức cho phép| cho phép| vượt ngưỡng(?: cho phép)?)$/;
// Ngoặc chỉ là đơn vị / tiếng Anh của chính ý: bỏ. Ngoặc khác (thêm điều kiện "ngưỡng cài đặt được") → vế không đọc được.
const PAREN_OK = /^\((?:kw|kva|kvar|emergency|e-?stop|emergency stop|ansi \d+[a-z]*)\)$/;

// Một vế → { ids, level: "prot" | "any" | null } hoặc null (không đọc được).
export function protClause(text) {
  let t = low(text).replace(/[“”"]/g, "");
  let level = null;
  const colon = t.indexOf(":");
  if (colon >= 0) {
    const right = t.slice(colon + 1).trim();
    if (right && !LEVEL_ONLY.test(right)) return null;
    if (STOP_WORDS.test(right)) level = "prot"; else if (/cảnh báo|báo động/.test(right)) level = "any";
    t = t.slice(0, colon).trim();
  }
  const lead = t.match(LEAD);
  if (lead && lead[0].trim()) {
    const w = lead[0];
    if (STOP_WORDS.test(w)) level = "prot"; else if (!level && /cảnh báo|báo/.test(w)) level = "any";
    t = t.slice(w.length).trim();
  }
  t = t.replace(/\s*\(([^)]*)\)\s*$/, (m, inner) => (PAREN_OK.test(`(${inner.trim()})`) ? "" : m)).trim();
  if (!t || /[()]/.test(t)) return null;
  t = t.replace(TAIL, "").trim();
  const one = (u) => {
    for (const [re, ids] of FIXED) if (re.test(u)) return ids;
    for (const [topic, hi, lo] of TOPICS) {
      const m = u.match(new RegExp(`^(?:(?:${topic}) (${DIRS})|(quá|thấp) (?:${topic}))$`));
      if (!m) continue;
      const dir = (m[1] || m[2]).trim();
      const ids = BOTH.test(dir) ? [hi, lo] : HI_RE.test(dir) || dir === "quá" ? [hi] : [lo];
      return ids.every(Boolean) ? ids : null;
    }
    return null;
  };
  let ids = one(t);
  // Hai ý nối bằng "/" ("Quá tải/quá dòng"): cả hai phải có (đặc tả 3.1).
  if (!ids && /\//.test(t)) {
    const sides = t.split(/\s*\/\s*/).map(one);
    if (sides.every(Boolean)) ids = sides.flat();
  }
  return ids ? { ids: [...new Set(ids)], level } : null;
}
// Yêu cầu chung (Q5): "Đầy đủ chức năng bảo vệ / cảnh báo", "Các bảo vệ cần thiết / cơ bản", "… theo tiêu chuẩn nhà sản xuất".
const GENERIC = /^(?:có )?(?:đầy đủ (?:các )?(?:chức năng )?(bảo vệ|cảnh báo)(?: (?:cần thiết|cơ bản))?|(?:các |mọi )?(?:chức năng )?(bảo vệ|cảnh báo) (?:cần thiết|cơ bản|theo tiêu chuẩn (?:của )?nhà sản xuất))$/;
export const BASIC_IDS = ["low_oil_pressure", "high_coolant_temp", "overspeed", "overvoltage", "undervoltage", "overfrequency", "underfrequency"];
export function genericClause(text) {
  const m = low(text).replace(/[.;]$/, "").match(GENERIC);
  return m ? { level: (m[1] || m[2]) === "bảo vệ" ? "prot" : "any" } : null;
}
// Danh sách kết thúc "…" / "v.v." / "và các bảo vệ khác": bỏ phần đó, `more` = true (ghi chú, không chấm).
export function splitClauses(text) {
  let t = String(text ?? "").normalize("NFC").trim(), more = false;
  const tail = /[,;]?\s*(?:…|\.\.\.|v\.?\s?v\.?|và (?:các )?(?:bảo vệ|cảnh báo|chức năng) khác)\s*\.?$/i;
  if (tail.test(t)) { more = true; t = t.replace(tail, "").trim(); }
  // Dấu phẩy thập phân ("3,1 inch") không tách vế.
  const parts = t.split(/\s*;\s*/).flatMap((p) => p.split(/(?<!\d)\s*,\s*|\s*,\s*(?!\d)/).filter((x) => x != null)).map((p) => p.trim()).filter(Boolean);
  return { parts, more };
}

// ---------- Số ----------
const num = (s) => Number(String(s).replace(/[−–]/g, "-").replace(",", "."));
const N = "[+\\-−–]?\\d+(?:[.,]\\d+)?";
// "a … b" (dấu nối, "to", "đến", "~") + đơn vị ngay sau b (đơn vị ở a được phép lặp). → [min, max] hoặc null.
function rangeIn(text, unit) {
  const t = String(text ?? "").normalize("NFC").replace(/(\d)\.\s(\d)/g, "$1.$2").replace(/\([^)]*°?\s*F\)/gi, "").replace(/\bDC\s*(?=\d)/g, "");
  const re = new RegExp(`(${N})\\s*(?:${unit})?\\s*(?:-|–|—|~|…|\\.\\.\\.|to|đến|tới)\\s*(${N})\\s*(?:${unit})`, "i");
  const m = t.match(re);
  if (!m) return null;
  const a = num(m[1]), b = num(m[2]);
  return a <= b ? [a, b] : null;
}
const TEMP_U = "°\\s*C|º\\s*C|˚\\s*C|độ\\s*C|C\\b";
const VDC_U = "V\\s*-?\\s*DC|VDC|Vdc|V\\b";
export const tempRange = (t) => rangeIn(t, TEMP_U);
// Dải nguồn DC: "Operating range: a to b V DC" của dòng có danh định (AGC 150, SGC 420) lấy phần sau "Operating range".
export const dcRange = (t) => { const s = String(t ?? ""); const i = s.search(/operating range\s*:/i); return rangeIn(i >= 0 ? s.slice(i) : s, VDC_U); };
export const ipOf = (t) => { const m = String(t ?? "").match(/\bIP\s?(\d)(\d)\b/i); return m ? [Number(m[1]), Number(m[2])] : null; };
export const inchOf = (t) => { const m = String(t ?? "").normalize("NFC").match(/(\d+(?:[.,]\d+)?)\s*(?:inch|in\b|"|”|″|'')/i); return m ? num(m[1]) : null; };
export const pxOf = (t) => { const m = String(t ?? "").match(/(\d{2,4})\s*[x×*]\s*(\d{2,4})/i); return m ? [Number(m[1]), Number(m[2])] : null; };

// Một vế số / chữ ngắn của HSMT → { kind, need } hoặc null.
export function specClause(text) {
  const t = low(text);
  if (!t) return null;
  // Nhiệt độ làm việc / dải nguồn DC: vế phải là TRỌN [nhãn của danh sách] + một dải (+ "hoặc rộng hơn"); vế có câu khác (hai giá trị),
  // ngõ vào analog "0-10 V DC", ắc quy BTS, chế độ chờ / bảo quản, bộ điều nhiệt… → không đọc (giữ agent).
  const RNG = "[+\\-−–]?\\d+(?:[.,]\\d+)?\\s*(?:°\\s*c|º\\s*c|˚\\s*c|độ\\s*c|c)?\\s*(?:-|–|—|~|…|\\.\\.\\.|đến|tới)\\s*\\+?\\d+(?:[.,]\\d+)?\\s*(?:°\\s*c|º\\s*c|˚\\s*c|độ\\s*c)";
  if (new RegExp(`^(?:(?:nhiệt độ(?: (?:hoạt động|làm việc|vận hành|môi trường(?: hoạt động| làm việc)?))?|môi trường (?:hoạt động|làm việc))\\s*:?\\s*)?(?:từ\\s*)?${RNG}(?: hoặc rộng hơn)?$`).test(t)) {
    const r = tempRange(t); return r ? { kind: "temp", need: r } : null;
  }
  const DCR = "(?:dc\\s*)?\\d+(?:[.,]\\d+)?\\s*(?:v\\s*-?\\s*dc|vdc|v)?\\s*(?:-|–|—|~|…|đến|tới|to)\\s*(?:dc\\s*)?\\d+(?:[.,]\\d+)?\\s*(?:v\\s*-?\\s*dc|vdc)";
  if (new RegExp(`^(?:(?:nguồn(?: cấp| dc| nuôi)?(?: liên tục)?|điện áp (?:cấp nguồn|nguồn|đầu vào|làm việc|nuôi)(?: liên tục)?|dải (?:làm việc|điện áp)(?: tối thiểu)?)\\s*:?\\s*)?(?:từ\\s*)?${DCR}(?: (?:hoặc rộng hơn|liên tục))?$`).test(t)) {
    const r = dcRange(t); return r ? { kind: "dc", need: r } : null;
  }
  if (/^(?:(?:cấp bảo vệ|cấp bảo vệ mặt trước)\s*:?\s*)?(?:≥|>=|tối thiểu|từ)?\s*ip\s?\d\d(?: trở lên)?$/.test(t)) return { kind: "ip", need: ipOf(t) };
  if (/^(?:(?:màn hình(?: hiển thị)?|lcd)\s*:?\s*)*(?:lcd )?(?:rộng |kích thước )?\d+(?:[.,]\d+)?\s*(?:inch|in|"|”)$/.test(t)) return { kind: "inch", need: inchOf(t) };
  if (/^(?:(?:màn hình(?: hiển thị)?|lcd)\s*:?\s*)*(?:lcd )?\d{2,4}\s*[x×*]\s*\d{2,4}(?: (?:pixel|px|điểm ảnh))?$/.test(t)) return { kind: "px", need: pxOf(t) };
  if (/^(?:có )?(?:màn hình )?lcd$|^màn hình lcd$/.test(t)) return { kind: "lcd" };
  const lang = t.match(/^(?:ngôn ngữ(?: hiển thị)?\s*:?\s*)?(?:có |hỗ trợ )?(tiếng việt|tiếng anh)(?: (?:hoặc|\/) (tiếng việt|tiếng anh))?(?: thân thiện người dùng việt nam)?$/);
  if (lang) return { kind: "lang", need: [lang[1], lang[2]].filter(Boolean).map((x) => (x === "tiếng việt" ? "vietnamese" : "english")), any: !!lang[2] };
  // "tối đa N bản ghi" (trần, không phải ngưỡng tối thiểu) không đọc.
  const ev = !/tối đa/.test(t) && t.match(/^(?:nhật ký|lưu|ghi|lịch sử)[^0-9]{0,40}?(?:≥|>=|>|tối thiểu|ít nhất|lên tới|đến)?\s*(\d+)\s*(?:sự kiện|lỗi|bản ghi|events?)(?: trở lên)?$/);
  if (ev) return { kind: "event_log", need: Number(ev[1]) };
  const ms = t.match(/^(?:hoà|hòa)(?: đồng bộ| song song)?[^0-9]{0,30}?(?:tối thiểu|tối đa|đến|lên tới|ít nhất|từ)?\s*(\d+)\s*(?:tổ(?: máy)?|máy)(?: trở lên)?$/);
  if (ms) return { kind: "max_sets", need: Number(ms[1]) };
  const io = t.match(/^(?:tối thiểu |ít nhất )?0?(\d+)\s*(?:ngõ|đầu|cổng)\s*(vào|ra)\s*(số|tương tự|analog)(?: lập trình được)?$/);
  if (io) return { kind: "io", io: io[2] === "vào" ? (io[3] === "số" ? "digital_in" : "analogue_in") : io[3] === "số" ? "digital_out" : "analogue_out", need: Number(io[1]) };
  if (/^(?:chứng nhận |đạt )?ul$/.test(t)) return { kind: "ul" };
  return null;
}

// ---------- Chấm ----------
const LANG = { english: /\benglish\b/i, vietnamese: /\bvietnam(?:ese)?\b/i };
// Danh sách ngôn ngữ ĐÓNG: liệt kê tên ngôn ngữ, không "other / multiple / including / up to / e.g. / languages available".
const OPEN_LANG = /other|multi|several|including|e\.g\.|for example|up to|available|configurable|customi[sz]able|support/i;
const quoteOf = (e) => ({ sourceQuote: e.raw, factSrc: e.src ? { supplierId: e.src.supplierId, n: e.src.n ?? null, line: e.raw, ...(e.src.manual ? { manual: e.src.manual, page: e.src.page } : {}) } : null });
const fieldVals = (fields, k) => (fields[k] || []).filter((it) => it && typeof it === "object" && it.origin !== "one-source");

// Dòng datasheet khác của CHÍNH bộ điều khiển đạt ngưỡng (Q7 biến thể / tuỳ chọn): chỉ để hạ "không đạt" → "cần xác nhận".
// facts: [{ line, supplierId, n, version? }]; rowsOf(supplierId, n) → các dòng bảng (tên biến thể ở dòng ngay sau: "for Low Temp. version").
const VARIANT_LABEL = {
  temp: [/(operating|working|ambient) temp/i, /storage/i],
  dc: [/continuous voltage|operating range|power supply|supply voltage|dc supply|supply range/i, /output|input|contact|sensing|measure|cranking|relay|charge/i],
  ip: [/\bIP\s?\d\d/i, /rear|back|terminal/i],
};
function variantLine(kind, meets, facts = [], rowsOf = null, skip = null) {
  const [want, not] = VARIANT_LABEL[kind] || [];
  if (!want) return null;
  for (const f of facts) {
    if (f.version || !want.test(f.line) || not.test(f.line) || (skip && f.line === skip)) continue;
    const v = kind === "temp" ? tempRange(f.line) : kind === "dc" ? dcRange(f.line) : ipOf(f.line);
    if (!v || !meets(v)) continue;
    let name = null;
    const rows = rowsOf ? rowsOf(f.supplierId, f.n) : null, i = rows ? rows.indexOf(f.line) : -1;
    if (i >= 0 && /^(?:for|only|with)\b/i.test(String(rows[i + 1] || "").trim())) name = String(rows[i + 1]).trim();
    if (!name && /\b(optional|option|variant|version)\b/i.test(f.line)) name = f.line;
    return { line: f.line, supplierId: f.supplierId, n: f.n, name };
  }
  return null;
}
const fmtR = (r, u) => `${r[0]}…${r[1]} ${u}`;

// Một vế số → { st: "met" | "not_met" | "confirm" | null, offered, quote, note, numeric }.
function evalSpec(sc, fields, ctx) {
  if (sc.kind === "temp" || sc.kind === "dc") {
    const k = sc.kind === "temp" ? "operating_temp" : "dc_supply", u = sc.kind === "temp" ? "°C" : "V DC", rd = sc.kind === "temp" ? tempRange : dcRange;
    const vals = fieldVals(fields, k).map((it) => ({ it, r: rd(it.value) })).filter((x) => x.r);
    if (!vals.length) return null;
    const meets = (r) => r[0] <= sc.need[0] && r[1] >= sc.need[1];
    const ok = vals.find((x) => meets(x.r));
    if (ok) return { st: "met", offered: `${ok.it.value} (bao ${fmtR(sc.need, u)})`, quote: quoteOf(ok.it) };
    const v = variantLine(sc.kind, meets, ctx.facts, ctx.rowsOf, vals[0].it.raw);
    const two = `${vals.map((x) => x.it.value).join(" / ")} không bao ${fmtR(sc.need, u)}`;
    if (v) return { st: "confirm", numeric: true, offered: two, quote: quoteOf(vals[0].it), variant: v, note: `Datasheet có dòng khác đạt: "${v.line}"${v.name ? ` (${v.name})` : ""}; cần NCC xác nhận đúng biến thể.` };
    return { st: "not_met", numeric: true, offered: two, quote: quoteOf(vals[0].it) };
  }
  if (sc.kind === "ip") {
    const vals = fieldVals(fields, "front_ip").map((it) => ({ it, r: ipOf(it.value) })).filter((x) => x.r);
    if (!vals.length || !sc.need) return null;
    const meets = (r) => r[0] >= sc.need[0] && r[1] >= sc.need[1];
    const ok = vals.find((x) => meets(x.r));
    if (ok) return { st: "met", offered: `${ok.it.value} (≥ IP${sc.need.join("")})`, quote: quoteOf(ok.it) };
    const v = variantLine("ip", meets, ctx.facts, ctx.rowsOf, vals[0].it.raw);
    const two = `${vals.map((x) => x.it.value).join(" / ")} < IP${sc.need.join("")}`;
    if (v) return { st: "confirm", numeric: true, offered: two, quote: quoteOf(vals[0].it), variant: v, note: `Datasheet có dòng khác: "${v.line}"${v.name ? ` (${v.name})` : ""}; cần NCC xác nhận.` };
    return { st: "not_met", numeric: true, offered: two, quote: quoteOf(vals[0].it) };
  }
  if (sc.kind === "inch" || sc.kind === "px") {
    const rd = sc.kind === "inch" ? inchOf : pxOf;
    const vals = fieldVals(fields, "display").map((it) => ({ it, r: rd(it.value) })).filter((x) => x.r != null);
    if (!vals.length || sc.need == null) return null;
    const meets = sc.kind === "inch" ? (r) => r >= sc.need : (r) => Math.max(...r) >= Math.max(...sc.need) && Math.min(...r) >= Math.min(...sc.need);
    const ok = vals.find((x) => meets(x.r));
    const needT = sc.kind === "inch" ? `${sc.need} inch` : `${sc.need.join(" × ")} px`;
    if (ok) return { st: "met", offered: `${ok.it.value} (≥ ${needT})`, quote: quoteOf(ok.it) };
    return { st: "not_met", numeric: true, offered: `${vals.map((x) => x.it.value).join(" / ")} < ${needT}`, quote: quoteOf(vals[0].it) };
  }
  if (sc.kind === "lcd") {
    const ok = fieldVals(fields, "display").find((it) => /\bLCD\b/i.test(String(it.value)));
    return ok ? { st: "met", offered: ok.value, quote: quoteOf(ok) } : null;
  }
  if (sc.kind === "lang") {
    const vals = fieldVals(fields, "languages").filter((it) => typeof it.value === "string");
    if (!vals.length) return null;
    const has = (it, l) => LANG[l].test(it.value);
    const ok = vals.find((it) => (sc.any ? sc.need.some((l) => has(it, l)) : sc.need.every((l) => has(it, l))));
    if (ok) return { st: "met", offered: ok.value, quote: quoteOf(ok) };
    // Q6: chỉ danh sách đóng (liệt kê tên, không "other / multiple…") mới là "cần xác nhận"; còn lại chưa rõ (giữ agent).
    const closed = vals.find((it) => !OPEN_LANG.test(it.value) && /\b(english|chinese|spanish|russian|french)\b/i.test(it.value));
    if (closed) return { st: "confirm", offered: `Hãng ghi: ${closed.value}`, quote: quoteOf(closed), note: "Danh sách ngôn ngữ hãng ghi không có tiếng Việt; firmware có thể thêm, cần NCC xác nhận." };
    return null;
  }
  if (sc.kind === "event_log" || sc.kind === "max_sets") {
    const vals = fieldVals(fields, sc.kind).filter((it) => Number.isInteger(it.value) && it.value > 0);
    if (!vals.length) return null;
    const u = sc.kind === "event_log" ? "sự kiện" : "tổ máy";
    const plain = vals.filter((it) => !it.cond), ok = plain.find((it) => it.value >= sc.need);
    if (ok) return { st: "met", offered: `${ok.value} ≥ ${sc.need} ${u}`, quote: quoteOf(ok) };
    // Số chỉ đạt kèm điều kiện ứng dụng nguyên văn (AGC-4 max_sets): cần xác nhận.
    const condOk = vals.find((it) => it.cond && it.value >= sc.need);
    if (condOk) return { st: "confirm", offered: `${condOk.value} ${u} (${Object.values(condOk.cond).join(", ")})`, quote: quoteOf(condOk), note: "Số tổ máy hãng ghi kèm điều kiện ứng dụng; cần NCC xác nhận." };
    const best = vals.reduce((a, b) => (b.value > a.value ? b : a));
    return { st: "not_met", numeric: true, offered: `${best.value} < ${sc.need} ${u}`, quote: quoteOf(best) };
  }
  if (sc.kind === "io") {
    const vals = fieldVals(fields, "io").filter((it) => it.value && it.value.kind === sc.io && Number.isInteger(it.value.count));
    if (!vals.length) return null;
    const best = vals.reduce((a, b) => (b.value.count > a.value.count ? b : a));
    return best.value.count >= sc.need ? { st: "met", offered: `${best.value.count} ≥ ${sc.need}`, quote: quoteOf(best) } : { st: "not_met", numeric: true, offered: `${best.value.count} < ${sc.need}`, quote: quoteOf(best) };
  }
  if (sc.kind === "ul") {
    const ok = fieldVals(fields, "ul").find((it) => it.value === true);
    return ok ? { st: "met", offered: "UL", quote: quoteOf(ok) } : null;
  }
  return null;
}
// Một vế bảo vệ / cảnh báo → met (mọi id có ở đúng mức) hoặc null (bản chuẩn không ghi: giữ agent; không bao giờ "không đạt").
function evalProt(pc, std, level) {
  const lv = pc.level || level;
  const hits = pc.ids.map((id) => (std.get(id) || []).find((e) => lv === "any" || e.level === "prot"));
  if (!hits.every(Boolean)) return null;
  return { st: "met", offered: pc.ids.map((id) => ID_VI.get(id) || id).join(", "), quote: quoteOf(hits[0]), also: pc.ids.slice(1).map((id, i) => ({ sub: ID_VI.get(id) || id, ...quoteOf(hits[i + 1]) })) };
}

// Một lá check BĐK (phần của nhóm hoặc check đơn) → kết quả chấm của code, hoặc null (giữ nguyên check agent).
// leaf: { name, requirement, status }, code: mã yêu cầu, fields: doc bản chuẩn BĐK, ctx: { facts, rowsOf, model, groupItem }.
export function ctlStdEval(leaf, code, fields, ctx = {}) {
  if (!CTL_STD_CODES.has(code) || !fields) return null;
  // Phần của nhóm: tên phần; nhóm chỉ MỘT phần (agent đặt tên chung "Bảo vệ" cho yêu cầu "Đầy đủ chức năng bảo vệ"): yêu cầu nhóm.
  const text = leaf.grouped && !leaf.single ? leaf.name : (leaf.requirement || leaf.name);
  const { parts, more } = splitClauses(text);
  if (!parts.length) return null;
  // Mức mặc định (Q4; sửa sau soát #1338): mã bảo vệ, hoặc chữ "tắt / dừng / ngừng / ngắt / bảo vệ" ở tên nhóm, yêu cầu nhóm hay yêu
  // cầu của chính check (MỌI mã, kể cả ctl_alarm_log) → mọi vế phải ở protections / bool ("Dừng máy khi áp dầu thấp, mức nhiên liệu
  // thấp": cả vế sau). Chỉ vế tự ghi "Cảnh báo …" mới được lấy cả alarms.
  const level = code === "ctl_protection" || STOP_WORDS.test(low([ctx.groupItem, ctx.groupRequirement, text].filter(Boolean).join(" "))) ? "prot" : "any";
  const std = stdIds(fields), res = [];
  for (const p of parts) {
    const g = genericClause(p);
    if (g) {
      const lv = g.level === "prot" || level === "prot" ? "prot" : "any";
      const r = evalProt({ ids: BASIC_IDS, level: lv }, std, lv);
      res.push(r ? { ...r, offered: `Đủ bộ cơ bản: ${r.offered} (yêu cầu chung)`, generic: true } : null);
      continue;
    }
    const pc = protClause(p);
    if (pc) { res.push(evalProt(pc, std, level)); continue; }
    const sc = specClause(p);
    res.push(sc ? evalSpec(sc, fields, ctx) : null);
  }
  const bad = res.filter((r) => r && r.st === "not_met"), conf = res.filter((r) => r && r.st === "confirm");
  // Q3: "đạt" của agent chỉ bị hạ khi bản chuẩn ghi SỐ trái HSMT.
  if (leaf.status === "met") {
    const num = [...bad, ...conf].filter((r) => r.numeric);
    if (!num.length) return null;
    return pack(num.some((r) => r.st === "not_met") ? "not_met" : "confirm", num.filter((r) => r.st === (num.some((x) => x.st === "not_met") ? "not_met" : "confirm")), more);
  }
  if (leaf.status !== "unclear") return null;
  if (bad.length) return pack("not_met", bad, more);
  if (res.some((r) => !r)) return null;
  if (conf.length) return pack("confirm", conf, more);
  return pack("met", res, more);
}
function pack(st, rs, more) {
  const first = rs[0];
  const also = rs.slice(1).flatMap((r) => [{ sub: r.offered, ...r.quote }, ...(r.also || [])]).concat(first.also || []);
  const notes = [...new Set(rs.map((r) => r.note).filter(Boolean))];
  return {
    status: st, offered: rs.map((r) => r.offered).join("; "), sourceQuote: first.quote.sourceQuote, factSrc: first.quote.factSrc,
    alsoQuotes: also.filter((a) => a.sourceQuote).map((a) => ({ sub: a.sub, supplierId: a.factSrc?.supplierId, n: a.factSrc?.n, line: a.sourceQuote })),
    notes: [...notes, ...(more ? ["HSMT ghi thêm \"…\" sau danh sách, phần đó không chấm."] : [])],
    generic: rs.some((r) => r.generic), variant: rs.map((r) => r.variant).find(Boolean) || null,
  };
}
