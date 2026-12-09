// Luật BIẾN THỂ của tờ bộ điều khiển viết chung nhiều model, dùng chung cho bản chuẩn (controllers-features.mjs) và chấm truyền
// thông của Gợi ý cấu hình (ctl-module.mjs). Hàm thuần, không import tệp nào: config-bot.mjs nạp ctl-module.mjs nên tệp này
// không được import ngược config-bot (vòng import + top-level await = node thoát 13). CAT đọc lúc gọi, không lúc nạp.

const cat = () => globalThis.GenbidCatalog;
export const NFKC = (s) => String(s ?? "").normalize("NFKC").replace(/\s+/g, " ").trim();
// Tên model nối bằng gạch dưới ("HGM9420N_HGM9420LT"): đọc trên bản chép đổi "_" thành cách (cùng độ dài).
const UNDERSCORE = /(?<=[A-Za-z0-9])_(?=[A-Za-z0-9])/g;
export const spaced = (x) => String(x ?? "").replace(UNDERSCORE, " ");

// ---------- Model của từng đoạn trong dòng ----------
// Tên BĐK nêu trong dòng, theo vị trí: CAT.controllersIn + dạng gộp "HGM6110N/6120N/6110NC" + "DSE6010/20 MKII" (như ctlNames
// của config-bot.mjs). Tên họ (HGM6100N SERIES, easYgen-3000 Series) không tính.
const family = (k) => /^HGM\d{2}00/.test(k) || /^EASYGEN\d000$/.test(k);
export function mentionsOf(line) {
  const CAT = cat(), l = spaced(line), out = [];
  for (const c of CAT.controllersIn(l).filter((x) => x.model)) {
    const k = CAT.keyOf(c.model);
    let from = 0, i;
    while ((i = l.indexOf(c.text, from)) >= 0) { out.push({ pos: i, end: i + c.text.length, keys: [k] }); from = i + c.text.length; }
  }
  for (const m of l.matchAll(/\bHGM\s?(\d{4}[A-Z]{0,4})((?:\s?\/\s?\d{4}[A-Z]{0,4})+)/gi)) out.push({ pos: m.index, end: m.index + m[0].length, keys: [m[1], ...m[2].split("/")].map((x) => x.trim()).filter(Boolean).map((c) => CAT.keyOf(`HGM${c}`)) });
  for (const m of l.matchAll(/\bDSE\s?(\d{2})(\d{2})((?:\s?\/\s?\d{2}(?!\d))+)(\s*MK\s?I{2,3})?/gi)) {
    const gen = m[4] ? m[4].replace(/\s+/g, "").toUpperCase() : "";
    out.push({ pos: m.index, end: m.index + m[0].length, keys: [m[2], ...m[3].split("/").map((x) => x.trim()).filter(Boolean)].map((c) => CAT.keyOf(`DSE${m[1]}${c}${gen}`)) });
  }
  return out.map((x) => ({ ...x, keys: x.keys.filter((k) => !family(k)) })).filter((x) => x.keys.length).sort((a, b) => a.pos - b.pos);
}
// Does a mention key name `model` (a key of the sheet)? "DSE7320" written without its generation is the sheet's DSE7320 MKII.
export const names = (k, model) => k === model || new RegExp(`^${k}MK(?:II|III)$`).test(model);

// A manual shared by variants that differ in what they have (Mecc Alte "GC315 (GC315Plus, GC315Link)", "GC315-GC400": GC315
// does not synchronise, only Plus has RS232, only Link has LTE / GPRS; soát PR G): a line gives a value only to a model it names.
export const sharedManual = (title) => /\bGC315\s*\(GC315Plus,\s*GC315Link\)|\bGC315-GC400\b/i.test(String(title || ""));
// Hẹp (bộ đọc D, Khoa duyệt 07/12/2026, nghiem-thu/bdk-4-model.md A2 / E2b): CHỈ tờ datasheet "GC315 (GC315Plus, GC315Link)"
// (sices 1002, tiêu đề, dòng đầu "GC315"), dòng không nêu tên model nào và không có chữ của biến thể / mạng di động (Plus, Link,
// ETH, GSM, GPRS, LTE, 2G, 5G) là của GC315 gốc. Plus / Link / GC400 không nhận gì từ đây; Technical Manual chung "GC315-GC400"
// giữ luật cũ (dòng phải nêu tên model). Thêm SMS, Ethernet, RS232, GPS, 3G, 4G, NB-IoT (soát #1326 mục 5a, bdk-don-1324): chức
// năng của bản Plus / Link ("| • | SMS communication", "Ethernet or", "… | 1 Ethernet port") bị chặn bằng luật, không nhờ bảng loại.
const GC315_SHEET = /\bGC315\s*\(GC315Plus,\s*GC315Link\)/i;
const VARIANT_WORD = /\b(?:Plus|Link|ETH|GSM|GPRS|LTE|2G|3G|4G|5G|SMS|Ethernet|RS232|GPS|NB-IoT)\b/i;
export const baseGC315Line = (title, model, line) => model === "GC315" && GC315_SHEET.test(String(title || "")) && !VARIANT_WORD.test(NFKC(line)) && !mentionsOf(NFKC(line)).length;

// ---------- Tờ viết chung cho nhiều biến thể (soát PR G của điều phối, 25/11/2026) ----------
// (a) Câu phân biệt biến thể trong tờ: "HGM6110NC/6120NC has RS485 port, HGM6110N/6120N without." → chức năng đó chỉ của biến thể
//     câu nêu là có; biến thể khác (kể cả biến thể câu không nhắc) không nhận từ tờ này.
// (b) Dòng bảng so sánh ●/— ("| CAN (J1939) | ● | ●"): ô trống bị bỏ khi dàn phẳng nên chỉ định vị được cột khi số ô bằng số model
//     của dòng tiêu đề bảng gần nhất phía trên ("| Items | HGM7220 | HGM7210 | HGM7220CAN | HGM7210CAN"); khi đó lấy đúng cột của
//     model. Không có tiêu đề nêu model: chỉ nhận khi mọi ô có và số ô bằng số ô lớn nhất của bảng. Tiêu đề vỡ ("| Item | HGM"): bỏ.
// (c) Tờ mà khoá model gộp hai biến thể khác chức năng ("HGM93XX MPU(CAN)": HGM9310 là cả 9310MPU lẫn 9310CAN, chỉ bản CAN có
//     J1939): trường của chức năng đó không ghi.
export const PORT_FIDS = { RS485: ["rs485"], RS232: ["rs232"], CAN: ["can", "ecu_support"], ETHERNET: ["ethernet"], USB: ["usb"], GSM: ["cellular_sms"] };
// Woodward easYgen-1000: "| … | Model | easYgen-1400 | … | easYgen-1800" stands 67 rows above "| RS485 | — | 1 | 1 | 1".
export const HEADER_SPAN = 100;
const MARK = /^(?:●|○|◎|✓|√|✔|×|✗|Χ|—|–|-|\d{1,2}|Yes|No|N\/A)$/i, MARK_SYM = /[●○◎✓√✔×✗Χ—–]/;
export const POS = /^(?:●|✓|√|✔|Yes|[1-9]\d?)$/i;
export function presenceOf(row) {
  const cells = cat().cellsOf(row);
  if (cells.length < 2) return null;
  const marks = cells.slice(1);
  return marks.every((c) => MARK.test(c)) && marks.some((c) => MARK_SYM.test(c)) ? marks : null;
}
const keysIn = (cell) => mentionsOf(cell).flatMap((m) => m.keys);

// What a sheet says differs by variant: { restrict: Map(fid → Set of the models that have it), block: Set(fid), spans, header }.
// `features` [{ id, re }]: the functions read in the first cell of a ●/— row (b).
export function variantRestrict(t, models = [], features = []) {
  const CAT = cat(), rows = t.rows || [], restrict = new Map(), block = new Set(), spans = [];
  // `said` (a) only: fid → the models the sentence itself names as WITHOUT ("HGM6110N/6120N without"). A variant the sentence does not
  // name (HGM6110CAN) is not said to lack it (soát #1457 lần 2): ctl-module denies only these; `restrict` keeps the old meaning for fields.
  const said = new Map(), other = new Map();
  const own = (k) => models.filter((m) => names(k, m));
  for (const r of rows) {
    const m = NFKC(r).match(/^(?:NOTE\s*\d*\s*:\s*)?(.+?)\s+has\s+(RS-?485|RS-?232|CAN|ETHERNET|USB|GSM)\s+port\s*,\s*(.+?)\s+without\.?$/i);
    if (!m) continue;
    const have = keysIn(m[1]).flatMap(own), lack = keysIn(m[3]).flatMap(own).filter((x) => !have.includes(x));
    for (const fid of PORT_FIDS[m[2].replace("-", "").toUpperCase()]) {
      restrict.set(fid, new Set([...(restrict.get(fid) || []), ...have]));
      said.set(fid, new Set([...(said.get(fid) || []), ...lack]));
    }
  }
  const put = (fid, have) => { restrict.set(fid, new Set([...(restrict.get(fid) || []), ...have])); other.set(fid, new Set([...(other.get(fid) || []), ...have])); };
  if (/MPU\s*\(CAN\)/i.test(t.title || "")) for (const fid of PORT_FIDS.CAN) block.add(fid);
  // (d) "(controller with CAN Bus port only)" (SmartGen HGM7200, PR G phần 2 theo yêu cầu Khoa 25/11/2026): chức năng của cổng
  //     đó chỉ của biến thể mà tên model mang đúng tên cổng ở đuôi (HGM7210CAN / HGM7220CAN); biến thể khác không nhận. Chỉ áp
  //     khi tờ có cả biến thể có đuôi lẫn không đuôi.
  for (const r of rows) {
    const m = NFKC(r).match(/\(controller with (CAN\s*Bus|CANBUS|RS-?485|RS-?232|GSM|USB|Ethernet) port only\)/i);
    if (!m) continue;
    const tok = m[1].replace(/[\s-]/g, "").toUpperCase().replace("CANBUS", "CAN");
    const have = models.filter((x) => x.endsWith(tok));
    if (!have.length || have.length === models.length) continue;
    for (const fid of PORT_FIDS[tok]) put(fid, have);
    // The sentence the clause closes ("♦ Equipped with CANBUS port … port (controller with CAN Bus port only);", soát điều phối
    // 25/11/2026 M): the variants it names take these fields from that sentence only, read as one line (src.row … rowEnd), not
    // from scraps of pin tables ("ECU stop;", "| CAN(H) | 1").
    const c = rows.indexOf(r);
    let s = c;
    while (s > Math.max(0, c - 6) && !/^(?:\|\s*)?[♦•]/.test(NFKC(rows[s]))) s--;
    if (/^(?:\|\s*)?[♦•]/.test(NFKC(rows[s]))) spans.push({ from: s, to: c, owners: have, fids: new Set(PORT_FIDS[tok]) });
  }
  // Header rows are read only when a ●/— row looks upward for one (reading every cell of every manual is slow).
  const heads = new Map();
  const headerOf = (r) => {
    const cells = CAT.cellsOf(r);
    const codes = cells.map((c) => { const k = keysIn(c); return k.length === 1 ? k[0] : null; });
    if (codes.filter(Boolean).length >= 2) return { codes: codes.filter(Boolean) };
    if (cells.length >= 2 && /^(?:items?|models?|module|functions?|features?)$/i.test(cells[0]) && !presenceOf(r)) return { broken: true };
    return null;
  };
  const header = (j) => { if (!heads.has(j)) heads.set(j, headerOf(rows[j])); return heads.get(j); };
  // A ●/— row under a header naming the sheet's models that does not say yes for every one of them ("| CAN (J1939) | ● | ●" of
  // four; "| RS485 | — | 1 | 1 | 1"): that function differs by variant, so the sheet's other lines (pin tables, "Engine type:
  // Common J1939") say nothing about which variant has it. Only the models whose own column says yes keep it (none when the
  // column cannot be found).
  rows.forEach((r, i) => {
    const marks = presenceOf(r);
    if (!marks) return;
    const label = NFKC(CAT.cellsOf(r)[0]), hit = features.filter((f) => f.re.test(label));
    if (!hit.length) return;
    let h = null;
    for (let j = i - 1; j >= Math.max(0, i - HEADER_SPAN) && !h; j--) h = header(j);
    // Columns that are not models (DEIF: application / option columns of one controller): only that row is dropped (presence).
    if (!h?.codes || !h.codes.some((k) => own(k).length)) return;
    if (marks.length === h.codes.length && marks.every((x) => POS.test(x)) && models.every((m) => h.codes.some((k) => names(k, m)))) return;
    const yes = marks.length === h.codes.length ? h.codes.filter((k, c) => POS.test(marks[c])).flatMap(own) : [];
    for (const f of hit) put(f.id, yes);
  });
  return { restrict, block, spans, header, said, other };
}
