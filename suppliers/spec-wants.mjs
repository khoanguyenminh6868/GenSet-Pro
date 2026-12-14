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
    out.push({ f, kind: x?.kind || (govBoth(f.value) ? "both" : govKind(f.value)), ...(x ? { exception: x } : {}) });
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
// Trạng thái điều tốc của một động cơ theo mọi fact của ĐÚNG mã (facts: fact động cơ của modelFacts). Thứ tự luật ở MỘT chỗ:
//   both     một NCC ghi cả hai kiểu (một ô hai chữ, hay hai dòng / hai trang của cùng NCC trái nhau; nhóm G5): "cần xác nhận", không mâu thuẫn;
//   conflict các NCC ghi khác nhau, hoặc chỉ có ô cơ khí mà hệ nhiên liệu của mã là common rail / EUI / EUP: "chưa rõ";
//   e / m    mọi ô đọc được một kiểu;
//   e + fuel không ô điều tốc nào (trừ ô chữ hệ nhiên liệu) mà hệ nhiên liệu của mã là common rail / EUI / EUP, không nguồn hệ nhiên liệu
//            nào ghi bơm cơ: điện tử như ô ghi điện tử; căn cứ ở `fuel` (dữ liệu kiểm, không in "suy ra" lên màn hình — Khoa 14/12/2026);
//   none     không ô nào.
// CHƯA duyệt (thêm khi Khoa duyệt, ĐẦU hàm, trước "both"; bước chấm vẫn giữ luật makerSheetChecks "NCC của chính cấu hình ghi kiểu kia
// thì không theo tờ hãng" → khi đó rơi về "both" / "conflict" như nay): tờ hãng đúng mã khi các NCC trái nhau (G2: fact `sheet` một kiểu →
// trạng thái "e" / "m" + `sheet`), Perkins 1103A / 1104A "cơ khí, tuỳ chọn điện tử" (G1: danh sách tường minh câu tờ hãng → trạng thái
// "m-opt-e": HSMT cơ khí đạt, điện tử "cần xác nhận"). Mỗi trạng thái mới chỉ cần thêm một nhánh ở scoreRow và govChecks.
export function govStateOf(facts) {
  const list = govRead(facts), kinds = list.filter((g) => g.kind), bySup = new Map();
  for (const g of kinds) { const s = bySup.get(g.f.supplierId) || new Set(); for (const k of g.kind === "both" ? ["e", "m"] : [g.kind]) s.add(k); bySup.set(g.f.supplierId, s); }
  const both = [...bySup].filter(([, s]) => s.size > 1).map(([id]) => id);
  if (both.length) return { state: "both", both, list };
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
  const L = linesOf(text).filter((l) => !SKIP_ALL.test(l)), got = { governor: [], insulation: [], ip: [], excitation: [], aspiration: [], avr: [] };
  for (const l of L) {
    if (/đi[ềe]u\s*t[ốo]c|governor/i.test(l)) got.governor.push(govWantOf(l));
    if (/c[áa]ch\s*đi[ệe]n|insulat/i.test(l)) got.insulation.push(insWantOf(l));
    if (/\bIP\s?\d\d\b/i.test(l) && !NOT_ALT_IP.test(l)) got.ip.push(ipWantOf(l));
    if (/k[íi]ch\s*t[ừu]|k[íi]ch\s*th[íi]ch|excit|\bPMG\b|\bAREP\b/i.test(l)) got.excitation.push(excWantOf(l));
    if (/n[ạa]p\s*kh[íi]|h[úu]t\s*kh[íi]|t[ăa]ng\s*[áa]p|turbo|aspirat/i.test(l)) got.aspiration.push(aspWantOf(l));
    if (/đi[ệe]n\s*[áa]p|voltage\s*regulat|\bAVR\b/i.test(l) && /±/.test(l)) got.avr.push(avrWantOf(l));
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
// (mục, yêu cầu, giá trị nguồn) → true đạt, false không đạt, null không đọc được.
export function fitOf(kind, want, value) {
  if (kind === "governor") { const g = govKind(value); return g ? g === want : null; }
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
export function scoreRow(wants, ef, af) {
  let score = 0;
  const why = [], ask = [], marks = {}, basis = {};
  for (const [kind, want] of Object.entries(wants || {})) {
    if (!(kind in FACT_KEY)) continue;
    const facts = PART[kind] === "engine" ? ef : af;
    if (!facts) continue;
    let list = facts.filter((f) => f.key === FACT_KEY[kind]), fits = null, gs = null;
    // Điều tốc (dieu-toc-doc-dung): ngoại lệ tường minh, NCC ghi cả hai kiểu, hệ nhiên liệu common rail / EUI / EUP (govStateOf).
    if (kind === "governor") {
      gs = govStateOf(facts);
      list = gs.list.map((g) => g.f);
      fits = gs.state === "both" || (gs.state === "conflict" && gs.fuel) ? null : gs.fuel ? [want === "e"] : gs.list.map((g) => (g.kind ? g.kind === want : null));
    }
    const v = gs?.state === "both" ? "both" : fits === null && gs ? "unclear" : verdictOf(fits || list.map((f) => fitOf(kind, want, f.value)));
    marks[kind] = v === "both" ? "unclear" : v;
    if (gs?.state === "e" && gs.fuel) basis[kind] = { fuel: gs.fuel.map((f) => ({ supplierId: f.supplierId, n: f.n, line: f.line, value: f.value })) };
    const vals = gs?.fuel && gs.state === "e" ? wantText(kind, "e") : [...new Set(list.map((f) => String(f.value).trim()))].slice(0, 3).join(" / ");
    if (v === "met") { score += POINTS[kind]; why.push(`${LABEL[kind]} ${vals} đạt HSMT ${wantText(kind, want)}`); }
    else if (v === "not_met") { score += FAIL; why.push(`${LABEL[kind]} ${vals}, HSMT yêu cầu ${wantText(kind, want)}`); }
    else ask.push(v === "none" ? LABEL[kind] : v === "both" ? `${LABEL[kind]} (NCC ghi cả hai kiểu)` : `${LABEL[kind]} (nguồn ghi khác nhau)`);
  }
  if (ask.length) why.push(`cần xác nhận: ${ask.join(", ")}`);
  return { score, why, marks, ...(Object.keys(basis).length ? { basis } : {}) };
}
