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

// ---------- Yêu cầu HSMT ----------
export function govWantOf(l) { const el = /đi[ệe]n\s*t[ửu]|electr|\bECU\b/i, me = /c[ơo]\s*kh[íi]|mechan/i; return el.test(l) && !me.test(l) ? "e" : me.test(l) && !el.test(l) ? "m" : null; }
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
const govKind = (v) => { const t = String(v || ""), ve = /electr|\bECU\b|\bGAC\b|电子|电喷|电控/i, vm = /mechan|机械/i; return ve.test(t) && !vm.test(t) ? "e" : vm.test(t) && !ve.test(t) ? "m" : null; };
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
  const why = [], ask = [], marks = {};
  for (const [kind, want] of Object.entries(wants || {})) {
    if (!(kind in FACT_KEY)) continue;
    const facts = PART[kind] === "engine" ? ef : af;
    if (!facts) continue;
    const list = facts.filter((f) => f.key === FACT_KEY[kind]);
    const v = verdictOf(list.map((f) => fitOf(kind, want, f.value)));
    marks[kind] = v;
    const vals = [...new Set(list.map((f) => String(f.value).trim()))].slice(0, 3).join(" / ");
    if (v === "met") { score += POINTS[kind]; why.push(`${LABEL[kind]} ${vals} đạt HSMT ${wantText(kind, want)}`); }
    else if (v === "not_met") { score += FAIL; why.push(`${LABEL[kind]} ${vals}, HSMT yêu cầu ${wantText(kind, want)}`); }
    else ask.push(v === "none" ? LABEL[kind] : `${LABEL[kind]} (nguồn ghi khác nhau)`);
  }
  if (ask.length) why.push(`cần xác nhận: ${ask.join(", ")}`);
  return { score, why, marks };
}
