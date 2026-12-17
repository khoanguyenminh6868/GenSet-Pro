// Điểm theo thông số chuẩn ở bước chọn ứng viên (diem-thong-so-chuan, Khoa 14/12/2026 "Làm hết đi"): sáu yêu cầu HSMT hay ghi mà bước chọn
// ứng viên chưa xét (bộ điều tốc, cấp cách điện, cấp bảo vệ IP, kiểu kích từ PMG / AREP, tăng áp, dao động điện áp AVR ±%). Tỉ số nén
// (mục thứ bảy) dùng luật sẵn có của config-bot (STD.comprVerdictOf). Luật điểm Khoa duyệt:
//   - có nguồn đạt và không nguồn nào trái → cộng (POINTS);
//   - mọi nguồn ghi số đều không đạt → trừ 300 (dòng vẫn ở lại, không loại);
//   - nguồn ghi khác nhau, hoặc không nguồn nào ghi → 0, ghi "cần xác nhận".
// Yêu cầu đọc từ chữ HSMT theo từng dòng (wantsOf); giá trị đọc từ fact của động cơ / đầu phát (modelFacts: gov, asp, insul, ip, excit,
// vreg). Độ ồn KHÔNG chấm (Khoa: "khoan hãy tính điểm độ ồn").
export const POINTS = { governor: 40, compression: 60, insulation: 30, ip: 20, excitation: 30, aspiration: 20, avr: 30 };
export const FAIL = -300;
export const LABEL = { governor: "điều tốc", compression: "tỉ số nén", insulation: "cấp cách điện", ip: "cấp bảo vệ IP", excitation: "kích từ", aspiration: "nạp khí", avr: "dao động điện áp" };
export const FACT_KEY = { governor: "gov", aspiration: "asp", insulation: "insul", ip: "ip", excitation: "excit", avr: "vreg" };
export const PART = { governor: "engine", aspiration: "engine", insulation: "alternator", ip: "alternator", excitation: "alternator", avr: "alternator" };

const INS = ["B", "F", "H", "C"];
const num = (s) => Number(String(s).replace(",", "."));
const linesOf = (text) => String(text || "").normalize("NFC").split(/\n+/).map((l) => l.trim()).filter(Boolean);
// Một yêu cầu mỗi mục: các dòng ghi cùng một yêu cầu thì lấy; ghi khác nhau (gói nhiều cỡ, hai câu trái nhau) thì bỏ (null).
const one = (list) => { const s = [...new Set(list.filter((x) => x != null).map((x) => JSON.stringify(x)))]; return s.length === 1 ? JSON.parse(s[0]) : null; };

// ---------- Bộ điều tốc: MỘT cách đọc cho bước chọn (scoreRow) và bước chấm (config-bot govChecks, SHEET_CMP.governor) ----------
// dieu-toc-doc-dung (Khoa duyệt 14/12/2026; điều tra nghiem-thu/dieu-toc-hai-loai.md nhánh dieu-phoi). Trước đây có hai bản: config-bot
// không nhận GAC / 电控 ở giá trị nguồn, không nhận ECU ở chữ HSMT; spec-wants nhận. Nay một cặp chữ cho cả chữ HSMT lẫn giá trị nguồn:
// điện tử = "điện tử" / electr… / ECU / GAC / 电子 / 电喷 / 电控; cơ khí = "cơ khí" / mechan… / 机械. Ghi cả hai → null (govBoth đọc riêng).
const GOV_E = /đi[ệe]n\s*t[ửu]|electr|\bECU\b|\bGAC\b|电子|电喷|电控/i, GOV_M = /c[ơo]\s*kh[íi]|mechan|机械/i;
export function govKind(v) { const t = String(v ?? ""), e = GOV_E.test(t), m = GOV_M.test(t); return e && !m ? "e" : m && !e ? "m" : null; }
// Kiểu của MỘT Ô điều tốc nguồn (fact / ô tờ), không dùng cho chữ HSMT: thêm ô ghi đúng một chữ "MECH" / "Mech" = cơ khí, "ECM" =
// điện tử (tecgen-mech, Khoa duyệt 16/12/2026, cau-hoi tecgen-to-sot C1; như SPEC.gov.ok của web/catalog.js). Ô khác đọc như govKind.
const GOV_CELL_M = /^\s*mech\s*$/i, GOV_CELL_E = /^\s*ecm\s*$/i;
export function govCell(v) { const t = String(v ?? ""); return GOV_CELL_M.test(t) ? "m" : GOV_CELL_E.test(t) ? "e" : govKind(t); }
export const govWant = govKind;
export const govWantOf = govKind;
// Một ô ghi CẢ HAI kiểu ("Electronic/Mechanical", "机械/电子式", "Mechanical Governor Speed Droop …; Electronic Governor Speed Droop …").
export const govBoth = (v) => { const t = String(v ?? ""); return GOV_E.test(t) && GOV_M.test(t); };
// Ngoại lệ TƯỜNG MINH (Khoa duyệt 14/12/2026, điều tra dieu-toc-hai-loai mục 2 G3 / G4), khoá NCC + số nguồn + giá trị nguyên văn, KHÔNG
// là luật: `drop` bỏ ô (trang tự mâu thuẫn / lệch hàng), `kind` đọc ô theo kiểu ghi ở đây. Chỉ đổi cách đọc kiểu điều tốc ở hai bước;
// bản ghi NCC, bản chuẩn, màn hình danh mục giữ nguyên chữ nguồn.
export const GOV_EXCEPTIONS = [
  ...[[2255, "| Governor | Mechanical | Displacement(L) | 14.6"], [2256, "| Governor | Mechanical | Displacement(L) | 12.88"], [2257, "| Governor | Mechanical | Displacement(L) | 12.88"]].map(([n, line]) => ({ supplierId: "depco-power", n, value: "Mechanical", line, drop: true,
    why: "trang mẫu depco tự mâu thuẫn: đầu trang \"Governor: Electrical\", bảng chi tiết \"| Governor | Mechanical |\"" })),
  ...[202, 207].map((n) => ({ supplierId: "powerpack", n, value: "Mechanic", line: "| Governing Type | | Mechanic", drop: true,
    why: "lệch hàng: \"| Governing Type | | Mechanic\" ngay trên \"| Cooling Method | | Electronic\"" })),
  ...[[1038, "2206A-E13TAG2"], [1039, "2206A-E13TAG3"], [1041, "2506A-E15TAG2"]].map(([n, model]) => ({ supplierId: "younes-bros", n, model, value: "Mechanically actuated electronically controlled", kind: "e",
    why: "câu kim phun MEUI của tờ Perkins (perkins [1043] \"Mechanically actuated electronically controlled unit fuel injectors with full authority electronic control\"), không phải kiểu điều tốc" })),
].map((x) => ({ ...x, khoa: "Khoa 14/12/2026" }));
const govException = (f) => GOV_EXCEPTIONS.find((x) => x.supplierId === f.supplierId && x.n === Number(f.n) && String(f.value ?? "").normalize("NFC").trim() === x.value) || null;
// Fact `gov` của một động cơ sau ngoại lệ: [{ f, kind: "e" | "m" | "both" | null, exception? }] (ô bị bỏ không có mặt).
export function govRead(facts) {
  const out = [];
  for (const f of facts || []) {
    if (f?.key !== "gov") continue;
    const x = govException(f);
    if (x?.drop) continue;
    out.push({ f, kind: x?.kind || (govBoth(f.value) ? "both" : govCell(f.value)), ...(x ? { exception: x } : {}) });
  }
  return out;
}
// Hệ nhiên liệu điều khiển điện tử (common rail / EUI / EUP; điều tra mục 4: Volvo Penta, Baudouin, Perkins 2206A / 2506A). "Electronic
// Fuel Injection", HPI, PT, bơm cơ / bơm thẳng hàng KHÔNG thuộc nhóm này. Ô của nhãn điều tốc mà chữ là hệ nhiên liệu (FUEL_TEXT, như
// FUEL_SYSTEM_TEXT của bản chuẩn) cũng là chữ hệ nhiên liệu, không phải ô điều tốc.
const FUEL_EL = /common\s*-?\s*rail|\bHPCR\b|\bMCRS\b|\bXPI\b|共轨|\b[MH]?EUI\b|\bEUP\b|electr\w*[\s-]*(?:controlled\s+)?unit\s*-?\s*(?:pump|injector)|电控单体泵/i;
const FUEL_MECH = /mechan|机械|in-?\s*line\s*pump|pump-line-nozzle|\bPT\b|monoblock|rotary|distributor/i;
const FUEL_TEXT = /common\s*-?\s*rail|unit\s*-?\s*pump|high\s*-?\s*pressure\s*common/i;
const fuelFacts = (facts) => (facts || []).filter((f) => f?.key === "fuelsys" || (f?.key === "gov" && FUEL_TEXT.test(String(f.value ?? ""))));
// Câu tờ hãng đúng mã KHÔNG thành fact `gov` (Khoa duyệt 14/12/2026, điều tra dieu-toc-hai-loai G1 / G2), danh sách TƯỜNG MINH theo số
// nguồn; `line` có nguyên văn trong sources/<supplierId>/<n>.md (test kiểm). `kind` "m" / "e": như một ô tờ hãng; "m-opt-e": tờ ghi
// điều tốc điện tử ở mục "Optional equipment", không ghi điều tốc tiêu chuẩn → tiêu chuẩn cơ khí, tuỳ chọn điện tử (Khoa 14/12/2026).
export const GOV_MAKER_LINES = [
  { supplierId: "perkins", n: 102, model: "404D-22G", kind: "m", line: "Mechanically governed cassette type fuel injection pump" },
  { supplierId: "perkins", n: 103, model: "404D-22TG", kind: "e", line: "Electronically governed cassette type fuel injection pump" },
  { supplierId: "perkins", n: 2009, model: "403D-11G", kind: "m", line: "Mechanically governed cassette type fuel injection pump" },
  // Trang Weichai bảng cột dọc (một ô một dòng: "Governing System" … "WP4.1D66E200" … "Electronic Governor"), bộ đọc không ra fact `sheet`
  // (dieu-toc-52 C2, điều phối giao 14/12/2026). Chỉ đúng mã này; các mã khác cùng trang không thêm.
  { supplierId: "weichai-power", n: 115, model: "WP4.1D66E200", kind: "e", head: "Governing System", line: "Electronic Governor", khoa: "điều phối 14/12/2026 (dieu-toc-52 C2)" },
  // Tờ Cummins "Specification Sheet 4BTAA3.3-G14 EU Stage IIIA" (mart.cummins.com 0064174.pdf tr.1; điều phối 15/12/2026, nghiem-thu/to-hang-4-dong-co.md).
  // Chỉ đúng mã này, không cho mã cùng họ (4BTAA3.3-G13, 4BT3.9-…).
  { supplierId: "cummins-engines", n: 1009, model: "4BTAA3.3-G14", kind: "m", head: "Specification Sheet", line: "Bosch Fuel Injection Pump--Best in class mechanical governing regulation with RSV governor.", khoa: "điều phối 15/12/2026 (dieu-toc-52)" },
  // Trang SDEC Z-series (sdeciepower.com, Khoa duyệt 15/12/2026): hàng "Mechanical Frequency (Single Frequency)" có ô "4Z3.0-G11-G12" (G21 ở
  // hàng "Electronic Frequency (Dual Frequency)"). Đọc từ cách xếp bảng, trang không có câu riêng cho G12. Chỉ đúng mã 4Z3.0-G12.
  { supplierId: "sdec", n: 2013, model: "4Z3.0-G12", cell: "4Z3.0-G11-G12", kind: "m", head: "Mechanical Frequency (Single Frequency)", line: "| Mechanical Frequency (Single Frequency) | 4Z3.0-G11-G12", khoa: "Khoa 15/12/2026 (theo cách xếp bảng)" },
  // Tờ Perkins "2806C-E18TAG/TTAG Electric Power Engines" (perkins n1020, PN3232/02/20): tờ KHÔNG có chữ governor / governing; mục
  // "Standard Equipment" (cột TAG1A | TAG3 | TTAG6 | TTAG7) ghi "Engine ECM, engine mounted" có ở mọi mã, phần "Features and benefits"
  // ghi "Mechanically operated unit fuel injectors with electronic control" (câu vỡ hai cột trong chữ tờ nên không làm `line` được).
  // Khoa đồng ý điện tử 15/12/2026 (dieu-toc-52 C1). Chỉ đúng mã 2806C-E18TAG1A (các mã khác cùng tờ không thêm).
  { supplierId: "perkins", n: 1020, model: "2806C-E18TAG1A", kind: "e", head: "Standard Equipment", line: "| Engine ECM, engine mounted | ü | ü | ü | ü", khoa: "Khoa 15/12/2026 (dieu-toc-52 C1)" },
  ...[[1031, "1103A-33G"], [1032, "1103A-33TG1"], [1034, "1103A-33TG2"], [1037, "1104A-44TG1"], [1033, "1104A-44TG2"]].map(([n, model]) => ({ supplierId: "perkins", n, model, kind: "m-opt-e", head: "Optional equipment", line: "Woodward electronic governor (LCG2)" })),
].map((x) => ({ ...x, khoa: x.khoa || "Khoa 14/12/2026" }));
// Khoá mã như CAT.keyOf (bỏ dấu cách / gạch / chấm / gạch chéo, viết hoa); dấu khác ("★" chú thích của ettes-power) giữ: không gộp mã gần giống.
export const govKeyOf = (m) => String(m ?? "").normalize("NFKC").toUpperCase().replace(/[\s\-.\/_]/g, "");
// Một fact thuộc dòng chào trong `own` không: mục { supplierId, n } (n: số hay mảng số nguồn) = CHÍNH dòng đó (cùng NCC + số nguồn;
// Khoa 14/12/2026 G2: "riêng dòng chào mà chính dòng đó ghi ngược tờ hãng thì cần xác nhận", dòng khác của cùng NCC không kéo theo);
// mục chuỗi (mã NCC, dòng không có số nguồn) = mọi trang của NCC đó. Bảng nhiều dòng (acepow-fuan n104: hai dòng cùng mã động cơ,
// "| APW-18 | … | WP2.3D25E200 | … | Mechanically" và "… | Electronic"): mục có `line` thì ô nằm trên một dòng KHÁC có nhắc mã động
// cơ (key) là ô của dòng khác, không phải của dòng này; ô trên dòng không nhắc mã (tờ một động cơ "| Governor | …") vẫn là của trang.
const ownHas = (own, f, key = null) => (own || []).some((o) => typeof o === "string" ? o === f.supplierId
  : o?.supplierId === f.supplierId && (o.n == null ? true : [].concat(o.n).some((n) => n != null && Number(n) === Number(f.n)))
    && !(o.line && key && f.line && f.line !== o.line && govKeyOf(f.line).includes(key)));
// NCC ghi MỘT loại ở mọi trang của mã (C3): không ô hai chữ, và mọi ô một loại; HOẶC mọi ô ở CÙNG một trang, mỗi ô trên một dòng bảng có
// nhắc mã (acepow-fuan n104: mỗi tổ máy hai dòng "Mechanically" / "Electronic" = bán hai bản). NCC mỗi trang một loại (26 cặp của điều
// tra dieu-toc-52, chưa biết hai bản hay chép nhầm) KHÔNG.
const govOneKindSup = (kinds, id, key) => {
  const fs = kinds.filter((g) => g.f.supplierId === id);
  if (fs.some((g) => g.kind === "both")) return false;
  if (new Set(fs.map((g) => g.kind)).size <= 1) return true;
  return !!key && new Set(fs.map((g) => Number(g.f.n))).size === 1 && fs.every((g) => g.f.line && govKeyOf(g.f.line).includes(key));
};
// Trạng thái điều tốc của một động cơ theo mọi fact của ĐÚNG mã (facts: fact động cơ của modelFacts; model: mã / khoá động cơ cho
// GOV_MAKER_LINES; own: dòng đang chào / dòng của cấu hình, xem ownHas). Thứ tự luật ở MỘT chỗ:
//   m-opt-e  Perkins G1 (GOV_MAKER_LINES): HSMT cơ khí đạt, điện tử "cần xác nhận khi đặt hàng";
//   sheet    tờ hãng đúng mã (fact `sheet`, hay câu GOV_MAKER_LINES) ghi MỘT kiểu, nguồn khác ghi kiểu kia (G2): theo tờ hãng (`kind`);
//            chính dòng trong `own` ghi kiểu kia → `ownOther` (mã NCC; cần xác nhận);
//   row      (trong nhánh both) chính dòng trong `own` ghi rõ MỘT loại, NCC của dòng ghi một loại ở mọi trang (C3, Khoa 15/12/2026): theo dòng;
//   both     một NCC ghi cả hai kiểu (một ô hai chữ, hay hai dòng / hai trang của cùng NCC trái nhau; nhóm G5): "cần xác nhận", không mâu thuẫn;
//   conflict các NCC ghi khác nhau, hoặc chỉ có ô cơ khí mà hệ nhiên liệu của mã là common rail / EUI / EUP: "chưa rõ";
//   e / m    mọi ô đọc được một kiểu;
//   e + fuel không ô điều tốc nào (trừ ô chữ hệ nhiên liệu) mà hệ nhiên liệu của mã là common rail / EUI / EUP, không nguồn hệ nhiên liệu
//            nào ghi bơm cơ: điện tử như ô ghi điện tử; căn cứ ở `fuel` (dữ liệu kiểm, không in "suy ra" lên màn hình — Khoa 14/12/2026);
//   none     không ô nào.
// Trạng thái mới: thêm một nhánh ở đây (đúng chỗ trong thứ tự), ở scoreRow và ở config-bot govChecks.
export function govStateOf(facts, { model = null, own = [] } = {}) {
  const key = model ? govKeyOf(model) : null, lines = key ? GOV_MAKER_LINES.filter((x) => govKeyOf(x.model) === key) : [];
  const opt = lines.find((x) => x.kind === "m-opt-e");
  if (opt) return { state: "m-opt-e", maker: opt, list: govRead(facts) };
  const list = govRead(facts), kinds = list.filter((g) => g.kind), bySup = new Map();
  // Tờ hãng đúng mã: ô `sheet` (makerSheetChecks đọc cùng ô) + câu GOV_MAKER_LINES của mã.
  const sheets = [...list.filter((g) => g.f.sheet && g.kind), ...lines.map((x) => ({ f: { key: "gov", value: x.line, supplierId: x.supplierId, n: x.n, line: x.line, sheet: true, makerLine: true }, kind: x.kind }))];
  const sk = new Set(sheets.map((g) => g.kind));
  if (sheets.length && sk.size === 1 && !sk.has("both")) {
    const kind = [...sk][0], others = kinds.filter((g) => !g.f.sheet && g.kind !== kind);
    if (others.length) {
      const ownOther = [...new Set(others.filter((g) => ownHas(own, g.f, key)).map((g) => g.f.supplierId))];
      return { state: "sheet", kind, sheet: sheets[0].f, others: [...new Set(others.map((g) => g.f.supplierId))], ...(ownOther.length ? { ownOther } : {}), list };
    }
  }
  for (const g of kinds) { const s = bySup.get(g.f.supplierId) || new Set(); for (const k of g.kind === "both" ? ["e", "m"] : [g.kind]) s.add(k); bySup.set(g.f.supplierId, s); }
  const both = [...bySup].filter(([, s]) => s.size > 1).map(([id]) => id);
  if (both.length) {
    // Dòng chào tự ghi rõ MỘT loại (C3, Khoa duyệt 15/12/2026, dieu-toc-52): dùng loại của chính dòng (`row`), khi NCC của dòng ghi một
    // loại ở mọi trang của mã (govOneKindSup). Dòng ghi hai chữ / không ghi → vẫn "cả hai"; tờ hãng (sheet, m-opt-e) đứng trước.
    const mine = kinds.filter((g) => ownHas(own, g.f, key)), mk = new Set(mine.map((g) => g.kind)), rowSups = [...new Set(mine.map((g) => g.f.supplierId))];
    if (mine.length && mk.size === 1 && !mk.has("both") && rowSups.every((id) => govOneKindSup(kinds, id, key))) return { state: "row", kind: [...mk][0], rows: mine.map((g) => g.f), both, list };
    return { state: "both", both, list };
  }
  const ks = new Set(kinds.map((g) => g.kind)), fuel = fuelFacts(facts), el = fuel.filter((f) => FUEL_EL.test(String(f.value ?? ""))), mech = fuel.filter((f) => FUEL_MECH.test(String(f.value ?? "")));
  if (ks.has("e") && ks.has("m")) return { state: "conflict", list };
  if (ks.has("m") && el.length) return { state: "conflict", fuel: el, list };
  if (ks.size) return { state: [...ks][0], list };
  if (el.length && !mech.length && list.every((g) => FUEL_TEXT.test(String(g.f.value ?? "")))) return { state: "e", fuel: el, list };
  return { state: "none", list };
}

// ---------- Yêu cầu HSMT ----------
export function insWantOf(l) {
  const ls = [...l.matchAll(/(?:class|c[ấa]p|lo[ạa]i)\s*(?:c[áa]ch\s*đi[ệe]n\s*)?(?:nema\s*)?(?:class\s*)?(?:≥\s*)?(?:c[ấa]p\s*)?([BFHC])(?![\p{L}\d])/giu)].filter((m) => /[BFHC]/.test(m[1])).map((m) => m[1]);
  if (!ls.length || new Set(ls).size > 1) return null;
  return { cls: ls[0], min: /t[ốo]i\s*thi[ểe]u|≥|>=|tr[ởo]\s*l[êe]n|\bmin|ho[ặa]c\s*(cao|t[ốo]t)\s*h[ơo]n/i.test(l) };
}
export function ipWantOf(l) {
  const ms = [...l.matchAll(/\bIP\s?(\d)(\d)\b/gi)].map((m) => `${m[1]}${m[2]}`);
  return ms.length && new Set(ms).size === 1 ? ms[0] : null;
}
// PMG / AREP (một hoặc cả hai đều được). Yêu cầu tự kích / SHUNT, hay "PMG hoặc tự kích", không xét.
export function excWantOf(l) {
  const pmg = /\bPMG\b|nam\s*ch[âa]m\s*v[ĩi]nh\s*c[ửữu]u|permanent\s*magnet/i.test(l), arep = /\bAREP\b/i.test(l);
  if (!pmg && !arep) return null;
  if (/ho[ặa]c[^.;]{0,30}(?:t[ựu]\s*k[íi]ch|shunt|self)|(?:t[ựu]\s*k[íi]ch\s*t[ừu]|shunt|self[\s-]*excit)[^.;]{0,15}ho[ặa]c/i.test(l)) return null;
  return [...(pmg ? ["pmg"] : []), ...(arep ? ["arep"] : [])];
}
// "Tăng áp" / "turbo" → turbo; "hút khí tự nhiên" / "naturally aspirated" → na (diem-hsmt-2, IB2600626251); câu nêu cả hai → không xét.
export function aspWantOf(l) {
  const t = /t[ăa]ng\s*[áa]p|turbo/i.test(l), n = /t[ựu]\s*nhi[êe]n|natural/i.test(l);
  return t && n ? null : t ? "turbo" : n ? "na" : null;
}
// Dao động / sai số điện áp xác lập "±1%", "≤ ±0,5%": số phần trăm lớn nhất cho phép. Câu nói cả tần số, quá độ / tức thời: không xét.
export function avrWantOf(l) {
  if (/t[ầa]n\s*s[ốo]|frequen|qu[áa]\s*đ[ộo]|t[ứu]c\s*th[ờo]i|transient|instant|s[ụu]t\s*[áa]p|>\s*±/i.test(l)) return null;
  const ms = [...l.matchAll(/±\s*(\d+(?:[.,]\d+)?)\s*%/g)].map((m) => num(m[1]));
  return ms.length && new Set(ms).size === 1 ? ms[0] : null;
}
const NOT_ALT_IP = /(?<!\p{L})v[ỏo](?!\p{L})|t[ủu]\s|t[ủu]$|canopy|enclos|\bATS\b|n[ạa]p\s*[ắa]c|s[ạa]c|charg|[ắa]c\s*quy|đ[èe]n|b[ảa]ng|m[àa]n\s*h[ìi]nh|đi[ềe]u\s*khi[ểe]n|controller|c[ầa]u\s*dao|\bACB\b|\bMCCB\b|aptomat|t[ủu]\s*đi[ệe]n|cabinet|panel/iu;
const SKIP_ALL = /b[ảa]o\s*d[ưu][ỡo]ng|ki[ểe]m\s*tra|th[ửu]\s*nghi[ệe]m|nh[ớo]t|15W|turbomax|\bdầu\s*b[ôo]i/i;
// → { governor?, insulation?, ip?, excitation?, aspiration?, avr? } (chỉ mục có yêu cầu rõ).
export function wantsOf(text) {
  const L = linesOf(text).filter((l) => !SKIP_ALL.test(l)), got = { governor: [], insulation: [], ip: [], excitation: [], aspiration: [], avr: [], freg: [] };
  for (const l of L) {
    if (/đi[ềe]u\s*t[ốo]c|governor/i.test(l)) got.governor.push(govWantOf(l));
    if (/c[áa]ch\s*đi[ệe]n|insulat/i.test(l)) got.insulation.push(insWantOf(l));
    if (/\bIP\s?\d\d\b/i.test(l) && !NOT_ALT_IP.test(l)) got.ip.push(ipWantOf(l));
    if (/k[íi]ch\s*t[ừu]|k[íi]ch\s*th[íi]ch|excit|\bPMG\b|\bAREP\b/i.test(l)) got.excitation.push(excWantOf(l));
    if (/n[ạa]p\s*kh[íi]|h[úu]t\s*kh[íi]|t[ăa]ng\s*[áa]p|turbo|aspirat/i.test(l)) got.aspiration.push(aspWantOf(l));
    if (/đi[ệe]n\s*[áa]p|voltage\s*regulat|\bAVR\b/i.test(l) && /±/.test(l)) got.avr.push(avrWantOf(l));
    if (/t[ầa]n\s*s[ốo]|frequen/i.test(l) && /±/.test(l)) { const w = fregWantOf(l); if (w != null) got.freg.push(w); }
  }
  const out = {};
  for (const [k, list] of Object.entries(got)) { const v = one(list); if (v != null) out[k] = v; }
  return out;
}

// ---------- Giá trị nguồn ----------
const insClass = (v) => { const ls = [...String(v || "").replace(/class/gi, " ").matchAll(/(?:^|[^A-Za-z])([BFHC])(?![A-Za-z])/g)].map((m) => m[1].toUpperCase()); const s = new Set(ls); return s.size === 1 ? ls[0] : null; };
const ipOf = (v) => { const ms = [...String(v || "").matchAll(/IP\s?(\d)(\d)/gi)].map((m) => `${m[1]}${m[2]}`); return new Set(ms).size === 1 ? ms[0] : null; };
// Các kiểu kích từ nguồn ghi (một tờ có thể ghi "AREP / PMG": hai tuỳ chọn); "Brushless" / 无刷励磁 không nói kiểu nào → rỗng.
const excKinds = (v) => {
  const t = String(v || ""), out = [];
  if (/\bPMG\b|permanent\s*magnet|永磁/i.test(t)) out.push("pmg");
  if (/\bAREP\b/i.test(t)) out.push("arep");
  if (/\bMAUX\b/i.test(t)) out.push("maux");
  if (/shunt|self[\s-]*excit|自励|自激|并励/i.test(t)) out.push("shunt");
  return out;
};
const aspKind = (v) => { const t = String(v || ""); return /turbo|增压|charged|\bT\s*C\s*A\b|\b[TL]?TA\b|aftercool|intercool/i.test(t) ? "turbo" : /natural|自然|\bNA\b|non[\s-]*turbo/i.test(t) ? "na" : null; };
const vregOf = (v) => { const t = String(v || "").replace(/,/g, "."), pc = [...t.matchAll(/(\d+(?:\.\d+)?)\s*%/g)], pm = [...t.matchAll(/(?:±|\+\s*\/\s*-)\s*(\d+(?:\.\d+)?)(?![\d.])/g)];
  const ms = (pc.length ? pc : pm).map((m) => +m[1]); return ms.length && new Set(ms).size === 1 ? ms[0] : null; };
// ---------- Ổn áp / ổn tần theo nguồn (on-ap-on-tan-sua, Khoa duyệt 15/12/2026 C1–C3; nghiem-thu/on-ap-on-tan.md nhánh dieu-phoi) ----------
// Ô của CHÍNH dòng chào trong fact của model (main: ô tổ máy vào fact đầu phát kèm NCC + n + `line`): cùng NCC, cùng số nguồn của dòng,
// và cùng dòng bảng khi cả hai có `line` (bảng nhiều dòng: ô dòng khác không phải của dòng này).
export const rowHas = (own, f) => (own || []).some((o) => o && typeof o === "object" && o.supplierId === f.supplierId
  && (o.n == null || [].concat(o.n).some((n) => n != null && Number(n) === Number(f.n))) && (!o.line || !f.line || o.line === f.line));
// Số ổn áp của tờ hãng đầu phát theo từng cột AVR: "| VOLTAGE REGULATION | ± 0.5 % | ± 1.0 % | With 4% ENGINE GOVERNING" → [0.5, 1]
// (ô điều kiện "With 4% …" / governing không phải số ổn áp). Dòng không có ô → giá trị fact.
const AVR_COND = /\bwith\b|govern/i;
export function vregSheetPcts(f) {
  const cells = String(f?.line || "").split("|").map((x) => x.trim()).filter(Boolean);
  const vs = (cells.length > 1 ? cells.slice(1) : [String(f?.value ?? "")]).filter((x) => !AVR_COND.test(x)).map(vregOf).filter((x) => x != null);
  return [...new Set(vs)];
}
const pctVi = (x) => String(x).replace(".", ",");
// Ổn áp của một dòng (C1): (1) ô của chính dòng / tờ tổ máy của dòng thắng; dòng ghi chặt hơn MỌI cột AVR của tờ hãng đầu phát → "cần xác
// nhận AVR"; (2) dòng không ghi → tờ hãng đầu phát (fact `sheet`) theo từng cột AVR: mọi cột đạt → đạt, không cột nào đạt → không đạt, có
// cột đạt có cột không (HSMT chặt hơn số lỏng nhất) → "cần xác nhận AVR"; (3) không có cả hai → các nguồn khác của model như trước C1.
// row: ô vreg của dòng ({ value, supplierId, n, line }); facts: fact `vreg` của model đầu phát (null: dòng không có đầu phát đọc được).
export function vregStateOf(want, row = [], facts = [], own = []) {
  const all = (facts || []).filter((f) => f.key === "vreg"), mine = all.filter((f) => !f.sheet && rowHas(own, f));
  const rows = [...row, ...mine].filter((f, i, a) => a.findIndex((g) => String(g.value).trim() === String(f.value).trim()) === i);
  const sheet = all.filter((f) => f.sheet), sv = [...new Set(sheet.flatMap(vregSheetPcts))].sort((a, b) => a - b);
  if (rows.length) {
    const v = verdictOf(rows.map((f) => fitOf("avr", want, f.value))), rv = rows.map((f) => vregOf(f.value)).filter((x) => x != null);
    if (v === "met" && sv.length && rv.some((x) => x < sv[0] - 1e-9)) return { verdict: "unclear", src: "row", list: rows, sheet, ask: `${LABEL.avr} (dòng chào ghi chặt hơn mọi AVR của tờ hãng đầu phát ±${sv.map(pctVi).join(" / ±")}%, cần xác nhận AVR)` };
    return { verdict: v, src: "row", list: rows };
  }
  if (sv.length) {
    const ok = sv.filter((x) => x <= want + 1e-9).length, v = ok === sv.length ? "met" : ok ? "unclear" : "not_met";
    return { verdict: v, src: "sheet", list: sheet, vals: `±${sv.map(pctVi).join(" / ±")}% (tờ hãng đầu phát)`, ...(v === "unclear" ? { ask: `${LABEL.avr} (tờ hãng đầu phát ghi theo AVR ±${sv.map(pctVi).join(" / ±")}%, cần xác nhận AVR)` } : {}) };
  }
  const others = all.filter((f) => !f.sheet);
  return { verdict: verdictOf(others.map((f) => fitOf("avr", want, f.value))), src: "others", list: others };
}
// Ổn tần (C2 + C3): CHƯA chấm điểm, chỉ ghi "cần xác nhận" kèm căn cứ. Số của dòng / tờ tổ máy (ô `freg`, cấp `iso8528`) thắng; lớp G
// của động cơ (ô điều tốc ghi "ISO 8528 … G2") chỉ dùng khi tổ máy không ghi, ghi rõ "năng lực điều tốc động cơ"; tổ máy và động cơ ghi
// khác lớp → nêu cả hai. Không so số với HSMT: HSMT hay ghi lẫn độ sụt tần số (±5 %, droop) với dải ổn định β_f (±0,5 %).
// row: ô của dòng ({ key: "freg" | "iso8528" | "gov", value }); ef: fact động cơ (ô `gov`, và `govClass` = lớp ổn tần tờ hãng động cơ ghi
// bằng câu "Governing to ISO 8528-5 class G2 with isochronous capability", CAT.govClassOf; lop-g-dong-co, Khoa duyệt 15/12/2026).
const G_OF = (v) => { const m = String(v ?? "").match(/8528[^G\n]{0,30}\bG\s*([1-4])\b|^\s*G([1-4])\s*$/); return m ? `G${m[1] || m[2]}` : null; };
export function fregNoteOf(want, row = [], ef = []) {
  const fr = [...new Set(row.filter((f) => f.key === "freg").map((f) => String(f.value).trim()))];
  // Lớp G ghi trong ô điều tốc (cả ô của dòng: "Electronic ( ISO 8528 Part1 Class G3)") là năng lực điều tốc của động cơ, không phải lớp tổ máy.
  const gRow = [...new Set(row.filter((f) => f.key === "iso8528").map((f) => G_OF(f.value)).filter(Boolean))];
  const gEng = [...new Set([...row.filter((f) => f.key === "gov"), ...(ef || []).filter((f) => f.key === "gov" || f.key === "govClass")].map((f) => G_OF(f.value)).filter(Boolean))];
  const head = `ổn tần: HSMT ±${pctVi(want)}%, cần xác nhận (chưa chấm điểm)`;
  if (fr.length || gRow.length) {
    const said = [...(fr.length ? [fr.join(" / ")] : []), ...(gRow.length ? [`ISO 8528-5 ${gRow.join(" / ")}`] : [])].join(", ");
    const diff = gRow.length && gEng.length && gEng.some((g) => !gRow.includes(g)) ? `; nguồn ghi khác lớp: tổ máy ${gRow.join(" / ")}, năng lực điều tốc động cơ ${gEng.join(" / ")}` : "";
    return `${head}; dòng chào ghi ${said}${diff}`;
  }
  if (gEng.length) return `${head}; tổ máy không ghi, năng lực điều tốc động cơ ISO 8528-5 ${gEng.join(" / ")} (chưa phải lớp của tổ máy)`;
  return `${head}; nguồn không ghi`;
}
// Dải ổn định tần số "±0,5%" của HSMT (C3: chỉ để ghi "cần xác nhận"). Câu quá độ / tức thời, câu nói cả điện áp: không xét.
export function fregWantOf(l) {
  if (!/([ổo]n\s*đ[ịi]nh|bi[ếe]n\s*thi[êe]n|dao\s*đ[ộo]ng|sai\s*s[ốo]|đ[ộo]\s*ch[íi]nh\s*x[áa]c|đi[ềe]u\s*ch[ỉi]nh)\s*(c[ủu]a\s*)?t[ầa]n\s*s[ốo]|frequency\s*(regulation|variation|stability|band)/i.test(l)) return null;
  if (/đi[ệe]n\s*[áa]p|voltage|qu[áa]\s*đ[ộo]|t[ứu]c\s*th[ờo]i|transient|instant/i.test(l)) return null;
  const ms = [...l.matchAll(/±\s*(\d+(?:[.,]\d+)?)\s*%/g)].map((m) => num(m[1]));
  return ms.length && new Set(ms).size === 1 ? ms[0] : null;
}
// (mục, yêu cầu, giá trị nguồn) → true đạt, false không đạt, null không đọc được.
export function fitOf(kind, want, value) {
  if (kind === "governor") { const g = govCell(value); return g ? g === want : null; }
  if (kind === "insulation") { const c = insClass(value); return c ? (want.min ? INS.indexOf(c) >= INS.indexOf(want.cls) : c === want.cls || INS.indexOf(c) > INS.indexOf(want.cls)) : null; }
  if (kind === "ip") { const p = ipOf(value); return p ? +p[0] >= +want[0] && +p[1] >= +want[1] : null; }
  if (kind === "excitation") { const ks = excKinds(value); if (!ks.length) return null; const inW = ks.filter((k) => want.includes(k)); return inW.length === ks.length ? true : inW.length ? null : false; }
  if (kind === "aspiration") { const a = aspKind(value); return a ? a === want : null; }
  if (kind === "avr") { const x = vregOf(value); return x != null ? x <= want + 1e-9 : null; }
  return null;
}
// Phán theo mọi nguồn: "met" có nguồn đạt, không nguồn nào trái; "not_met" mọi nguồn đều không đạt; "unclear" nguồn khác nhau hoặc có
// nguồn không đọc được giữa các nguồn không đạt; "none" không nguồn nào ghi.
export function verdictOf(fits) {
  if (!fits.length) return "none";
  if (fits.some((f) => f === true) && !fits.some((f) => f === false)) return "met";
  if (fits.every((f) => f === false)) return "not_met";
  return "unclear";
}
// Cấp cách điện "H" (không ≥): cấp cao hơn cũng đạt (như mọi HSMT ghi "Cấp H" ý là tối thiểu H).
export function wantText(kind, want) {
  if (kind === "governor") return want === "e" ? "điện tử" : "cơ khí";
  if (kind === "insulation") return `cấp ${want.cls}`;
  if (kind === "ip") return `IP${want}`;
  if (kind === "excitation") return want.map((x) => x.toUpperCase()).join(" / ");
  if (kind === "aspiration") return want === "na" ? "hút khí tự nhiên" : "tăng áp";
  if (kind === "avr") return `±${want}%`;
  return "";
}
// Một dòng ứng viên: facts của động cơ (ef) và đầu phát (af, null khi dòng không có đầu phát đọc được) → { score, why[], marks{} }.
// opts.model: khoá / mã động cơ của dòng, opts.own: dòng ([{ supplierId, n }], xem ownHas; điều tốc: tờ hãng đúng mã).
// opts.row: ô của CHÍNH dòng ({ key, value, supplierId, n, line }; ô `vreg` / `freg` / `iso8528` / `gov` của bản ghi dòng, kể cả ô
// `rowOnly` không vào fact model): ổn áp của dòng thắng (vregStateOf, C1), ổn tần chỉ ghi chú (fregNoteOf, C2 / C3 → `info`, không điểm,
// không vào "cần xác nhận" của các mục chấm).
export function scoreRow(wants, ef, af, { model = null, own = [], row = [] } = {}) {
  let score = 0;
  const why = [], ask = [], marks = {}, basis = {}, info = [];
  for (const [kind, want] of Object.entries(wants || {})) {
    if (!(kind in FACT_KEY)) continue;
    const rowV = kind === "avr" ? (row || []).filter((f) => f.key === "vreg") : [];
    const facts = PART[kind] === "engine" ? ef : af;
    if (!facts && !rowV.length) continue;
    let list = (facts || []).filter((f) => f.key === FACT_KEY[kind]), fits = null, gs = null, askText = null, vals = null, vs = null;
    if (kind === "avr") {
      vs = vregStateOf(want, rowV, facts || [], own);
      list = vs.list; askText = vs.ask || null;
      if (vs.src === "row") vals = `${[...new Set(list.map((f) => String(f.value).trim()))].slice(0, 3).join(" / ")} (dòng chào)`;
      else if (vs.vals) vals = vs.vals;
      basis.avr = { src: vs.src, [vs.src]: list.map((f) => ({ supplierId: f.supplierId, n: f.n, line: f.line, value: f.value })) };
    }
    // Điều tốc (dieu-toc-doc-dung): Perkins tuỳ chọn, tờ hãng đúng mã, NCC ghi cả hai kiểu, ngoại lệ tường minh, hệ nhiên liệu (govStateOf).
    if (kind === "governor") {
      gs = govStateOf(facts, { model, own });
      list = gs.list.map((g) => g.f);
      const src = (f) => `${f.supplierId} [${f.n}]`;
      if (gs.state === "m-opt-e") { fits = [want === "m" ? true : null]; vals = `cơ khí, tuỳ chọn điện tử (tờ hãng ${src(gs.maker)})`; askText = `${LABEL[kind]} (điện tử là tuỳ chọn, xác nhận khi đặt hàng)`; }
      else if (gs.state === "sheet") { fits = gs.ownOther ? [null] : [gs.kind === want]; vals = `${wantText(kind, gs.kind)} (tờ hãng ${src(gs.sheet)})`; askText = `${LABEL[kind]} (NCC của dòng ghi khác tờ hãng)`; }
      else if (gs.state === "row") { fits = [gs.kind === want]; vals = `${wantText(kind, gs.kind)} (dòng chào ${src(gs.rows[0])})`; }
      else if (gs.state === "both") { fits = [null]; askText = `${LABEL[kind]} (NCC ghi cả hai kiểu)`; }
      else if (gs.state === "conflict" && gs.fuel) fits = [null];
      else if (gs.fuel) { fits = [want === "e"]; vals = wantText(kind, "e"); }
      else fits = gs.list.map((g) => (g.kind ? g.kind === want : null));
      if (gs.state === "row") basis[kind] = { row: gs.rows.map((f) => ({ supplierId: f.supplierId, n: f.n, line: f.line })), both: gs.both };
      if (gs.state === "sheet" || gs.state === "m-opt-e") basis[kind] = { sheet: [gs.sheet || gs.maker].map((f) => ({ supplierId: f.supplierId, n: f.n, line: f.line })), ...(gs.others ? { others: gs.others } : {}) };
    }
    const v = vs ? vs.verdict : verdictOf(fits || list.map((f) => fitOf(kind, want, f.value)));
    marks[kind] = v;
    if (gs?.state === "e" && gs.fuel) basis[kind] = { fuel: gs.fuel.map((f) => ({ supplierId: f.supplierId, n: f.n, line: f.line, value: f.value })) };
    vals ||= [...new Set(list.map((f) => String(f.value).trim()))].slice(0, 3).join(" / ");
    if (v === "met") { score += POINTS[kind]; why.push(`${LABEL[kind]} ${vals} đạt HSMT ${wantText(kind, want)}`); }
    else if (v === "not_met") { score += FAIL; why.push(`${LABEL[kind]} ${vals}, HSMT yêu cầu ${wantText(kind, want)}`); }
    else ask.push(v === "none" ? LABEL[kind] : askText || `${LABEL[kind]} (nguồn ghi khác nhau)`);
  }
  if (ask.length) why.push(`cần xác nhận: ${ask.join(", ")}`);
  if (wants?.freg != null) info.push(fregNoteOf(wants.freg, row || [], ef || []));
  return { score, why, marks, ...(Object.keys(basis).length ? { basis } : {}), ...(info.length ? { info } : {}) };
}
