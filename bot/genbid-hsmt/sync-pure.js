// The pure parts of genbid-sync.js (T5, 2026-11-13): moved out of it unchanged so they can be tested in CI
// (bot/test/*.test.mjs) without a browser, Tesseract or the network. genbid-sync.js requires them back under the same names.
// What is here only computes from its arguments; the exceptions read or write files they are given: checkResult and
// checkSupplier read the request folder (dir), specsFinish writes a temporary folder of its own; histConfigOf stamps "at".
// Copy this file to C:\Projects\GenSet Pro\genbid-hsmt\ together with genbid-sync.js (one needs the other).
"use strict";
const fs = require("fs");
const path = require("path");
const os = require("os");
const now = () => new Date().toISOString();
const readJson = (f, d) => { try { return JSON.parse(fs.readFileSync(f, "utf8").replace(/^\uFEFF/, "")); } catch { return d; } };

async function sig(o) {
  const s = [o.bidCloseDate, o.bidOpenDate, o.notifyVersion, o.estimatedPrice, o.bidName, o.investorName, o.procuringEntityName, o.location, String(o.isInternet).toLowerCase()].map((v) => v ?? "").join("|") + (o.status === "cancelled" ? "|cancelled" : "");
  const b = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
  return [...b].map((x) => x.toString(16).padStart(2, "0")).join("").slice(0, 12);
}
// Giấy phép kinh doanh (also "Giấy chứng nhận đăng ký doanh nghiệp / kinh doanh", GPKD, ĐKKD) in an HSDT (Khoa,
// 2026-11-16): Đối chiếu does not read it, only notes that the file is there. Matched on the file name without marks.
const GPKD_NAME = /giay[\s_.-]*phep[\s_.-]*kinh[\s_.-]*doanh|(^|[^a-z])(gpkd|dkkd)([^a-z]|$)|dang[\s_.-]*ky[\s_.-]*(kinh[\s_.-]*doanh|doanh[\s_.-]*nghiep)/;
const isGpkd = (name) => GPKD_NAME.test(String(name || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[đĐ]/g, "d").toLowerCase());
const isDecisionFile = (name) => {
  const nm = String(name || "").normalize("NFC");
  if (/y(ê|e)u\s*c(ầ|a)u\s*(v(ề|e)\s*)?k(ỹ|y|i)?\s*thu(ậ|a)t|(^|[^a-z])yckt([^a-z]|$)|ch(ư|u)?(ơ|o|ô)ng[\s_.-]*(v|5)(?![ivx\d])/i.test(nm) && !/^[\d\s._-]*(q(đ|d)|quy(ế|e)t[\s_]*(đ|d)(ị|i)nh|quyetdinh)/i.test(nm)) return false;
  return /^[\d\s._-]*(q(đ|d)|quy(ế|e)t[\s_]*(đ|d)(ị|i)nh|quyetdinh|ph(ê|e)[\s_]*duy(ệ|e)t)|(q(đ|d)|quy(ế|e)t[\s_]*(đ|d)(ị|i)nh)[\s_.-]*(p(đ|d)|ph(ê|e)[\s_]*duy(ệ|e)t)/i.test(nm);
};
const HIST_PREFIX = "egpportalcontractorselectionv2_WAR_egpportalcontractorselectionv2";
const has = (v) => v && v !== "undefined";
// muasamcong's search matches the words loosely ("phát thải ... Nhà máy Điện", turbine generators of power plants):
// keep only tenders whose name is about a generator set.
const GENSET_RE = /m[áa]y\s*ph[áa]t\s*(đi[ệe]n|[dđ]i[eê][sz][eê][ln]|dự\s*phòng)|m[áa]y\s*ph[áa]t[^,;:]{0,30}\d+\s*k[vV]?[aA]\b|\bgenset\b|\bmp[đd]\b/i;
// A power plant's own generator (turbine, "tổ máy số 2", thuỷ điện / nhiệt điện) is not a generator set, unless the name
// says standby, diesel or kVA.
// "Tổ máy phát điện số 2, 4 … Nhiệt điện Phả Lại" (IB2600609524, Khoa 07/12/2026) is a plant unit too, but only when the
// name says nhiệt / thủy điện: "ắc quy cho tổ máy phát điện số 1 Kawasaki tòa nhà" (IB2400248942) is a building's set.
const PLANT_RE = /tua\s*bin|turbine|tổ\s*máy\s*(số\s*)?[HS]?\d|tổ\s*máy\s*phát\s*điện\s*số\s*[HS]?\d(?=.*(?:nhiệt|thủy|thuỷ)\s*điện)|(?:nhiệt|thủy|thuỷ)\s*điện.*tổ\s*máy\s*phát\s*điện\s*số\s*[HS]?\d|nhà\s*máy\s*(thủy|thuỷ|nhiệt)\s*điện/i, SET_RE = /dự\s*phòng|[dđ]i[eê][sz][eê][ln]|\d\s*kva\b/i;
// Tender-name rule, the same as isGensetName in web/bidprice.js and isGeneratorTender in server/src/muasamcong.ts (keep the
// three alike; bot/test/sync-rules.test.mjs compares them on one list). "MPĐ" alone is a set (JS \b does not see Đ as a
// letter, hence the lookarounds); wind / solar generators are not, unless the name also says diesel, standby or kVA.
const MPD_RE = /(?<!\p{L})mp[đd](?!\p{L})/iu;
// Narrow on purpose: the renewable word must touch the generator, so a mixed package that also buys a set stays in.
const RENEW_RE = /máy\s*phát\s*(?:điện\s*)?(?:gió|mặt\s*trời|năng\s*lượng)|phát\s*điện\s*(?:gió|mặt\s*trời|năng\s*lượng)|điện\s*gió|năng\s*lượng\s*gió|tua\s*-?\s*bin\s*gió|pin\s*(?:năng\s*lượng\s*)?mặt\s*trời|quang\s*điện|\bsolar\b|\bwind\b/i;
// "Máy nổ phát điện" is a set, and so is "máy phát" followed by its fuel or its power in kW (Khoa, 2026-11-26: only
// names about a set, not the many "máy phát" parts and repairs of power plants, nor radio / signal transmitters).
const ENGINE_SET_RE = /m[áa]y\s*n[ổo]\s*ph[áa]t\s*đi[ệe]n|m[áa]y\s*ph[áa]t(?!\s*(?:thanh|hình|sóng|xung|tín|tia|số|fm(?![a-z])|truyền|vô\s*tuyến))(?:\s*(?:xăng|dầu(?!\s*(?:nhớt|bôi)))|[^,;:]{0,30}?(?:chạy\s*(?:xăng|dầu)|\d\s*kw(?![a-z])))/i;
// What the name leaves out is not bought: "(Không bao gồm thiết bị Trạm biến áp và Máy phát điện)" (IB2600617248, Khoa
// 07/12/2026). The clause runs to the next ")", ";" or the end; the rest of the name is read as usual.
const NOT_INCL_RE = /(?:không\s*(?:bao\s*)?gồm|ngoại\s*trừ)[^();]*/giu;
const isGenset = (c) => { const n = String([].concat(c.bidName || c.pname || "")[0]).normalize("NFC").replace(NOT_INCL_RE, ""); return (GENSET_RE.test(n) || MPD_RE.test(n) || ENGINE_SET_RE.test(n)) &&(!PLANT_RE.test(n) || SET_RE.test(n)) && (!RENEW_RE.test(n) || SET_RE.test(n)); };
// A date the portal wrote wrong is null, not a RangeError that stops the whole run.
const vnTime = (s) => { const d = s ? new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(s) ? s : s + "+07:00") : null; return d && !isNaN(d) ? d.toISOString() : null; };
function histUrl(t) {
  const kq = has(t.inputResultId), P = HIST_PREFIX;
  const q = { p_p_id: P, p_p_lifecycle: 0, p_p_state: "normal", p_p_mode: "view", [`_${P}_render`]: "detail-v2", type: "es-notify-contractor", stepCode: kq ? "notify-contractor-step-4-kqlcnt" : "notify-contractor-step-2-kqmt",
    id: t.id, notifyId: t.notifyId || t.id, inputResultId: kq ? t.inputResultId : "undefined", bidOpenId: t.bidOpenId, techReqId: "undefined", bidPreNotifyResultId: "undefined", bidPreOpenId: "undefined",
    processApply: t.processApply, bidMode: t.bidMode, notifyNo: t.notifyNo, planNo: t.planNo, pno: "undefined", step: kq ? "kqlcnt" : "kqmt", isInternet: t.isInternet ? 1 : 0, caseKHKQ: "undefined", bidForm: t.bidForm };
  return "https://muasamcong.mof.gov.vn/web/guest/contractor-selection?" + Object.entries(q).map(([k, v]) => `${k}=${encodeURIComponent(v ?? "undefined")}`).join("&");
}
// The tender as the search lists it (one row of listResultSearch), in the shape the web reads.
function histTender(t) {
  const sum = (v) => { const a = [].concat(v ?? []).map(Number).filter((x) => !isNaN(x)); return a.length ? a.reduce((x, y) => x + y, 0) : null; };
  return {
    notifyNo: t.notifyNo, bidName: String([].concat(t.bidName || t.pname || "")[0]).replace(/\s+/g, " ").trim(), investorName: t.investorName || "",
    investorCode: String(t.investorCode || "").replace(/^vn/i, ""), procuringEntityName: t.procuringEntityName || "",
    location: (t.locations || []).map((l) => l.provName).filter(Boolean).filter((x, i, a) => a.indexOf(x) === i).join(", "),
    bidForm: t.bidForm || "", field: [].concat(t.investField || t.bidField || [])[0] || "", isInternet: !!t.isInternet, isDomestic: t.isDomestic ?? null,
    publicDate: vnTime(t.publicDate), bidCloseDate: vnTime(t.bidCloseDate), openedAt: vnTime(t.bidRealityOpenDate), resultAt: vnTime(t.publicDateKqlcnt),
    estimatedPrice: sum(t.bidPrice), status: t.statusForNotify || "", stepCode: t.stepCode || "", numBidderJoin: t.numBidderJoin ?? null,
    winners: [].concat(t.winningContractorName || t.contractorName || []).filter(Boolean), winnerTax: [].concat(t.winningCode || []).map((c) => String(c).replace(/^vn/i, "")),
    winningPrice: sum(t.bidWinningPrice),
  };
}
// winningPrice of the search list adds the winning price of every contractor row of the tender; a contractor listed several times
// triples it (IB2200019427: 7,39 tỷ = 3 × 2,46 tỷ, giá gói 2,5 tỷ; rà soát 18/11/2026). The result page's own winners are the
// check: a list figure above every winning price of the lots added together (a joint venture's members each carry the lot's
// price, so this sum is already the most the tender can have) is not true, and nothing says which figure is: null, not a guess.
// Any winner of the result page without a price leaves the list figure as it is (nothing to check it by).
function histWinningPrice(listPrice, lots) {
  const p = Number(listPrice);
  if (!(p > 0)) return listPrice ?? null;
  let top = 0;
  for (const l of lots || []) for (const b of (l.bidders || []).filter((x) => x.won)) {
    if (!(Number(b.winPrice) > 0)) return listPrice;
    top += Number(b.winPrice);
  }
  return top > 0 && p > top * 1.005 ? null : listPrice;
}
const POWER_RE = /(\d+(?:[.,]\d+)?)\s*(kva|kw|mva)\b/gi;
// Also "Công suất liên tục (kW/kVA) ≥ 100/125": the unit pair before the value pair.
const POWER_PAIR_RE = /\(\s*kw\s*\/\s*kva\s*\)[^\d\n]{0,12}(\d+(?:[.,]\d+)?)\s*\/\s*(\d+(?:[.,]\d+)?)/gi;
const histNum = (x) => Number(x.replace(/\.(?=\d{3}\b)/, "").replace(",", "."));
// The figure after "±" / "+/-" is a tolerance, not a power ("12.5 ±0.5 KVA" was read as 0,5 kVA in 37 past tenders;
// rà soát 17/11/2026): dropped before reading, as noTolerance of suppliers/config-bot.mjs and capacityOf of the web do.
const noTolerance = (s) => String(s || "").replace(/(?:±|\+\s*\/\s*-)\s*\d+(?:[.,]\d+)?/g, "");
const histPower = (s0, s = noTolerance(s0)) => [...[...String(s || "").matchAll(POWER_RE)].map((m) => ({ v: histNum(m[1]), u: m[2].toLowerCase() === "mva" ? "MVA" : m[2].toLowerCase() === "kw" ? "kW" : "kVA" })),
  ...[...String(s || "").matchAll(POWER_PAIR_RE)].map((m) => ({ v: histNum(m[2]), u: "kVA" }))].filter((p) => p.v > 0);
function histNeedsConfig(d) {
  // Read before OCR existed and found only a scan: read again.
  if (d.config && (d.config.kvas?.length || !/bản scan/.test(d.config.src || ""))) return false;
  const multi = (d.lots || []).length > 1;
  return (d.lots || []).some((l) => !histPower(l.lotName).length && (multi || !histPower(d.bidName).length) && !(l.goods || []).some((g) => histPower([g.name, g.code, g.desc].join(" ")).length));
}
// Lines of an HSMT that describe the equipment: power, engine, alternator, makes, controller, ATS, quantities.
// The lines kept for bidhist config.text, within CONFIG_TEXT_MAX characters: the ones that decide a comparison first
// (make, origin, quantity, power, scope), then the rest in order. 2026-11-06 audit: at 3,000 characters in order, 803 of
// 1,250 past tenders were cut before their origin / scope lines.
const CONFIG_TEXT_MAX = 6000;
const CONFIG_KEY = /h[ãa]ng|xu[ấa]t\s*x[ứu]|origin|\bATS\b|c[áa]ch\s*[âa]m|b[ồo]n|đ[ồo]ng\s*b[ộo]|s[ốo]\s*l[ưu][ợo]ng|li[êe]n\s*t[ụu]c|d[ựu]\s*ph[òo]ng|prime|standby|c[ôo]ng\s*su[ấa]t|bi[ếe]n\s*[áa]p|l[ắa]p\s*đ[ặa]t|\bc[áa]p\b|trung\s*qu[ốo]c|\bG7\b|nh[ậa]p\s*kh[ẩa]u|model|nh[ãa]n\s*hi[ệe]u/i;
// Dòng nêu số pha (pha-soat 24/11/2026): `want` không có "pha" nên dòng "Số pha: 3 pha 4 dây" bị bỏ. Chọn tối đa CONFIG_PHA_LINES dòng
// nêu rõ số pha của tổ máy (dòng ATS / tủ / aptomat / bảo vệ… xếp sau, dòng dài chỉ giữ mệnh đề có pha), xếp SAU nhóm CONFIG_KEY, trước phần còn lại.
const CONFIG_PHA = /s[ốo]\s*pha\b|\b(?:0?[13]|m[ộo]t|ba)\s*-?\s*pha\b|\b[13]\s*-?\s*phase\b|\b[13]P\s*[-/]\s*\d\s*W\b/i;
const CONFIG_PHA_LINES = 2;
const CONFIG_PHA_AUX = /\bATS\b|\bt[ủu]\b|aptomat|c[ầa]u\s*dao|b[ảa]o\s*v[ệe]|s[ạa]c|[ắa]c\s*quy|bi[ếe]n\s*(?:d[òo]ng|[áa]p)|\bMCCB\b|\bACB\b|ch[ốo]ng\s*s[ée]t|c[áa]p\b|đo\s|m[ấa]t\s*pha|l[ệe]ch\s*pha/i;
function phaLinesOf(all) {
  const cand = [];
  for (const raw of all) {
    if (!raw || raw.length <= 4 || raw.length >= 400 || !CONFIG_PHA.test(raw)) continue;
    let l = raw;
    if (l.length > 160) l = l.split(/;|\.\s+/).find((p) => CONFIG_PHA.test(p))?.trim() || l;
    const score = (CONFIG_PHA_AUX.test(l) ? 100 : 0) - (/s[ốo]\s*pha/i.test(l) ? 10 : 0) - (/m[áa]y|đ[ầa]u\s*ph[áa]t/i.test(l) ? 5 : 0) + l.length / 1000;
    cand.push({ raw, l, score });
  }
  return cand.sort((a, b) => a.score - b.score).slice(0, CONFIG_PHA_LINES);
}
function configText(lines, max = CONFIG_TEXT_MAX, phaseSource = []) {
  const uniq = lines.filter((l, i, a) => l && a.indexOf(l) === i), key = uniq.filter((l) => CONFIG_KEY.test(l));
  const phase = phaLinesOf(phaseSource.filter((l, i, a) => l && a.indexOf(l) === i));
  const extra = phase.filter((p) => !key.includes(p.raw)).map((p) => p.l).filter((l, i, a) => !key.includes(l) && a.indexOf(l) === i);
  const used = new Set(phase.map((p) => p.raw));
  const rest = uniq.filter((l) => !CONFIG_KEY.test(l) && !used.has(l));
  const out = []; let size = 0;
  for (const l of [...key, ...extra, ...rest]) { if (size + l.length + 1 > max) continue; out.push(l); size += l.length + 1; }
  return out.join("\n");
}
// The sets of an analysis as figures (specs / Phân tích "generatorSets"), kept as they are when each is an object.
const setsOf = (v) => (Array.isArray(v) ? v.filter((s) => s && typeof s === "object").map((s) => ({ qty: Number(s.qty) > 0 ? Number(s.qty) : null, primeKva: Number(s.primeKva) > 0 ? Number(s.primeKva) : null, standbyKva: Number(s.standbyKva) > 0 ? Number(s.standbyKva) : null,
  primeKw: Number(s.primeKw) > 0 ? Number(s.primeKw) : null, standbyKw: Number(s.standbyKw) > 0 ? Number(s.standbyKw) : null, phases: [1, 3].includes(Number(s.phases)) ? Number(s.phases) : null, quote: s.quote ? String(s.quote).slice(0, 300) : null })).slice(0, 8) : []);
function histConfigOf(text, src) {
  text = String(text || "").normalize("NFC");
  const kvas = histPower(text).filter((p, i, a) => a.findIndex((q) => q.v === p.v && q.u === p.u) === i).slice(0, 20);
  const want = /kva|kw\b|công suất|động cơ|engine|đầu phát|alternator|bộ điều khiển|controller|ats|xuất xứ|hãng sản xuất|model|tần số|điện áp|vòng tua|nhiên liệu|số lượng/i;
  const all = text.split(/\r?\n/).map((l) => l.replace(/\s+/g, " ").trim());
  const lines = all.filter((l) => l.length > 4 && l.length < 400 && want.test(l));
  return { kvas, text: configText(lines, CONFIG_TEXT_MAX, all), src, at: now() };
}
// LUẬT SO config của một gói (soát #1497 lần 4, 12/12/2026) — cùng luật ở hai hàm dưới:
//  1. Nguồn THẤY công suất (kvas) thắng nguồn không thấy; cùng thấy thì nguồn đứng trước trong cands.
//  2. Cùng không thấy công suất: lấy bản NHIỀU CHỮ NHẤT (chữ trim); bằng nhau thì nguồn đứng trước. Toàn rỗng chữ → null.
//  3. Ghi lên bidhist (histConfigKeep): config mới RỖNG chữ không đè config có chữ; bản cũ thấy công suất mà bản mới không thì giữ cũ;
//     bản mới ngắn hơn QUÁ NỬA bản cũ (cùng không có / cùng có công suất) thì giữ cũ. Trừ force (--key: chủ ý đọc lại): bản mới có chữ đè,
//     nhưng bản rỗng chữ vẫn không đè. Bản mới thấy công suất mà cũ không thì luôn thắng.
const cfgLen = (c) => String(c?.text || "").trim().length;
const histPickConfig = (cands) => {
  const list = (cands || []).filter(Boolean);
  const power = list.find((c) => c.kvas && c.kvas.length);
  if (power) return power;
  return list.reduce((best, c) => (cfgLen(c) > (best ? cfgLen(best) : 0) ? c : best), null);
};
function histConfigKeep(old, cfg, { force = false } = {}) {
  if (!cfgLen(old)) return cfg;
  if (!cfgLen(cfg)) return old;
  const po = !!(old.kvas && old.kvas.length), pn = !!(cfg.kvas && cfg.kvas.length);
  if (pn && !po) return cfg;
  if (force) return cfg;
  if (po && !pn) return old;
  return cfgLen(cfg) * 2 < cfgLen(old) ? old : cfg;
}
// Dừng cả cây tiến trình của MỘT lần chạy (Windows: taskkill /T /F theo pid của chính lần chạy đó, không theo tên → không đụng Sync hay
// egp-edoc-agent; nơi khác: giết tiến trình). run(lệnh, đối số), killOne() tiêm vào để test.
function killTreeOf({ pid, isWin, run, killOne }) {
  if (isWin && pid) run("taskkill", ["/pid", String(pid), "/T", "/F"]); else killOne();
}
// Nguồn của config đọc từ tệp: CHỈ tệp đã cho chữ (tệp bỏ qua / quá lớn / scan không đọc được không được nêu như nguồn). texts cùng thứ tự got.
function histFileSrc(got, texts) {
  const names = (got || []).filter((_, i) => String(texts?.[i] || "").trim());
  const all = (texts || []).join("\n");
  return names.length ? `tệp HSMT: ${names.join(", ")}` + (all.trim().length < 200 ? " (bản scan, không đọc được chữ)" : "")
    : `tệp HSMT: ${(got || []).join(", ")} (không đọc được chữ)`;
}
const histTbmtUrl = (u) => { const x = new URL(u); for (const [k, v] of Object.entries({ stepCode: "notify-contractor-step-1-tbmt", step: "tbmt", inputResultId: "undefined", bidOpenId: "undefined" })) x.searchParams.set(k, v); return x.toString(); };
const CFG_FILE_RE = /ch(ư|u)(ơ|o)ng[\s_.]*(v|5)(?![ivx\d])|y(ê|e)u\s*c(ầ|a)u\s*(v(ề|e)\s*)?k(ỹ|y)\s*thu(ậ|a)t|yeucau.*kythuat|ph(ạ|a)m\s*vi\s*cung\s*c(ấ|a)p|e-?hsmt|\bhsmt\b|\brfq\b|th(ô|o)ng\s*s(ố|o)\s*k(ỹ|y)\s*thu(ậ|a)t/i;
const CFG_SKIP_RE = /(^|[^a-z])q(đ|d)([^a-z]|$)|q(đ|d)pd|duy(ệ|e)t|quy(ế|e)t\s*(đ|d)(ị|i)nh|quyetdinh|\bq(đ|d)\b|ti(ê|e)u\s*chu(ẩ|a)n\s*(đ|d)(á|a)nh\s*gi(á|a)|danhgia|ch(ư|u)(ơ|o)ng[\s_.]*(i{1,3}|vii|iv|vi|[1-46-9])(?![ivx\d])|tc(đ|d)g|\bdkct\b|s(ử|u)a\s*(đ|d)(ổ|o)i/i;
// Tệp HSMT để đọc chữ yêu cầu của một gói (history-config và phần bù trong Sync), theo tên tệp. files: [{ name }].
// 1) Tệp nói rõ Chương V / yêu cầu kỹ thuật / HSMT (CFG_FILE_RE): như cũ, tối đa 2, và CHỈ các tệp đó.
// 2) Không có tệp nào như vậy (chào hàng cạnh tranh rút gọn, yêu cầu báo giá; Khoa duyệt 13/12/2026): nhận thêm "Chương III", "YCKT",
//    "HSYC", "Yêu cầu báo giá"…, tối đa 3, tên nói về kỹ thuật trước. Chữ của các tệp này phải qua histWideConfigOf (chỉ phần máy phát
//    điện; soát #1594 N1), vì HSYC / Chương III còn kê máy thi công, máy biến áp, hàng khác.
// So trên tên không dấu, chữ thường, bỏ đuôi tệp, mọi dấu nối (gạch dưới, chấm, gạch nối) thành khoảng trắng.
const cfgNamePlain = (name) => plainVi(String(name).replace(/\.[a-z0-9]{1,5}\s*$/i, "")).replace(/[^a-z0-9]+/g, " ").trim();
const CFG_WIDE_EXT = /\.(pdf|docx?|rtf|xlsx?|txt|zip|rar|7z)\s*$/i;
// Không bao giờ: quyết định, tờ trình, phê duyệt, hợp đồng, kế hoạch, công văn, tài chính, làm rõ, năng lực, báo cáo, biểu mẫu.
const CFG_WIDE_NEVER = /^[\d ]*(qd|ttr?|to trinh|cv|cong van)[a-z]{0,4}( |\d|$)|(^| )qdd?( |$)|(^| )qd ?pd|quyet ?dinh|phe ?duye?t|hop ?dong|khlcnt|(^| )khnt( |$)|ke ?hoach|bcktkt|tai chinh|ke toan|cong van|lam ro|thanh toan|bang gia|kinh nghiem|nang luc|bao hanh|(^| )(pd|tt|ttr|hd|dthd|du thao|duthao|mau|bao cao|bien ban|camscanner|dktc|dkc|dkct|dieu kien)( |\d|$)|bieu ?mau|du an duyet/;
// Tên nói yêu cầu kỹ thuật. "TCKT" trơn (phòng tài chính kế toán), "Phần 2", "KT", "C5", "chỉ dẫn / thiết kế kỹ thuật" không đủ rõ: không nhận.
const CFG_WIDE_TECH = /(yeu ?cau|(^| )yc) (ve )?(mat )?(k[yi] ?thuat|kt( |$))|(tieu ?chuan|thong ?so|quy cach) (ve )?k[yi] ?thuat|(^| )(yckt|tskt|tckthuat)( |\d|$)/;
const CFG_WIDE_CH5 = /(^| )chuong ?0?(v|5)( |$)/; // Chương V mà bước 1 không nhận: "Chương V sửa đổi", "Chuong-V-Tieu-Chuan-KT"
const CFG_WIDE_CH3 = /(^| |\d)ch(uon)?g? ?0?(iii|3)( |$)/;
const CFG_WIDE_DOC = /(^| )(hsyc|hsmcg|e?hsmt|ycbg|yccg|bycb|bycbg|chct)( |\d|$)|ho ?so ?(yeu ?cau|moi ?(thau|chao))|yeu ?cau (bao|chao) ?gia/;
const CFG_WIDE_EVAL = /danh ?gia|(^| )tcdg( |$)/;
const CFG_NAME_GEN = /may (no )?phat|mayphat|(^| )(mpd|mfd?|genset)( |\d|$)/;
// Tên ghi rõ hàng khác mà không có máy phát ("YCKT máy hàn", "YCKT lô 3 điều hòa", "TCKT UPS"), hay phần thi công / thiết kế.
const CFG_NAME_OTHER = /may (han|cat|bien ap|bom|nen|lanh|in|photo|giat|say|tinh|khoan|xuc|dao|dam|tron)( |$)|bien ap|dieu hoa|thang may|(^| )ups( |$)|luu dien|pccc|thi cong|thiet ke|noi that/;
// Bộ E-HSMT đủ chương (có "Phần 2" trơn, Chương V hoặc Chương VII / VIII): Chương III là TIÊU CHUẨN ĐÁNH GIÁ, kê máy thi công của nhà
// thầu (máy hàn 23 kW, IB2400014966), không phải yêu cầu của gói. "Chương VI - Biểu mẫu", "Phần 3 Biểu mẫu" chưa đủ để nói là bộ đủ.
const CFG_FULL_HSMT = /^(\d+ )?phan ?(2|ii)$|(^| )chuong ?0?(vii|viii|7|8)( |$)/;
// 3: tên nói yêu cầu kỹ thuật; 2: Chương III, HSYC, yêu cầu báo giá, tiêu chuẩn đánh giá kỹ thuật; 1: phụ lục, danh mục; 0: không đọc.
function cfgWideRank(name, { fullHsmt = false } = {}) {
  const n = cfgNamePlain(name);
  if (CFG_WIDE_NEVER.test(n) || (CFG_NAME_OTHER.test(n) && !CFG_NAME_GEN.test(n))) return 0;
  const ask = /(^| )yckt( |$)|(yeu ?cau|(^| )yc) (ve )?(mat )?(k[yi] ?thuat|kt( |$))/.test(n) || CFG_WIDE_CH5.test(n); // nói rõ yêu cầu kỹ thuật, dù kèm "tiêu chuẩn đánh giá"
  if (CFG_WIDE_EVAL.test(n) && !ask) return /k[yi] ?thuat|(^| )kt( |$)/.test(n) && !fullHsmt ? 2 : 0;
  if (ask || CFG_WIDE_TECH.test(n) || (CFG_NAME_GEN.test(n) && /k[yi] ?thuat|(^| )(tckt|cdkt|qckt)( |$)|cau ?hinh/.test(n))) return 3;
  if (CFG_WIDE_CH3.test(n)) return fullHsmt ? 0 : 2;
  return CFG_WIDE_DOC.test(n) ? 2 : /phu ?luc|danh ?muc/.test(n) && !/ban ve/.test(n) ? 1 : 0;
}
const cfgFullHsmt = (names) => names.some((x) => { const n = cfgNamePlain(x); return CFG_FULL_HSMT.test(n) || CFG_WIDE_CH5.test(n); });
const cfgStrictName = (name) => { const nm = String(name).normalize("NFC"); return CFG_FILE_RE.test(nm) && !CFG_SKIP_RE.test(nm); };
// hasReq: gói đã có chữ HSMT / Chương V webform (chỉ không thấy công suất): bước 2 chỉ nhận tên nói yêu cầu kỹ thuật (3), không để công suất
// trong Chương III, HSYC, phụ lục thắng Chương V thật.
function histCfgPick(files, { hasReq = false } = {}) {
  const all = files || [], strict = all.filter((x) => cfgStrictName(x.name));
  if (strict.length) return strict.slice(0, 2);
  const fullHsmt = cfgFullHsmt(all.map((x) => x.name)), gen = (x) => (CFG_NAME_GEN.test(cfgNamePlain(x.name)) ? 1 : 0);
  const list = all.map((x) => ({ x, r: CFG_WIDE_EXT.test(x.name) ? cfgWideRank(x.name, { fullHsmt }) : 0 })).filter((y) => y.r >= (hasReq ? 3 : 1)).sort((a, b) => b.r - a.r || gen(b.x) - gen(a.x));
  // Có tệp nói yêu cầu kỹ thuật rồi thì không đọc tiêu chuẩn đánh giá; HSYC, Chương III vẫn đọc.
  const tech = list.some((y) => y.r === 3);
  return list.filter((y) => !(tech && CFG_WIDE_EVAL.test(cfgNamePlain(y.x.name)) && y.r < 3)).slice(0, 3).map((y) => y.x);
}
// Tệp chọn ở bước 2 (tên mở rộng)? pick: kết quả histCfgPick.
const histPickIsWide = (pick) => !!pick?.length && !cfgStrictName(pick[0].name);
// ---------- Phần máy phát điện trong chữ của tệp bước 2 (soát #1594 N1) ----------
// Đi từng dòng: dòng nói máy phát mở phần; dòng mở đầu bằng thiết bị khác, hay máy thi công, đóng phần.
// HIST_GEN_SPAN dòng không nhắc gì tới máy phát thì tạm ngưng; dòng thông số máy phát (HIST_GEN_REOPEN) mở lại, phần đã đóng thì không.
const HIST_GEN = /may\s*(no\s*)?phat(?!\s*(song|thanh|hinh|nhac|so))|\bmay\s*no\b(?=.{0,40}(phat\s*dien|kva))|\b(to|bo|cum|thiet\s*bi)\s*phat\s*dien\b(?!\s*gio\b|.{0,25}(mat\s*troi|nang\s*luong|suc\s*gio|thuy\s*dien))|\bgenerating\s*sets?\b|\bmpd\b|\bmfd\b|\bto\s*may\b|\bgenset\b|generator/g;
// Không đóng phần máy phát: cảm biến áp suất, máy đảm bảo, máy cắt của ATS ("loại 3 vị trí", không khí), đèn báo, vỏ container của tổ máy.
// Điện mặt trời / gió là hàng khác (soát #1594 T1); "ánh nắng mặt trời", "bức xạ mặt trời" ở vỏ che thì không.
const HIST_OTHER = /(?<!\b(anh|nang|xa|nhiet)\s*)\bmat\s*troi\b|\bkwp\b|\b(suc|dien|nang\s*luong|tua\s*bin|turbine?)\s*gio\b|\bmay\s*(han|cat(?!\s*(loai|mach|khong\s*khi|chan\s*khong|dau\s*cuc|acb|mccb|may\b))|uon|dam(?!\s*bao)|tron|bom|nen|ep|khoan|dao(?!\s*dien)|xuc|ui|lu|cau|mai|tien|phay|bao(?!\s*(gom|ve|hanh|duong|tri|dam))|in|photo|lanh|giat|say|bien\s*ap|cua|nang|chieu|hut|thoi|xay|van\s*thang|thi\s*cong|dieu\s*hoa)\b|(?<!\bcam\s*)\bbien\s*(ap|the)\b(?!\s*(dong|tu))|\btram\s*bien\b|\b(tba|mba|mbt)\b|\bdieu\s*hoa\b(?!\s*(dong|khong khi vao))|\bthang\s*may\b|\bups\b|\b(bo\s*)?luu\s*dien\b|\bload\s*bank\b|\bbong\s*den\b|\bden\s*(duong|cao\s*ap)\b|\bcan\s*(cau|truc)\b|\bo\s*to\b|(?<!\b(vo|trong|dang|kieu|bang)\s*)\bcontainer\b/g;
const HIST_GEN_PART = /\bdong\s*co\b|\bdau\s*phat\b|\bprime\b|\bstandby\b|\bbo\s*dieu\s*khien\b|\bbang\s*dieu\s*khien\b|\bnhien\s*lieu\b|\bkich\s*tu\b|\b(cach|giam|chong)\s*am\b|\bcong\s*suat\s*(lien\s*tuc|du\s*phong|dinh\s*muc|toi\s*da)|\bvong\s*(tua|quay|\/\s*phut)|\b(prp|esp)\b|^\W*(\d+\W+)?cong\s*suat\b.*\d\s*kva/;
const HIST_GEN_REOPEN = /\bdau\s*phat\b|\bprime\b|\bstandby\b|\b(prp|esp)\b|\bkich\s*tu\b|\bcong\s*suat\s*(lien\s*tuc|du\s*phong|dinh\s*muc|toi\s*da)|^\W*(\d+\W+)?cong\s*suat\b.*\d\s*kva/;
// Thiết bị phụ nằm trong / cạnh phần máy phát (soát #1594 R1): không đóng phần, nhưng số đứng sau không phải công suất tổ máy.
const HIST_AUX = /\bmo\s*to\b|\bmotor\b|\bmortor\b|\btan\s*nhiet\b|\bracks?\b|(?<!\bkhong\s*)\bquat\b|\bchieu\s*sang\b|\bcamera\b|\bthong\s*gio\b|\b(may\s*)?bom\s*(nhien\s*lieu|dau|nuoc|tay|chim)\b|\btu\s*dien\b|\bmay\s*tinh\b|\bpa\s*lang\b|\b(bo|may)\s*sac\b|\bbo\s*say\b|\bdien\s*tro\b|\btieu\s*(hao|thu)\s*nhien\s*lieu\b|\bo\s*tai\b|\bcong\s*suat\s*tieu\s*thu\b/g;
// Công suất của tải, không phải của máy (soát #1594 T3). Xét trên chữ CÓ dấu: bỏ dấu thì "công suất tại 1500 vòng/phút" trùng "công suất tải".
const HIST_LOAD = /(?<!\p{L})công\s*[sx]uất\s*(?:(?:của|các|cho)\s*)*(?:phụ\s*)?tải(?!\p{L})(?!\s*(?:liên\s*tục|dự\s*phòng|định\s*mức|tối\s*đa))/giu, HIST_LOAD_ALONE = /(?<!\p{L})phụ\s*tải(?!\p{L})/giu;
// Nhãn công suất của tổ máy: số trên dòng có nhãn (hay ngay dòng sau nhãn) là công suất chính.
const HIST_LABEL = /\bcong\s*[sx]uat\b|\bprime\b|\bstandby\b|\b(prp|esp)\b|\bpower\b|\brating\b|\boutput\b|\bdau\s*ra\b|\bpmax\b/, HIST_LABEL_MAIN = /\bcong\s*[sx]uat\s*(ra\s*tai\s*|phat\s*dien\s*|dau\s*ra\s*)?(lien\s*tuc|du\s*phong|dinh\s*muc|toi\s*da)|\bprime\b|\bstandby\b|\b(prp|esp)\b/g;
const HIST_RPM = /\d{3,4}\s*(vong|v\s*\/\s*p|rpm|r\/min)/; // "≥ 11 kW ở 1500 vòng/phút": công suất động cơ
const histValueOnly = (p) => !p.replace(/\b(kw|kva|dat|khong|dap|ung|bat|buoc|mrq|rq)\b|[^a-z]/g, ""); // ô bảng chỉ có số + đơn vị
const HIST_GEN_KINDS = [/\bdong\s*co\b/, /\bdau\s*phat\b/, /\b(bo|bang)\s*dieu\s*khien\b/, /\btan\s*so\b|\b50\s*hz\b/, /\bdien\s*ap\b|\b(220|230)\s*\/\s*(380|400)\b/, /\bvong\s*(tua|quay|\/\s*phut)/, /\bso\s*pha\b|\b3\s*pha\b/, /\bnhien\s*lieu\b/, /\bkich\s*tu\b|\bavr\b/, /\b(cach|giam|chong)\s*am\b/];
// Máy nhà thầu huy động để thi công (kể cả máy phát của nhà thầu), và năng lực / hợp đồng tương tự: không phải hàng của gói.
const HIST_CONTRACTOR = /(thiet\s*bi|may\s*moc|xe\s*may|may)\s*(thi\s*cong|huy\s*dong)|huy\s*dong.{0,40}(thiet\s*bi|goi\s*thau)/, HIST_SPEC_HEAD = /(yeu\s*cau|thong\s*so|tieu\s*chuan|dac\s*tinh)[^.]{0,25}ky\s*thuat|pham\s*vi\s*cung\s*cap|danh\s*muc\s*hang\s*hoa/;
const HIST_EXPERIENCE = /hop\s*dong.{0,80}(tuong\s*tu|da\s*(thuc\s*hien|hoan\s*thanh))|tuong\s*tu.{0,60}hop\s*dong|kinh\s*nghiem/;
const HIST_OLD = /\bhien\s*huu\b|\bthao\s*(go|do)\b|\bthu\s*hoi\b|\bmay\s*cu\b/, HIST_FROM = /(từ\s*(?:\d\s*P\s*-\s*)?\d+(?:[.,]\d+)?\s*(?:kva|kw|mva))(?=\s*(?:lên|đến|tới|thành))/giu;
const HIST_GEN_SPAN = 12, HIST_CONTRACTOR_SPAN = 40, HIST_KINDS_MIN = 4;
// Trả { lines: các dòng của phần máy phát (nguyên văn), power: các dòng đã che số không phải của máy phát, kinds: số loại thông số máy phát }.
function histGensetPart(text) {
  const lines = [], first = [], power = [], kinds = new Set(); // first: dòng nói máy phát / có nhãn công suất → đứng đầu kvas (web lấy số đầu)
  let left = 0, contractor = 0, open = false, prev = "", cut = false, named = false;
  const at = (re, s) => [...s.matchAll(re)].map((m) => m.index);
  // Số và đơn vị bị ngắt dòng ("500" | "KVA") thì nối lại; bỏ dấu tổ hợp sót sau NFC để vị trí chữ ở bản không dấu khớp dòng gốc.
  const src = String(text || "").normalize("NFC").replace(/[\u0300-\u036f]/g, "").replace(/(\d)[^\S\n]*\r?\n\s*(?=(?:kva|kw|mva)\b)/gi, "$1 ");
  for (const raw of src.split(/\r?\n/)) {
    const line = raw.replace(/\s+/g, " ").trim();
    if (!line) continue;
    const p = plainVi(line.replace(/([Mm][Áá][Yy]\s+)CAT\b/g, "$1---")), gen = at(HIST_GEN, p), other = at(HIST_OTHER, p);
    if (!gen.length && cut && /^phat\s*dien\b/.test(p)) gen.push(0); // "Máy" | "phát điện công suất 50kVA": tên bị ngắt dòng trong ô bảng
    cut = /\bmay\b(\s+\d+)*$/.test(p);
    if (HIST_SPEC_HEAD.test(p)) contractor = 0;
    if (HIST_CONTRACTOR.test(p)) { contractor = HIST_CONTRACTOR_SPAN; left = 0; open = false; continue; }
    if (contractor > 0) { contractor--; continue; }
    if (HIST_EXPERIENCE.test(p)) { if (left > 0) left--; continue; }
    if (!gen.length) {
      if (other.length) { if (other[0] <= 25) { left = 0; open = false; } else if (left > 0) left--; continue; }
      const part = open && HIST_GEN_PART.test(p);
      if (left <= 0 && !(open && HIST_GEN_REOPEN.test(p))) continue;
      left = part ? HIST_GEN_SPAN : left - 1; // "động cơ", "nhiên liệu" chỉ kéo dài, không mở lại (động cơ bơm cũng có)
    } else { left = HIST_GEN_SPAN; open = true; }
    lines.push(line);
    for (const [i, re] of HIST_GEN_KINDS.entries()) if (re.test(p)) kinds.add(i);
    const load = p.length === line.length ? [...at(HIST_LOAD, line), ...(gen.length ? [] : at(HIST_LOAD_ALONE, line))] : [];
    const aux = [...at(HIST_AUX, p), ...load].sort((a, b) => a - b), main = at(HIST_LABEL_MAIN, p), label = HIST_LABEL.test(p), has = histPower(line).length > 0;
    // named: dòng tên máy chưa có số, chưa qua dòng động cơ / đầu phát → ô chỉ có số kế tiếp là công suất của máy đó, giữ đúng thứ tự HSMT (T2).
    const own = named && !aux.length && prev !== "aux" && histValueOnly(p);
    named = !has && (gen.length > 0 || (named && !HIST_GEN_PART.test(p) && !aux.length));
    const before = prev; // dòng trước: nhãn công suất hay thiết bị phụ mà chưa có số
    prev = has ? "" : aux.length && !main.length ? "aux" : label ? "label" : before && p.length < 30 ? before : "";
    if (!has || (gen.length && HIST_OLD.test(p) && !/\bmoi\b/.test(p))) continue;
    let s = line.replace(HIST_FROM, (m) => " ".repeat(m.length));
    if (!gen.length && !main.length) {
      if ((aux.length && !/kva/.test(p.slice(0, aux[0]))) || (before === "aux" && !/kva/.test(p) && !HIST_RPM.test(p))) continue;
      // Dòng không nhắc máy phát, không nhãn: chỉ nhận số kVA, hay ô chỉ có số kW ngay sau nhãn ("Công suất động cơ" | "≥ 151 kW"). "Thiết bị X 4 kW" thì không.
      if (!label && !/[km]va/.test(p) && before !== "label" && !histValueOnly(p) && !HIST_RPM.test(p)) continue;
      if (!label && !/kva/.test(p) && /\b(12|14|24|28)\s*v\b/.test(p)) continue; // máy phát sạc, mô tơ đề 12 / 24 V
    }
    if (other.length || aux.length) {
      // Dòng có cả máy phát lẫn thiết bị khác / phụ: số thuộc về từ đứng gần nhất TRƯỚC nó; trước từ đầu tiên thì theo từ đầu tiên. Nhãn
      // "công suất liên tục / dự phòng" lấy lại từ thiết bị phụ, không lấy lại từ thiết bị khác ("máy biến áp công suất định mức 630 kVA").
      const marks = [...gen.map((i) => [i, "gen"]), ...other.map((i) => [i, "other"]), ...aux.map((i) => [i, "aux"]), ...main.map((i) => [i, "main"])].sort((a, b) => a[0] - b[0]);
      // [từ đầu đoạn tới từ kế, có phải của máy phát]: đoạn trước từ đầu tiên theo từ đó; trước thiết bị phụ thì chỉ nhận số kVA.
      const k0 = marks[0][1], cuts = [[0, k0 === "gen" || k0 === "main" || (k0 === "aux" && /kva/.test(p.slice(0, marks[0][0])))]];
      let cur = "";
      for (const [i, k] of marks) { cur = k !== "main" ? k : cur === "other" ? "other" : "gen"; cuts.push([i, cur === "gen"]); }
      s = p.length === line.length ? cuts.map(([i, ok], k) => { const part = s.slice(i, cuts[k + 1]?.[0]); return ok ? part : " ".repeat(part.length); }).join("") : "";
      const last = marks.filter(([, k]) => k === "gen" || k === "other").at(-1);
      if (last?.[1] === "other") { left = 0; open = false; }
    }
    if (gen.length || main.length || label || before === "label" || own) first.push(s); else
    power.push(s);
  }
  return { lines, power: [...first, ...power], kinds: kinds.size };
}
// Config từ tệp bước 2: chỉ phần máy phát điện. Không có công suất của máy phát và cũng không đủ loại thông số máy phát → không có chữ, không
// công suất (nguồn ghi lý do), để không lên web như yêu cầu thật.
function histWideConfigOf(text, src) {
  const g = histGensetPart(text), kvas = histConfigOf(g.power.join("\n"), "").kvas;
  if (!kvas.length && g.kinds < HIST_KINDS_MIN) return { kvas: [], text: "", src: src + (/bản scan|không đọc được chữ/.test(src) ? "" : " (không có phần yêu cầu máy phát điện)"), at: now() };
  return { ...histConfigOf(g.lines.join("\n"), src + " (chỉ phần máy phát điện)"), kvas };
}
// The tender's technical part. A short text goes whole. Otherwise the chapters titled as technical requirements (an HSYC
// puts them in Chương IV and the contract in Chương V; OCR drops the accents), else chapter V, else all of it.
const SPEC_TITLE_RE = /yeu cau (ve )?ky thuat|yeu cau doi voi goi thau|pham vi cung cap|thong so ky thuat|tien luong/;
const plainVi = (s) => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[đĐ]/g, "d").toLowerCase();
function chapterV(text) {
  text = compact(text);
  if (text.length <= 80000) return text;
  const secs = splitSections(text).filter((s) => s.text.length > 300);
  const byTitle = secs.filter((s) => /^[IVX]+$/.test(s.chap) && SPEC_TITLE_RE.test(plainVi(s.title)));
  const v = byTitle.length ? byTitle : secs.filter((s) => s.chap === "V" && !/hop dong/.test(plainVi(s.title)));
  // A chapter V of a few lines is the summary at the start of the HSMT ("Chương này nêu các yêu cầu về kỹ thuật ..."),
  // not the chapter (IB2500302333): look further.
  if (v.reduce((n, s) => n + s.text.length, 0) > 3000) return v.map((s) => (s.text.startsWith("--- Tệp:") ? "" : `--- Tệp: ${s.file} ---\n`) + s.text).join("\n");
  // A text layer with a broken font ("Phân 2. YEU CAU YE 1(2 THUJT", IB2500302333) hides the titles: from the last line
  // starting "Phần 2" (the table of contents comes first) up to "Phần 3".
  const p2 = [...text.matchAll(/^[\s\W]{0,40}ph\S{0,3}n\s*(2|th\S{0,3}\s*hai)(?!\d)/gim)].pop();
  if (p2 && p2.index > text.length * 0.2) {
    const rest = text.slice(p2.index), p3 = rest.slice(500).search(/^[\s\W]{0,40}ph\S{0,3}n\s*(3|th\S{0,3}\s*ba)(?!\d)/im);
    return rest.slice(0, p3 > 0 ? p3 + 500 : 150000);
  }
  // No chapter headings at all (the bilingual HSMT of Vietsovpetro, IB2600547578: 490,000 characters, the first 150,000
  // are instructions and contract): the technical requirements are a block titled "YÊU CẦU KỸ THUẬT" in capitals on a
  // line of its own, well after the table of contents.
  const yc = [...text.matchAll(/^[^\S\n]*\|?[^\S\n]*Y[ÊE]U C[ẦA]U K[ỸY] THU[ẬA]T[^\S\n]*$/gm)].find((m) => m.index > text.length * 0.2);
  if (yc) return text.slice(Math.max(0, yc.index - 200), yc.index + 150000);
  return text;
}
// The files of a tender's notice to read for its chapter V (specs), by name: { pick, loose }. files: [{ name }]; web: the
// webform chapter V text ("" when none). Cut out of specsSource unchanged (T5, 2026-11-13).
function specsPick(files, web) {
  // With the webform chapter only the files named as technical requirements; without it the HSMT files too (E-HSMT).
  // File names often come decomposed (NFD), which the patterns would miss.
  // Short names too: "Chg 5.pdf", "YCKT.pdf", "..._HSMT.pdf" (an underscore is a word character for \b).
  // "Hồ sơ yêu cầu" (HSYC) and "Hồ sơ đăng tải" are the whole tender document too.
  // "Hồ sơ mời thầu thuê máy phát.pdf" (IB2300030459), "E-HỒ SƠ MỜI THẦU (VT-2237-25-CĐ-TTH).pdf" too (2026-11-04).
  const HSMT_NAME = /(^|[^a-z])e?-?hsmt([^a-z]|$)|h(ồ|o)\s*s(ơ|o)\s*(y(ê|e)u\s*c(ầ|a)u|(đ|d)(ă|a)ng\s*t(ả|a)i|m(ờ|o)i\s*th(ầ|a)u|ch(à|a)o\s*h(à|a)ng)|\b(hsyc|chct)\b/i, SHORT = /(^|[^a-z])ch?g?[\s_.]*0?5(?![\d,]|\.\d)|(^|[^a-z])y\s*c\s*k\s*t([^a-z]|$)|(^|[^a-z])c\s*v([^a-z]|$)|ph(ụ|u)\s*l(ụ|u)c|phuluc|ch(ư|u)?(ơ|o|ô)ng[\s_.-]*(v|5)(?![ivx\d])|ti(ê|e)u\s*chu(ẩ|a)n\s*k(ỹ|y)\s*thu(ậ|a|â)|(^|[^a-z])tckt([^a-z]|$)|(^|[^a-z])ycbg|(^|[^a-z])bycb|y(ê|e)u\s*c(ầ|a)u\s*b(á|a)o\s*gi(á|a)|ph(ầ|a)n\s*2(?!\d|[.,]\d)/i;
  // A name that says it is the technical requirements ("Chương III. Yêu cầu kỹ thuật" in a chào hàng cạnh tranh rút gọn,
  // IB2300236144) is read whatever chapter number it carries.
  // 2026-11-04 also: "3. YEU CAU KT XL-02.pdf", "Yeu cau ki thuat - MPĐ 250kva.docx", "Chỉ dẫn kỹ thuật máy phát điện.pdf",
  // "CDKT+Bản vẽ.rar", "15. QCKT MF DU PHONG.pdf", "TCKTHUAT VTTB ….rar", "Tiêu chuẩn VTTB ….zip".
  const YCKT_NAME = /y(ê|e)u\s*c(ầ|a)u\s*(v(ề|e)\s*)?(m(ặ|a)t\s*)?k(ỹ|y|i)?\s*(thu(ậ|a)t|t(?![a-z]))|(^|[^a-z])y\s*c\s*k\s*t([^a-z]|$)|ch(ỉ|i)\s*d(ẫ|a)n\s*k(ỹ|y)\s*thu(ậ|a)t|(^|[^a-z])(cdkt|qckt|tckthuat|vttb)([^a-z]|$)/i;
  // "Sửa đổi" in a name skips an amendment decision, but not the amended chapter V itself ("11. Sửa đổi Phần 2 Chương V
  // YÊU CẦU VỀ KỸ THUẬT", IB2500206907; "Chuong V - Yeu cau ky thuat_Sua doi.pdf", IB2600309163).
  // A name that says chapter V or the technical requirements is read unless it starts as a decision (2026-11-04:
  // "Yêu cầu về kỹ thuật (phê duyệt).doc", "DMHH - YCKT - TCDG - ….pdf", "…_QDPDBVTC_Chuong V.pdf", "Chương 3- Chương 5
  // (Bảo dưỡng MF5).PDF" were skipped).
  const CH5 = /ch(ư|u)?(ơ|o|ô)ng[\s_.-]*(\d\s*[,&-]\s*)?(v|5)(?![ivx\d])/i, DECISION = /^[\d\s._-]*(q(đ|d)|quy(ế|e)t\s*(đ|d)(ị|i)nh|quyetdinh|ph(ê|e)\s*duy(ệ|e)t|v(ă|a)n\s*b(ả|a)n)/i;
  const skipName = (nm) => {
    if (YCKT_NAME.test(nm) || CH5.test(nm)) return DECISION.test(nm);
    const x = CFG_FILE_RE.test(nm) || SHORT.test(nm) || HSMT_NAME.test(nm) ? nm.replace(/s(ử|u)a[\s_-]*(đ|d)(ổ|o)i/gi, " ") : nm;
    // "Phụ lục bảng giá hợp đồng.docx", "Biểu mẫu phụ lục hợp đồng.pdf", "7. BYCB gói 3 - DỰ THẢO HĐ.doc", "Báo cáo lập
    // E-HSMT ….pdf" were read in place of chapter V (2026-11-04, a dozen tenders).
    return CFG_SKIP_RE.test(x) || /h(ợ|o)p\s*(đ|d)(ồ|o)ng|(^|[^a-z])h(đ|d)([^a-z]|$)|b(ả|a)ng\s*gi(á|a)|bi(ể|e)u\s*m(ẫ|a)u|b(á|a)o\s*c(á|a)o|(^|[^a-z])bc\s*l(ậ|a)p/i.test(x);
  };
  // A name that says chapter V or the technical requirements is that chapter even with "HSMT" in it ("Chương V - TCKT -
  // HSMT MPĐ 12KVA.pdf", IB2200008717; "E-HSMT - MPD (GD3) - Yeu cau ve ky thuat.pdf", IB2200091251): before 2026-11-13
  // it counted as the whole E-HSMT, so 25 of 1,472 tenders also read the whole E-HSMT, "Mục 3", the contract (130 MB,
  // 1,510 pages), and with a webform chapter it was dropped ("Chuong 3" read in its place, IB2600588204).
  const named = (nm) => YCKT_NAME.test(nm) || CH5.test(nm), whole = (nm) => HSMT_NAME.test(nm) && !named(nm);
  const cand = files.filter((x) => { const nm = x.name.normalize("NFC"); return (CFG_FILE_RE.test(nm) || SHORT.test(nm) || named(nm) || HSMT_NAME.test(nm)) && !skipName(nm) && (!web || !whole(nm)); });
  // A file of its own for chapter V / the technical requirements: the whole E-HSMT (often a 40–100 MB scan) is not needed.
  const own = cand.filter((x) => !whole(x.name.normalize("NFC")));
  // Nothing else: in a chào hàng cạnh tranh rút gọn (HSYC) chapter III holds the technical requirements ("Chương III.pdf",
  // "Chương IV.pdf" = draft contract, "QĐ ….pdf"; IB2200044785, IB2300393435 and a dozen more).
  const ch3 = files.filter((x) => { const nm = x.name.normalize("NFC"); return /ch(ư|u)?(ơ|o|ô)ng[\s_.-]*(iii|3)(?![ivx\d])/i.test(nm) && !DECISION.test(nm) && !/h(ợ|o)p\s*(đ|d)(ồ|o)ng|tc(đ|d)g|ti(ê|e)u\s*chu(ẩ|a)n\s*(đ|d)(á|a)nh/i.test(nm); });
  const pick = (own.length ? own : cand.length ? cand : ch3).slice(0, 3);
  // Last resort (2026-11-10, specs still open in session-log): no file is recognised as the technical requirements ("Gói 22.pdf", "gói 12.pdf",
  // "Mẫu 17_0001.pdf", "1196-vtsg-dmtx.pdf"): every file that is not an approval decision, up to 4, is downloaded and read.
  const APPROVAL = /(^|[^a-z])q(đ|d)([^a-z]|$)|quy(ế|e)t\s*(đ|d)(ị|i)nh|quyetdinh|ph(ê|e)\s*duy(ệ|e)t|pheduyet|(^|[^a-z])pd(hs|yc)/i;
  const loose = files.filter((x) => !APPROVAL.test(x.name.normalize("NFC")) && /\.(pdf|docx?|xlsx?|rar|zip|7z|jpe?g|png|tiff?)$/i.test(x.name)).slice(0, 4);
  return { pick, loose };
}
function specsFinish(t, vals, body, info) {
  const key = t.notifyNo, live = vals.filter((x) => !specsEmpty(x.v));
  if (!live.length) return { none: String(vals.find((x) => x.v?._error)?.v._error || "không có thông số kỹ thuật máy phát") + (info ? ` (cả ${info.n} phần)` : "") };
  const v = info ? specsMerge(live) : live[0].v, notes = [];
  if (info) notes.push(`Chương V dài ${info.len.toLocaleString("vi-VN")} ký tự: đọc hết bằng ${info.n} lần gọi, ghép bằng mã (mỗi phần lặp lại ${SPECS_PART_OVERLAP.toLocaleString("vi-VN")} ký tự cuối phần trước).`, ...v.conflicts.slice(0, 12), ...(v.conflicts.length > 12 ? [`Còn ${v.conflicts.length - 12} chỗ các phần đọc khác nhau (chưa rõ).`] : []));
  const result = { summary: null, keyInfo: { bidName: t.bidName || null, notifyNo: key, generatorCapacity: v.generatorCapacity || null }, generatorSets: setsOf(v.generatorSets),
    technicalSpecs: v.technicalSpecs || [], qualificationRequirements: [], highlights: [], requiredDocuments: [], restrictiveClauses: [], questionsForClarification: [] };
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "genbid-specs-"));
  fs.writeFileSync(path.join(tmp, "src-req.txt"), body, "utf8");
  const checked = checkResult({ kind: "analysis" }, result, tmp);
  fs.rmSync(tmp, { recursive: true, force: true });
  // A set's quote is not in checkResult: every quote of a set is looked for in the whole text, read in one call or in parts.
  const req = sourceOf(body);
  for (const s of result.generatorSets) if (s.quote && req.usable && !found(s.quote, req)) { checked.push(`Kiểm tra tự động: trích dẫn của máy ${setLabel(s)} không thấy nguyên văn trong Chương V nên đã bỏ.`); s.quote = null; }
  return { result, v: { ...v, _notes: [...notes, ...[].concat(v._notes || [])] }, checked };
}
const SERVICE_RE = /b[ảa]o\s*d[ưu][ỡo]ng|b[ảa]o\s*tr[ìi]|s[ửu]a\s*ch[ữu]a|đ[ạa]i\s*tu|(?<!(c[ăa]n\s*h[ộo]|nh[àa](\s*[ởo])?|v[ăa]n\s*ph[òo]ng|m[ặa]t\s*b[ằa]ng)\s*cho\s*)\bthu[êe](?![a-zà-ỹ])|di\s*d[ờo]i|v[ậa]t\s*t[ưu]|ph[ụu]\s*t[ùu]ng|nhi[êe]n\s*li[ệe]u|d[ầa]u\s*nh[ờo]n/i;
const BUY_SET_RE = /(\bmua(\s*s[ắa]m)?|trang\s*b[ịi](\s*m[ớo]i)?|l[ắa]p\s*đ[ặa]t|cung\s*c[ấa]p((\s*(và|,)\s*|\s*)l[ắa]p\s*đ[ặa]t)?)\s*(\d+\s*)?(\(\d+\)\s*)?(t[ổo]\s*|b[ộo]\s*|chi[ếe]c\s*)?m[áa]y\s*ph[áa]t|\bmua(\s*s[ắa]m)?\s+(?!v[ậa]t|vttb|ph[ụu]|thi[ếe]t)[^,;]{0,15},\s*m[áa]y\s*ph[áa]t/i;
function isServiceTender(name, result) {
  const n = String(name || "").normalize("NFC");
  if (/kh[ôo]ng\s*mua\s*(t[ổo]\s*)?m[áa]y/i.test(String(result?.keyInfo?.generatorCapacity || "").normalize("NFC"))) return true;
  return SERVICE_RE.test(n) && !BUY_SET_RE.test(n);
}
// Gói mà Sync tự gửi Phân tích (chuỗi tự động + lưới an toàn missedAuto): tên có "máy phát điện", qua luật tên gói máy phát
// (isGenset: không "không bao gồm … máy phát điện", không máy phát của nhà máy điện), và KHÔNG là gói dịch vụ không mua máy
// (thuê, bảo dưỡng, sửa chữa, vật tư…; Khoa 07/12/2026: IB2600624517 / IB2600624954 "… thuê máy phát điện … thi công
// xây lắp"). Gói dịch vụ vẫn hiện trong danh sách, Phân tích tay được.
const AUTO_RE = /m[áa]y\s*ph[áa]t\s*đi[ệe]n/i;
const isAutoTender = (name) => { const n = String(name || "").normalize("NFC"); return AUTO_RE.test(n) && isGenset({ bidName: n }) && !isServiceTender(n); };
const NOTICE_MAX = 20000, GOODS_MAX = 30000, WEBFORM_MAX = 50000;
const KEEP = { analysis: ["II", "III", "V", "VII"], compare: ["II", "III", "V", "VII"], hsdt: ["II", "III", "IV", "V", "VII"], translation: ["V"], tlkt: ["III", "V"] };
function splitSections(text) {
  const out = []; let cur = { file: "", chap: "", title: "(đầu)", lines: [] };
  const push = () => { const t = cur.lines.join("\n"); if (t.trim()) out.push({ ...cur, text: t }); };
  for (const line of text.split("\n")) {
    const f = line.match(/^\s*---\s*Tệp:\s*(.+?)\s*---\s*$/);
    // OCR and old fonts spell the heading "CHUONG", "Chirong", "Chu'o'ng" (2026-11-04): a chapter V not found falls into
    // the chapter before it, which Phân tích drops.
    const c = line.trim().length < 120 && line.match(/^\s*(?:Chương|CHƯƠNG|Ch(?!ống)[^\s\d]{1,6}ng|CH(?!ỐNG)[^\s\d]{1,6}NG)\s*[.:]?\s+([IVX]+)\b/);
    const p = line.trim().length < 120 && line.match(/^\s*(?:Phần|PHẦN)\s+(\d+[A-Z]?)\b/);
    if (f) { push(); cur = { file: f[1], chap: "", title: "(đầu tệp)", lines: [line] }; }
    else if (c || p) { push(); cur = { file: cur.file, chap: c ? c[1].toUpperCase() : "P" + p[1].toUpperCase(), title: line.trim(), lines: [line] }; }
    else cur.lines.push(line);
  }
  push();
  return out;
}
// Đối chiếu TLKT needs only the technical criteria of chapter III (Mục 3. Tiêu chuẩn đánh giá về kỹ thuật), not
// eligibility, capability-experience or price (Khoa, 2026-10-27). Without that heading the chapter stays whole.
function technicalOfIII(text) {
  const lines = text.split("\n");
  const head = (l) => l.trim().length < 150;
  const from = lines.findIndex((l) => head(l) && /^\s*(Mục|MỤC)\s*3\b/.test(l) && /kỹ thuật|KỸ THUẬT/.test(l));
  const start = from >= 0 ? from : lines.findIndex((l) => head(l) && /tiêu chuẩn đánh giá về kỹ thuật/i.test(l));
  if (start < 0) return text;
  let end = lines.findIndex((l, i) => i > start && head(l) && /^\s*(Mục|MỤC)\s*[4-9]\b/.test(l));
  if (end < 0) end = lines.length;
  return [lines[0], ...lines.slice(start, end)].join("\n");
}
// A page header that repeats "Chương V" starts a new section at every page (IB2400313681: 18 pieces): sections one after
// the other in the same file with the same chapter number are one chapter. `join` says which chapters: trimHsmt joins only
// the ones it keeps, so a short piece of a chapter it drops (a line of a kept chapter citing "Chương IV, ...") stays.
function chapterRuns(text, join = () => true) {
  const out = [];
  for (const s of splitSections(text)) {
    const last = out[out.length - 1];
    if (last && s.chap && last.chap === s.chap && last.file === s.file && join(s.chap)) last.text += "\n" + s.text;
    else out.push({ ...s });
  }
  return out;
}
// The same chapter often comes twice (a .docx and the full E-HSMT PDF), but also as an amended copy (IB2600412115) or as
// one chapter per lot. A copy is left out only when it says nothing the longer ones do not: nearly all its runs of four
// words are there (COPY_COVER) and no figure of it stands among other words, or other figures, on both sides.
const COPY_COVER = 0.9;
const copyWords = (t) => t.normalize("NFC").toLowerCase().replace(/^[^\S\n]*---[^\S\n]*tệp:.*$/gm, " ").match(/\d+(?:[.,]\d+)*|\p{L}+/gu) || [];
function repeatedCopies(sections) {
  const out = new Set(), four = new Set(), words = [new Set(), new Set()], nums = [new Set(), new Set()];
  const key = (w, a, b) => w.slice(Math.max(0, a), b).join(" ");
  // The figures of w with a neighbour neither before nor after them known: among its words, or among its figures only
  // ("... 20 150 21 ..." where the longer copy has "20 120 21": the same words stand around another row's 150).
  const odd = (w, [before, after]) => w.some((x, i) => /\d/.test(x) && !before.has(key(w, i - 2, i + 1)) && !after.has(key(w, i, i + 3)));
  const learn = (w, [before, after]) => w.forEach((x, i) => { before.add(key(w, i - 2, i + 1)); after.add(key(w, i, i + 3)); });
  [...sections].sort((a, b) => b.text.length - a.text.length).forEach((s, n) => {
    const w = copyWords(s.text), f = w.filter((x) => /\d/.test(x));
    if (n) {
      let all = 0, hit = 0;
      for (let i = 0; i + 4 <= w.length; i++) { all++; if (four.has(key(w, i, i + 4))) hit++; }
      if (all && hit / all >= COPY_COVER && !odd(w, words) && !odd(f, nums)) { out.add(s); return; }
    }
    for (let i = 0; i < w.length; i++) four.add(key(w, i, i + 4));
    learn(w, words); learn(f, nums);
  });
  return out;
}
function trimHsmt(text, kind) {
  const keep = KEEP[kind], secs = chapterRuns(text, (c) => keep.includes(c)), dropped = [];
  const byChap = {};
  for (const s of secs) if (/^[IVX]+$/.test(s.chap) && s.text.length > 1500) (byChap[s.chap] ||= []).push(s);
  const repeated = new Set(Object.values(byChap).flatMap((a) => [...repeatedCopies(a)]));
  // A kept chapter was found: one section of it is long, or its joined pages are (two wrapped table cells of Chương III
  // saying "Chương V" are not chapter V, IB2400548089).
  const whole = splitSections(text);
  const hasKept = keep.some((k) => whole.some((s) => s.chap === k && s.text.length > 1500) || (byChap[k] || []).some((s) => s.text.length > 5000));
  const parts = secs.filter((s) => {
    const small = s.text.length <= 1500;
    let ok;
    if (!hasKept) ok = true;                                        // no chapter headings found: keep everything
    // Phân tích also reads the draft contract (Chương VIII of an E-HSMT, Chương IV of an HSYC: "Dự thảo hợp đồng",
    // "Biểu mẫu hợp đồng") for its penalties and payment terms (Khoa, 2026-11-04); Điều kiện chung stays out.
    else if (/^[IVX]+$/.test(s.chap)) ok = small || ((keep.includes(s.chap) || (kind === "analysis" && /hop dong/.test(plainVi(s.title)) && !/dieu kien chung|bieu mau du thau/.test(plainVi(s.title)))) && !repeated.has(s));
    else if (/^P/.test(s.chap)) ok = small || !/^P(3B|4)$/.test(s.chap) || (kind === "analysis" && /hop dong/.test(plainVi(s.title)));
    // File starts (e.g. the approval decision, which Đối chiếu TLKT does not need).
    else ok = small || (kind !== "translation" && !(kind === "tlkt" && /QuyetDinh|PheDuyet/i.test(s.file || "")));
    if (!ok) dropped.push(`${s.file || "?"} / ${s.title.slice(0, 70)} (${s.text.length.toLocaleString("vi-VN")} ký tự)`);
    return ok;
  });
  // Re-add the file headers so each part says where it comes from.
  let lastFile = null;
  const body = parts.map((s) => {
    const head = s.file !== lastFile && !s.text.startsWith("--- Tệp:") ? `--- Tệp: ${s.file} ---\n` : "";
    lastFile = s.file;
    return head + (kind === "tlkt" && s.chap === "III" ? technicalOfIII(s.text) : s.text);
  }).join("\n");
  // A chapter kept from more than one file with other content: the model is told, so an amended copy is not read as an
  // equal of the one it replaces.
  const versions = keep.flatMap((k) => {
    const files = [...new Set(parts.filter((s) => s.chap === k && s.text.length > 1500).map((s) => s.file || "?"))];
    return files.length > 1 ? [{ chap: k, files }] : [];
  });
  return { text: body, dropped, versions };
}
// pdftotext -layout pads columns with spaces, which cost tokens: drop indentation and trailing spaces, turn wide gaps
// (table columns) into " | " and other runs into one space, and keep only the first copy of page headers/footers.
// List rows ("- Bản vẽ lắp: ...", "1. ...") are real data even when they repeat (one per item of a parts list), so they stay.
function compact(s) {
  const lines = s.split("\n").map((l) => l.replace(/\s+$/, "").replace(/^[ \t]+/, "").replace(/[ \t]{4,}/g, " | ").replace(/[ \t]{2,}/g, " "));
  const count = new Map();
  for (const l of lines) if (l.length > 20 && l.length < 120 && !l.startsWith("--- Tệp:") && !/^([-+•*–]|\d+[.)/]?\s)/.test(l)) count.set(l, (count.get(l) || 0) + 1);
  const seen = new Set();
  return lines.filter((l) => { if ((count.get(l) || 0) < 5) return true; if (seen.has(l)) return false; seen.add(l); return true; })
    .join("\n").replace(/\n{3,}/g, "\n\n");
}
// No silent cut (cut guard, điều phối 2026-11-12). A text kept to its first `max` characters, at a line end; what was left
// out named by its lines: { text, note } with note "" when it fits. The tail of a notice page (muasamcong's footer, from
// "Quay trở lại") is dropped first: links and addresses only.
const lineOf = (t, pos) => { let n = 1; for (let i = t.indexOf("\n"); i >= 0 && i < pos; i = t.indexOf("\n", i + 1)) n++; return n; };
const linesIn = (t) => lineOf(t, t.length - (t.endsWith("\n") ? 1 : 0));
function headCut(t, max) {
  t = String(t || "");
  if (t.length <= max) return { text: t, note: "" };
  let e = t.lastIndexOf("\n", max);
  if (e < max * 0.5) e = max;
  const all = linesIn(t), from = lineOf(t, e + 1);
  return { text: t.slice(0, e), note: `(dài ${t.length.toLocaleString("vi-VN")} ký tự: đã lược dòng ${from}–${all} / ${all}, phần sau không gửi kèm)`, from, all };
}
const noticeBody = (info) => String(info || "").replace(/\n[^\S\n]*Quay trở lại[^\S\n]*\n[^]*$/, "").trimEnd();
// Technical figures, read without accents (SPEC_HIT of suppliers/config-bot.mjs).
const SPEC_HIT = /kva|xi\s?lanh|xy\s?lanh|dau\s*phat|cong\s*suat\s*(lien\s*tuc|du\s*phong)|prime|standby/g;
// The `max` characters of t with the most figures, whole lines, never fewer figures than its first `max` (as densest of
// config-bot.mjs): { text, note, hits } — note names the lines left out and their figures, "" when t fits.
function densestCut(t, max) {
  t = String(t || "");
  if (t.length <= max) return { text: t, note: "", hits: 0 };
  const f = plainVi(t), hits = [...f.matchAll(SPEC_HIT)].map((m) => m.index);
  let start = 0, most = -1;
  for (let i = 0, j = 0; i < hits.length; i++) { while (hits[i] - hits[j] > max * 0.9) j++; if (i - j + 1 > most) { most = i - j + 1; start = hits[j]; } }
  start = Math.max(0, Math.min(start - max * 0.05, t.length - max));
  if (start > 0) { const nl = t.indexOf("\n", start - 1); start = nl < 0 || nl + 1 >= t.length ? 0 : nl + 1; }
  const win = (a) => { let e = Math.min(t.length, a + max); if (e < t.length) { const nl = t.lastIndexOf("\n", e - 1); if (nl > a) e = nl + 1; } return [a, e]; };
  const count = ([a, e]) => hits.filter((h) => h >= a && h < e).length;
  const w1 = win(start), w0 = win(0), [a, e] = count(w1) > count(w0) ? w1 : w0;
  const all = linesIn(t), la = lineOf(t, a), lb = lineOf(t, e - (t[e - 1] === "\n" ? 1 : 0));
  const dropped = [...(la > 1 ? [[1, la - 1]] : []), ...(lb < all ? [[lb + 1, all]] : [])];
  const lost = hits.length - count([a, e]);
  return { text: t.slice(a, e), hits: lost, dropped, all,
    note: `đã lược dòng ${dropped.map(([x, y]) => (x === y ? `${x}` : `${x}–${y}`)).join(", ")} / ${all} (giữ ${(e - a).toLocaleString("vi-VN")} ký tự liền nhau nhiều thông số nhất; phần lược có ${lost} chỗ thông số)` };
}
// ---------- specs: a Chương V longer than one call is read in parts and joined by code (Khoa, 2026-11-12) ----------
// "Sửa triệt để, cho bot đọc chương V dài nhiều lần rồi ghép lại": the parts are whole lines of about the same size, each
// at most SPECS_BODY_MAX characters, the next one starting with the last lines of the one before (SPECS_PART_OVERLAP) so a
// table row is not split. A chapter that needs more than SPECS_PARTS_MAX parts is cut to the densest window of that
// size (densestCut, the lines left out named in the notes).
const SPECS_PART_OVERLAP = 3000, SPECS_PARTS_MAX = 25;
// t in parts: [{ text, from, to, all }] (lines, 1-based, inclusive). A line longer than half of `max` is cut in pieces.
function partsOf(t, max, overlap = SPECS_PART_OVERLAP) {
  t = String(t || "");
  const all = linesIn(t);
  if (t.length <= max) return [{ text: t, from: 1, to: all, all }];
  const L = [];
  for (const l of (t.endsWith("\n") ? t.slice(0, -1) : t).split("\n")) for (let i = 0; i < Math.max(1, l.length); i += max >> 1) L.push(l.slice(i, i + (max >> 1)));
  const len = L.map((l) => l.length + 1), total = len.reduce((a, b) => a + b, 0);
  const split = (target) => {
    const out = [];
    for (let a = 0; a < L.length;) {
      let e = a, size = 0;
      while (e < L.length && (e === a || size + len[e] <= target)) size += len[e++];
      out.push([a, e]);
      if (e >= L.length) break;
      let b = e, ov = 0;
      while (b > a + 1 && ov + len[b - 1] <= overlap) ov += len[--b];
      a = b;
    }
    return out;
  };
  const n = Math.ceil((total - overlap) / (max - overlap));
  let target = Math.min(max, Math.ceil((total + (n - 1) * overlap) / n) + 200), cuts = split(target);
  while (cuts.length > n && target < max) { target = Math.min(max, Math.ceil(target * 1.02)); cuts = split(target); }
  return cuts.map(([a, e]) => ({ text: L.slice(a, e).join("\n") + (e < L.length || t.endsWith("\n") ? "\n" : ""), from: a + 1, to: e, all: L.length }));
}
const SET_FIELDS = { qty: "số lượng", primeKva: "công suất liên tục kVA", standbyKva: "công suất dự phòng kVA", primeKw: "công suất liên tục kW", standbyKw: "công suất dự phòng kW", phases: "số pha" };
const SET_POWER = ["primeKva", "standbyKva", "primeKw", "standbyKw"];
const setLabel = (s) => { const f = SET_POWER.find((k) => s[k] != null); return f ? `${s[f]} ${/Kva$/.test(f) ? "kVA" : "kW"} ${/^prime/.test(f) ? "liên tục" : "dự phòng"}` : "không rõ cỡ"; };
const numSet = (s) => [...new Set(numsOf(s))].sort().join(",");
// generatorCapacity is free text, so two parts write the same capacity in other words. Compared by FIGURES: each number with
// its unit (kVA / kW) and kind (liên tục / dự phòng); "a – b" and "từ a đến b" are ranges that cover the figures inside.
// capFig(text) -> { pts: [{ v, u, k }], ranges: [{ lo, hi, u, k }] }.
function capFig(text) {
  const t = String(text || "").normalize("NFC"), low = t.toLowerCase();
  const prime = /liên\s*tục|prime|continuous/.test(low), stand = /dự\s*phòng|standby/.test(low), kind = prime && !stand ? "p" : stand && !prime ? "s" : "";
  const toks = [...t.matchAll(/(\d+(?:[.,]\d+)*)\s*(kva|kw|mva)?/gi)].map((m) => {
    const raw = m[1], v = /^\d{1,3}([.,]\d{3})+$/.test(raw) ? Number(raw.replace(/[.,]/g, "")) : Number(raw.replace(",", "."));
    return { v, u: (m[2] || "").toLowerCase(), at: m.index, end: m.index + m[0].length };
  });
  const link = (a, b) => /^\s*(?:-|–|—|~|đến|tới)\s*$/i.test(t.slice(a.end, b.at));
  const ranges = [];
  for (let i = toks.length - 2; i >= 0; i--) if (link(toks[i], toks[i + 1])) { if (!toks[i].u) toks[i].u = toks[i + 1].u; ranges.push({ lo: toks[i].v, hi: toks[i + 1].v, u: toks[i].u, k: kind }); }
  return { pts: toks.map((x) => ({ v: x.v, u: x.u, k: kind })), ranges };
}
const capCovers = (b, p) => b.pts.some((q) => q.v === p.v && q.u === p.u && (!q.k || !p.k || q.k === p.k)) || b.ranges.some((r) => r.u === p.u && p.v >= r.lo && p.v <= r.hi && (!r.k || !p.k || r.k === p.k));
// a: text of one part, b: text of another. same: a's figures are all in b (or b's all in a); fuller: the one to keep;
// clash: both state a figure the other does not, in the same unit (two values for one quantity: not known).
function capCompare(a, b) {
  const A = capFig(a), B = capFig(b), na = A.pts.length, nb = B.pts.length;
  if (!na || !nb) return na === nb ? { clash: normTxt(a) !== normTxt(b) } : { fuller: na ? a : b };
  const ua = A.pts.filter((p) => !capCovers(B, p)), ub = B.pts.filter((p) => !capCovers(A, p));
  if (ua.length && ub.length && ua.some((p) => ub.some((q) => q.u === p.u))) return { clash: true };
  const fuller = na !== nb ? (na > nb ? a : b) : String(a).length >= String(b).length ? a : b;
  return { fuller, partial: !!(ua.length && ub.length) };
}
// A technicalSpecs entry read in two parts under other words. The same entry when the items do not tell different things
// apart (other machine size, engine vs alternator) and with the same figures in the requirement, EITHER the quotes (one holds the other, whole words, long enough to be
// specific) OR an almost identical requirement of a few words, OR the same requirement under the same item with the size left out;
// from other parts. Doubtful: kept twice.
const SPEC_COMP = [/động cơ/, /đầu phát/, /điều khiển/, /\bats\b/, /\bmdb\b/, /hòa đồng bộ/, /ống khói/, /cách âm/, /bồn/, /ắc quy/];
const specComp = (item) => SPEC_COMP.map((r, k) => (r.test(item) ? k : "")).join("");
const sameItems = (a, b) => {
  const ca = specComp(a.item), cb = specComp(b.item);
  if (ca && cb && ca !== cb) return false;
  const na = new Set(numsOf(a.s.item)), nb = new Set(numsOf(b.s.item));
  return !(na.size && nb.size && ![...na].every((x) => nb.has(x)) && ![...nb].every((x) => na.has(x)));
};
const reqNear = (a, b) => {
  if (a.length < 25 || b.length < 25) return false;
  const ta = new Set(a.split(" ")), tb = new Set(b.split(" ")), both = [...ta].filter((x) => tb.has(x)).length;
  return both / new Set([...ta, ...tb]).size >= 0.85;
};
const itemBare = (s) => normTxt(String(s).replace(/\d[\d.,/]*\s*(?:kva|kw)?/gi, " "));
function specTwin(list, c, multi) {
  for (const e of list) {
    if (e.i === c.i || !sameItems(e, c)) continue;
    const sameNum = numSet(e.s.requirement) === numSet(c.s.requirement);
    if (!sameNum) continue; // other figures: not decided here (kept twice)
    if (e.q.length >= 25 && c.q.length >= 25 && ((" " + e.q + " ").includes(" " + c.q + " ") || (" " + c.q + " ").includes(" " + e.q + " "))) return e;
    if (reqNear(e.req, c.req)) { if (!multi || (numsOf(e.s.item).length && numsOf(e.s.item).join() === numsOf(c.s.item).join())) return e; }
    // the same item once the machine size is left out (one part names it, the other does not) and the same short requirement:
    // only in a chapter with ONE machine size, else the part that does not name it may be about another size
    if (!multi && e.req === c.req && itemBare(e.s.item) === itemBare(c.s.item)) return e;
  }
  return null;
}
// The answers of the parts joined: vals = [{ i, v }] (i the part number, v the parsed answer of Claude).
// technicalSpecs: joined, an entry read twice (same quote, or same item and requirement: the overlap) kept once; two entries
//   of the same item with other figures are both kept and marked unverified, and said in the notes.
// generatorSets: joined by size (a power both name equal, in the same field); a field the parts state differently
//   (qty, kVA, kW, phases) is left null and said in the notes, never one of the two chosen.
// generatorCapacity: the text the parts all give; else made from the joined sets; else null with a note.
function specsMerge(vals) {
  const notes = [], specs = [], byQuote = new Map(), byIR = new Map(), byItem = new Map(), sets = [], caps = [], pn = [];
  const multi = new Set(vals.flatMap(({ v }) => setsOf(v.generatorSets || []).map(setLabel))).size > 1; // more than one machine size in the chapter
  for (const { i, v } of vals) {
    for (const s of Array.isArray(v.technicalSpecs) ? v.technicalSpecs : []) {
      if (!s || typeof s !== "object") continue;
      const q = s.quote ? normTxt(s.quote) : "", item = normTxt(s.item), req = normTxt(s.requirement);
      const c = { s, i, q, item, req };
      const ok = (e) => e && sameItems(e, c) ? e : null; // the same quote under another machine size or component is another entry
      const same = ok(q && byQuote.get(q)) || byIR.get(`${item}|${req}`) || specTwin(specs, c, multi);
      if (same) {
        if (same.i !== i && !same.diff && numSet(same.s.requirement) !== numSet(s.requirement)) { same.s.unverified = true; same.diff = true; notes.push(`Mục "${String(same.s.item).slice(0, 60)}": phần ${same.i} và phần ${i} đọc khác nhau ở cùng một trích dẫn, chưa rõ.`); }
        if (q.length > same.q.length) { same.s = { ...s, ...(same.s.unverified ? { unverified: true } : {}) }; same.q = q; same.req = req; same.item = item; if (q) byQuote.set(q, same); byIR.set(`${item}|${req}`, same); } // the longer quote is kept
        continue;
      }
      const e = { s: { ...s }, i, q, item, req };
      specs.push(e);
      if (q) byQuote.set(q, e);
      byIR.set(`${item}|${req}`, e);
      const o = byItem.get(item);
      if (o && o.i !== i && numSet(o.s.requirement) !== numSet(s.requirement)) {
        o.s.unverified = e.s.unverified = true;
        notes.push(`Mục "${String(s.item).slice(0, 60)}": phần ${o.i} và phần ${i} nêu khác nhau (${String(o.s.requirement).slice(0, 50)} / ${String(s.requirement).slice(0, 50)}), chưa rõ.`);
      } else if (!o) byItem.set(item, e);
    }
    for (const x of Array.isArray(v.generatorSets) ? setsOf(v.generatorSets) : []) {
      const g = sets.find((y) => SET_POWER.some((k) => x[k] != null && x[k] === y.s[k]));
      if (!g) { sets.push({ s: { ...x }, from: Object.fromEntries(Object.keys(SET_FIELDS).filter((k) => x[k] != null).map((k) => [k, i])), bad: new Set() }); continue; }
      for (const k of Object.keys(SET_FIELDS)) {
        if (x[k] == null || g.bad.has(k)) continue;
        if (g.s[k] == null) { g.s[k] = x[k]; g.from[k] = i; }
        else if (g.s[k] !== x[k]) {
          notes.push(`Máy ${setLabel(g.s)}: ${SET_FIELDS[k]} ${g.s[k]} (phần ${g.from[k]}) khác ${x[k]} (phần ${i}), chưa rõ.`);
          g.s[k] = null; g.bad.add(k);
        }
      }
      if (!g.s.quote && x.quote) g.s.quote = x.quote;
    }
    if (v.generatorCapacity) caps.push({ i, c: String(v.generatorCapacity) });
    for (const n of [].concat(v._notes || [])) if (n && !pn.includes(String(n))) pn.push(String(n));
  }
  const generatorSets = setsOf(sets.map((g) => g.s));
  // By figures (capCompare), not by words: a part whose figures are all in another part's text adds nothing, and the fuller
  // text is kept as written. Only two values for one quantity (same unit) are not known.
  let generatorCapacity = null, clash = null;
  for (const c of caps) {
    if (!generatorCapacity) { generatorCapacity = c.c; continue; }
    if (normTxt(c.c) === normTxt(generatorCapacity)) continue;
    const r = capCompare(generatorCapacity, c.c);
    if (r.clash) { clash = c; break; }
    if (r.partial) notes.push(`Công suất tổ máy: phần ${c.i} ghi thêm "${c.c.slice(0, 60)}" (khác đại lượng), giữ câu đầy đủ hơn.`);
    generatorCapacity = r.fuller;
  }
  if (clash) {
    generatorCapacity = null;
    if (generatorSets.length) generatorCapacity = generatorSets.map((s) => `${s.qty > 1 ? `${s.qty} x ` : ""}${setLabel(s)}`).join(" + ");
    else notes.push(`Công suất tổ máy: các phần ghi khác nhau (${caps.map((c) => `phần ${c.i}: ${c.c.slice(0, 40)}`).join("; ")}), chưa rõ.`);
  }
  return { technicalSpecs: specs.map((e) => e.s), generatorSets, generatorCapacity, _notes: pn, conflicts: notes };
}
// A part with no technical specification, no set and no capacity (its answer is { _error }) adds nothing.
const specsEmpty = (v) => !v || v._error || (!(v.technicalSpecs || []).length && !(v.generatorSets || []).length && !v.generatorCapacity);
// What one part of a long Chương V asks for (the one-call prompt has none).
const partHead = (p, i, n) => `(Phần ${i}/${n} của Chương V, dòng ${p.from}–${p.to} / ${p.all}${i > 1 ? "; các dòng đầu lặp lại cuối phần trước" : ""}. Chỉ liệt kê thông số, tổ máy và công suất có trong phần này, không suy từ phần khác; "quote" chép từ phần này. Phần này không có thông số máy phát thì trả {"_error": "..."}.)`;
// Why a one-call answer (claude -p --output-format json) is not whole, or "": stopped at the output limit, or a run that
// did not complete. More than one turn (maybe a continuation after max_tokens) is only logged for now (điều phối
// 2026-11-12: no real ask run has shown num_turns yet; blocking on it could send every Phân tích to the agent).
function askCut(j) {
  if (!j) return "";
  if (j.stop_reason === "max_tokens") return "stop_reason max_tokens";
  if (j.terminal_reason && j.terminal_reason !== "completed") return `terminal_reason ${j.terminal_reason}`;
  if (j.subtype && j.subtype !== "success") return j.subtype;
  return "";
}
// One short line per ask run (indented: GenBid-Bot.ps1 copies such lines into the bot log), to decide later on num_turns.
const askTrace = (j) => `  [ask] num_turns=${j?.num_turns ?? "?"} stop_reason=${j?.stop_reason ?? "?"} terminal_reason=${j?.terminal_reason ?? "?"}${Number(j?.num_turns) > 1 ? ` — ${j.num_turns} lượt, kiểm tra` : ""}`;
// A quote counts as found when 80% of its three-word runs and all of its numbers occur in the source, compared on
// letters and digits only (pdftotext columns, " | " and line breaks differ from what the model copies).
const normTxt = (s) => String(s || "").normalize("NFC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
// One spelling per number: "1.500" / "1,500" are thousands (1500), "12,5" / "12.50" a decimal (12.5) and not 125. Single
// digits are left out: one is always somewhere in the source, so looking for it tells nothing.
const numKey = (t) => {
  const m = t.match(/^(\d{1,3}(?:\.\d{3})+|\d{1,3}(?:,\d{3})+|\d+)(?:[.,](\d+))?$/);
  if (!m) return t.replace(/[.,]/g, ""); // dates, section numbers
  const whole = m[1].replace(/[.,]/g, ""), frac = (m[2] || "").replace(/0+$/, "");
  return frac ? `${whole}.${frac}` : whole;
};
// "3,6,7,8,18,19" (IB2500344109: item numbers written without spaces) is a list, not one number.
const isList = (t) => /^\d+(,\d+){2,}$/.test(t) && !/^\d{1,3}(,\d{3})+$/.test(t);
const numsOf = (s) => [...String(s || "").matchAll(/\d+(?:[.,]\d+)*/g)].flatMap((m) => (isList(m[0]) ? m[0].split(",") : [m[0]]).map(numKey)).filter((n) => n.length > 1);
function sourceOf(text) {
  const norm = normTxt(text);
  return { norm, nums: new Set(numsOf(text)), usable: norm.length > 300 };
}
function found(quote, src) {
  // Several excerpts joined by "…" are checked one by one.
  const excerpts = String(quote || "").split(/\s*(?:…|\.\.\.)\s*/).filter((q) => normTxt(q));
  // "…" or "-" alone quotes nothing.
  return excerpts.length > 0 && excerpts.every((q) => {
    if (!numsOf(q).every((n) => src.nums.has(n))) return false;
    const w = normTxt(q).split(" ");
    if (w.length < 3) return src.norm.includes(w.join(" "));
    let hit = 0;
    for (let i = 0; i + 3 <= w.length; i++) if (src.norm.includes(w.slice(i, i + 3).join(" "))) hit++;
    return hit / (w.length - 2) >= 0.8 || nearby(w, src.norm);
  });
}
// pdftotext -layout interleaves the columns of a table, so a real quote can come out split across lines: then 90% of
// its words must occur within a short stretch of the source around its longest word.
function nearby(w, norm) {
  const key = w.reduce((a, b) => (b.length > a.length ? b : a)), span = w.join(" ").length * 3 + 300;
  for (let p = norm.indexOf(key), n = 0; p >= 0 && n < 200; p = norm.indexOf(key, p + 1), n++) {
    const win = " " + norm.slice(Math.max(0, p - span), p + span) + " ";
    if (w.filter((x) => win.includes(" " + x + " ")).length / w.length >= 0.9) return true;
  }
  return false;
}
// Score and verdict follow from the item statuses, not from the model's own estimate: critical items count twice,
// partial counts half; a critical not_met fails, any other gap is at risk.
// extra: virtual items from the bid's self-check (selfCheckItems), counted the same way but never put in result.items.
function scoreItems(items, extra = []) {
  let got = 0, all = 0;
  items = [...items, ...extra];
  for (const i of items) { const w = i.critical ? 2 : 1; all += w; got += w * (i.status === "met" ? 1 : i.status === "partial" ? 0.5 : 0); }
  const verdict = items.some((i) => i.critical && i.status === "not_met") ? "fail" : items.some((i) => i.status !== "met") ? "at_risk" : "pass";
  return { overallScore: all ? Math.round((100 * got) / all) : 0, verdict };
}
// Đối chiếu / Đối chiếu TLKT with no item at all compared nothing: scoreItems would call it "pass", so it is an error.
const comparedNothing = (meta, result) => (meta.kind === "compare" || meta.kind === "tlkt") && !meta.translate && ![].concat(result?.items || []).length;
// Gợi ý nhà cung cấp: only suppliers that were given; each reason's [n] must be a source of that supplier and its figures
// must be in those quotes or in the HSMT quote it cites; each HSMT quote must be in the tender's text.
function checkSupplier(result, dir) {
  const notes = [];
  const given = new Map(readJson(path.join(dir, "suppliers.json"), []).map((s) => [s.id, s]));
  const req = sourceOf(fs.existsSync(path.join(dir, "src-req.txt")) ? fs.readFileSync(path.join(dir, "src-req.txt"), "utf8") : "");
  const dropped = [];
  let flagged = 0;
  result.top = [].concat(result.top || []).filter((x) => given.has(x?.supplierId) || (dropped.push(String(x?.supplierId || "?")), false))
    .sort((a, b) => (a.rank || 9) - (b.rank || 9)).slice(0, 3);
  result.top.forEach((x, i) => {
    const s = given.get(x.supplierId), byN = new Map((s.sources || []).map((q) => [q.n, [].concat(q.quote).join(" | ")]));
    // A model row of a spec table counts as part of its source [n].
    for (const t of s.specTables || []) byN.set(t.n, [byN.get(t.n) || "", ...(t.header || []), ...t.rows].join(" | "));
    x.rank = i + 1;
    delete x.vietnamDistributor;
    // A suggested model must be a row of this supplier's spec tables.
    if (x.model || x.modelRow) {
      const rows = (s.specTables || []).flatMap((t) => t.rows), nm = normTxt(x.model || ""), row = x.modelRow && rows.find((r) => normTxt(r) === normTxt(x.modelRow));
      if (!row || (nm && !normTxt(row).includes(nm))) { notes.push(`${s.names?.en || s.id}: model "${x.model || ""}" không khớp dòng nào trong bảng thông số của hãng, đã bỏ.`); x.model = null; x.modelRow = null; flagged++; }
    }
    for (const y of x.reasons = [].concat(x.reasons || [])) {
      const why = [];
      const src = [].concat(y.supplierSrc || []).map(Number).filter((n) => byN.has(n));
      if (src.length < [].concat(y.supplierSrc || []).length) why.push("số nguồn không có trong hồ sơ nhà cung cấp");
      y.supplierSrc = src;
      if (y.requirementQuote && req.usable && !found(y.requirementQuote, req)) { why.push("trích HSMT không thấy nguyên văn"); y.requirementQuote = null; }
      const known = new Set([...numsOf(src.map((n) => byN.get(n)).join(" ")), ...numsOf(y.requirementQuote)]);
      const miss = numsOf(y.text).filter((n) => !known.has(n));
      if (miss.length) why.push(`số ${miss.join(", ")} không có trong nguồn dẫn`);
      if (!src.length) why.push("không dẫn nguồn của nhà cung cấp");
      if (why.length) { y.unverified = true; flagged++; notes.push(`${s.names?.en || s.id}: "${String(y.text).slice(0, 80)}" – ${why.join("; ")}.`); }
    }
  });
  for (const q of [].concat(result.requirementsUsed || [])) if (q.quote && req.usable && !found(q.quote, req)) { q.quote = null; q.unverified = true; }
  if (dropped.length) notes.unshift(`Kiểm tra tự động: bỏ ${dropped.length} gợi ý không có trong danh sách nhà cung cấp: ${dropped.join(", ")}.`);
  if (!req.usable) notes.unshift("Kiểm tra tự động: HSMT chủ yếu là bản scan, chưa kiểm được trích dẫn HSMT.");
  if (flagged) notes.unshift(`Kiểm tra tự động: ${flagged} nhận định chưa khớp nguồn (đánh dấu ⚠).`);
  result.notes = [...[].concat(result.notes || []), ...notes];
  return [];
}
// Tự kiểm chéo HSDT (Đối chiếu): findings about the bid's own consistency. Each needs a quote that is really in the
// bid's text, in the file it names when that file is one of the "--- Tệp: <name> ---" sections; a "problem" without a
// verified quote is dropped (never guessed). hsmtQuote, when given, must be in the tender's text. Does not change score.
const SELF_KINDS = ["package_identity", "model_consistency", "commitment_vs_hsmt", "row_match", "catalogue_vs_offer", "supporting_docs", "adverse_wording"];
const SELF_STATUS = ["ok", "problem", "unclear"];
function subSections(text) {
  const ms = [...String(text || "").matchAll(/^--- Tệp: (.+?) ---$/gm)];
  return ms.map((m, i) => ({ name: m[1], norm: sourceOf(text.slice(m.index + m[0].length, i + 1 < ms.length ? ms[i + 1].index : undefined)) }));
}
// A verified "problem" of the self-check counts like an item (Khoa, 2026-11-12): identity/model/catalogue/row = critical not_met,
// supporting_docs = missing, adverse_wording = partial. commitment_vs_hsmt is already an item of the table: no score, but no "pass".
const SELF_AS = { package_identity: ["not_met", true], model_consistency: ["not_met", true], catalogue_vs_offer: ["not_met", true], row_match: ["not_met", true], supporting_docs: ["missing", false], adverse_wording: ["partial", false] };
function selfCheckItems(result) {
  const probs = (result.selfChecks || []).filter((c) => c.status === "problem" && c.evidence?.length);
  return { extra: probs.filter((c) => SELF_AS[c.kind]).map((c) => ({ status: SELF_AS[c.kind][0], critical: SELF_AS[c.kind][1], self: c.kind })), commit: probs.some((c) => c.kind === "commitment_vs_hsmt") };
}
function checkSelfChecks(result, req, sub, subText) {
  const notes = [], secs = subSections(subText), kept = [];
  const nameKey = (n) => normTxt(String(n || "").replace(/^.*[\\/]/, ""));
  let dropped = 0;
  for (const c of [].concat(result.selfChecks || [])) {
    if (!c || !SELF_KINDS.includes(c.kind) || !SELF_STATUS.includes(c.status) || !String(c.finding || "").trim()) { dropped++; continue; }
    const ev = [];
    for (const e of [].concat(c.evidence || [])) {
      if (!e || !String(e.quote || "").trim() || !sub.usable) continue;
      const sec = secs.find((x) => nameKey(x.name) === nameKey(e.file));
      // The file named is the one the quote is really in: the one the model gave when it is there, else where it was found.
      // A name that is no file of the bid stays blank, as before.
      if (found(e.quote, sub)) ev.push({ file: sec ? [sec, ...secs].find((x) => found(e.quote, x.norm))?.name || "" : "", quote: e.quote });
      else if (sec && sec.norm.usable && found(e.quote, sec.norm)) ev.push({ file: sec.name, quote: e.quote });
    }
    c.evidence = ev;
    if (c.hsmtQuote && req.usable && !found(c.hsmtQuote, req)) c.hsmtQuote = null;
    if (!ev.length) {
      if (c.status === "problem") { dropped++; continue; }
      if (c.status === "ok") { c.status = "unclear"; c.finding = `Chưa có trích dẫn kiểm được. ${c.finding}`; }
    }
    c.fix = String(c.fix || "");
    kept.push(c);
  }
  result.selfChecks = kept;
  if (dropped) notes.push(`Kiểm tra tự động: bỏ ${dropped} phát hiện của mục Tự kiểm hồ sơ vì không thấy câu trích nguyên văn trong HSDT.`);
  if (secs.length < 2 && !result.selfCheckNote) result.selfCheckNote = "Chỉ có một tệp HSDT (hoặc chữ dán): chưa kiểm chéo được giữa các tệp.";
  return notes;
}
function checkResult(meta, result, dir) {
  if (meta.kind === "supplier") return checkSupplier(result, dir);
  const kind = meta.kind;
  const unread = readJson(path.join(dir, "src-unread.json"), {});
  const read = (f) => (fs.existsSync(path.join(dir, f)) ? fs.readFileSync(path.join(dir, f), "utf8") : "");
  const req = sourceOf(read("src-req.txt")), sub = sourceOf(read("src-sub.txt"));
  const where = meta.ownReq ? "YCKT rút gọn" : "HSMT";
  const notes = [];
  if (kind === "analysis") {
    if (!req.usable) return [`Không kiểm chứng tự động được: ${where} chủ yếu là bản scan (AI đọc qua ảnh), cần đối chiếu lại với tệp gốc.`];
    const badQuote = [], badNum = [];
    for (const h of result.highlights || []) if (h.quote && !found(h.quote, req)) { badQuote.push(h.title); h.quote = null; }
    for (const s of [...(result.technicalSpecs || []), ...(result.qualificationRequirements || []), ...(result.contractTerms || [])]) {
      if (s.quote && !found(s.quote, req)) { s.quote = null; s.unverified = true; }
      const miss = numsOf(s.requirement).filter((n) => !req.nums.has(n));
      if (miss.length) { s.unverified = true; badNum.push(`${s.item || s.term || String(s.requirement || "").slice(0, 40)} (${miss.join(", ")})`); }
    }
    const tail = unread.req ? " (có thể nằm trong tệp scan chưa có chữ)" : "";
    if (badQuote.length) notes.push(`Kiểm tra tự động: ${badQuote.length} trích dẫn không thấy nguyên văn trong ${where}${tail} nên đã bỏ trích dẫn: ${badQuote.join("; ")}.`);
    if (badNum.length) notes.push(`Kiểm tra tự động: ${badNum.length} mục có con số không thấy trong ${where}${tail}, cần kiểm tra lại: ${badNum.join("; ")}.`);
    return notes;
  }
  // Đối chiếu / Đối chiếu TLKT
  const items = result.items || [];
  let reqOk = 0, subN = 0, subOk = 0;
  for (const i of items) {
    const flags = [];
    if (req.usable) {
      if (found(i.requirementQuote || i.requirement, req)) reqOk++;
      else { i.unverified = true; flags.push(`Không thấy nguyên văn yêu cầu này trong ${where}${unread.req ? " (có thể nằm trong tệp scan)" : ""}, cần kiểm tra lại.`); }
    }
    if (sub.usable && i.offered) {
      subN++;
      if (found(i.offered, sub)) subOk++;
      else if (unread.sub) flags.push("Nội dung chào không thấy nguyên văn trong phần có chữ của tài liệu (có thể nằm trong tệp scan).");
      else {
        flags.push("Nội dung chào không thấy nguyên văn trong tài liệu đã nộp.");
        if (i.status === "met" || i.status === "partial") { flags.push(`Trạng thái đổi từ "${i.status}" sang "unclear".`); i.status = "unclear"; }
      }
    } else if (!i.offered && (i.status === "met" || i.status === "partial")) {
      flags.push(`Không có trích dẫn tài liệu chào để chứng minh; trạng thái đổi từ "${i.status}" sang "unclear".`); i.status = "unclear";
    }
    if (flags.length) i.note = `⚠ ${flags.join(" ")}${i.note ? " " + i.note : ""}`;
  }
  let sc = { extra: [], commit: false };
  if (kind === "compare") { notes.push(...checkSelfChecks(result, req, sub, read("src-sub.txt"))); sc = selfCheckItems(result); }
  const base = scoreItems(items);
  Object.assign(result, scoreItems(items, sc.extra));
  if (sc.commit && result.verdict === "pass") result.verdict = "at_risk";
  delete result.selfCheckImpact;
  if (sc.extra.length || sc.commit) {
    const crit = sc.extra.filter((x) => x.critical).length, other = sc.extra.length - crit;
    result.selfCheckImpact = `Tự kiểm hồ sơ: ${[crit && `${crit} lỗi nghiêm trọng (tính như mục bắt buộc không đạt)`, other && `${other} vấn đề khác (tính như mục chưa đạt)`, sc.commit && "cam kết lệch HSMT (đã nằm trong bảng, kết luận không ở mức đạt)"].filter(Boolean).join("; ")}.` + (result.verdict !== base.verdict || result.overallScore !== base.overallScore ? ` Nếu không tính tự kiểm: ${base.overallScore} điểm.` : "");
  }
  const parts = [req.usable ? `${reqOk}/${items.length} yêu cầu thấy nguyên văn trong ${where}` : `phía yêu cầu không kiểm được (${where} là bản scan)`];
  if (sub.usable) parts.push(`${subOk}/${subN} nội dung chào thấy nguyên văn trong tài liệu đã nộp`);
  else parts.push("phía tài liệu chào không kiểm được (không có chữ)");
  result.summary = `${result.summary || ""} [Kiểm tra tự động: ${parts.join("; ")}. Điểm và kết luận tính từ trạng thái từng mục.]`.trim();
  return notes;
}
// ---------- Sync: the search's answer merged into feed/current (cut out of runSync unchanged, T5 2026-11-13) ----------
// feed: tenders of feed/current; found: { count, present: [TBMT], changed: [tender] } of search-extract.js (changed = new
// or with another sig). knownElsewhere(TBMT): seen / manual / tracked / deleted. nowMs: Date.now().
// -> { next (the new feed/current tenders, null = unchanged), fresh (new tenders to fetch), amended (notifyVersion went up:
// files fetched again, Phân tích again; Khoa, 2026-10-29), summary }.
function feedMerge(feed, found, { newOnly, knownElsewhere, nowMs }) {
  const amended = [];
  let fresh, summary;
      const inFeed = new Set(feed.map((t) => t.notifyNo));
      let next;
      if (newOnly) {
        const newest = feed.map((t) => t.publicDate || "").sort().pop() || "";
        fresh = found.changed.filter((t) => !inFeed.has(t.notifyNo) && !knownElsewhere(t.notifyNo) && (t.publicDate || "") > newest);
        next = fresh.length ? [...feed, ...fresh] : null;
        summary = fresh.length ? `${fresh.length} gói mới (${fresh.map((t) => t.notifyNo).join(", ")})` : "không có gói mới";
      } else {
        const by = new Map(found.changed.map((t) => [t.notifyNo, t]));
        const present = new Set(found.present);
        const updated = [], dropped = [];
        next = [];
        for (const t of feed) {
          if (by.has(t.notifyNo)) {
            const n = by.get(t.notifyNo);
            if (Number(n.notifyVersion) > Number(t.notifyVersion)) amended.push(n);
            // The portal answering with an older version than the feed holds does not take the newer one back.
            if (Number(n.notifyVersion) < Number(t.notifyVersion)) next.push(t); else { next.push(n); updated.push(t.notifyNo); }
            by.delete(t.notifyNo);
          }
          else if (present.has(t.notifyNo) || (t.bidCloseDate && Date.parse(t.bidCloseDate) > nowMs)) next.push(t);
          else dropped.push(t.notifyNo);
        }
        const added = [...by.values()];
        next.push(...added);
        fresh = added.filter((t) => !knownElsewhere(t.notifyNo));
        if (!added.length && !updated.length && !dropped.length) next = null;
        summary = [`${found.count} gói đang mở`, fresh.length ? `${fresh.length} gói mới (${fresh.map((t) => t.notifyNo).join(", ")})` : "không có gói mới",
          updated.length && `${updated.length} gói đổi thông tin`, dropped.length && `${dropped.length} gói đã đóng`,
          amended.length && `${amended.length} gói có bản sửa đổi (${amended.map((t) => `${t.notifyNo} bản ${t.notifyVersion}`).join(", ")}), tải lại tệp, cần Phân tích lại`].filter(Boolean).join(", ");
      }
  return { next, fresh, amended, summary };
}

// ---------- Gợi ý cấu hình tự động after Phân tích (cut out of autoConfigRow unchanged, T5 2026-11-13) ----------
// Why the automatic config request of a new tender is not sent: "power" (the analysis names no generator power), "service"
// (maintenance / repair / rent / supplies, not a purchase of sets: Khoa, 2026-11-12), or "" (send it). result null = no analysis.
function autoConfigSkip(bidName, result = null) {
  const texts = [bidName, result?.keyInfo?.generatorCapacity, ...(result?.generatorSets || []).map((s) => `${s.primeKva || s.standbyKva || 0} kVA ${s.primeKw || s.standbyKw || 0} kW`), ...(result?.technicalSpecs || []).map((x) => `${x.item || ""} ${x.requirement || ""}`)];
  if (result && !texts.some((t) => histPower(t).length)) return "power";
  if (isServiceTender(bidName, result)) return "service";
  return "";
}

// ---------- API key budget (the book .anthropic-api-spend.jsonl), cut out of apiBudget unchanged (T5 2026-11-13) ----------
// budgetText: .anthropic-api-budget.json ("" when none); spendText: the book ("" when none); at: the time (Date).
// settingsText (optional): .genbid-ai-settings.json, Cấu hình hệ thống on the web (settings/ai; Khoa 2026-11-13). Its
// switchAtUsd wins over the budget file; its spent {usd, at} (corrected by hand) replaces the book up to `at` when `at`
// is in this period: spent = usd + what the book has after `at`, and an "exhausted" before `at` no longer counts.
// othersText (optional): .genbid-api-others.json, what the other machines spent on the same key ({usd, exhausted, since,
// fixAt}, from the web's heartbeat answer; Get-ApiBudget in GenBid-Bot.ps1): added when it is of this period (same
// reset date) and the same hand correction.
function apiBudgetOf(budgetText, spendText, at, settingsText = "", othersText = "") {
  let b = { monthlyUsd: 100, resetDay: 2, switchAtUsd: 90 };
  try { b = { ...b, ...JSON.parse(String(budgetText).replace(/^﻿/, "")) }; } catch {}
  const s = parseJson(settingsText);
  if (Number(s?.switchAtUsd) > 0) b.switchAtUsd = Number(s.switchAtUsd);
  const now = at;
  let since = new Date(now.getFullYear(), now.getMonth(), b.resetDay);
  if (now < since) since = new Date(now.getFullYear(), now.getMonth() - 1, b.resetDay);
  const fix = s?.spent && Number(s.spent.usd) >= 0 && new Date(s.spent.at) >= since && new Date(s.spent.at) <= now ? s.spent : null;
  const from = fix ? new Date(fix.at) : since;
  let spent = fix ? Number(fix.usd) : 0, exhausted = false;
  try { // a line that is not a JSON object (broken, or valid JSON such as "null") is skipped, the lines after it still count
    for (const l of String(spendText).split(/\r?\n/)) {
      let e; try { e = JSON.parse(l); } catch { continue; }
      if (!e || typeof e !== "object") continue;
      if (!(fix ? new Date(e.t) > from : new Date(e.t) >= from)) continue;
      spent += (Number(e.usd) || 0) * (fix ? afterShare(e, from) : 1); if (e.exhausted) exhausted = true;
    }
  } catch {}
  const o = parseJson(othersText), ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  if (o && String(o.since || "").slice(0, 10) === ymd(since) && String(o.fixAt || "") === (fix ? new Date(fix.at).toISOString().slice(0, 19) + "Z" : "")) {
    spent += Number(o.usd) || 0;
    if (o.exhausted === true) exhausted = true;
  }
  return { ...b, since, spent: Math.round(spent * 100) / 100, exhausted, ok: !exhausted && spent < b.switchAtUsd };
}
// A run that was going when the spend was corrected by hand (t0 < at < t): Platform already counted the part before, so
// only the share of its time after `at` is added (Khoa 2026-11-13: 23 Tìm Thông Số started 09:38, corrected 10:03,
// ended 10:07–10:18, and their whole cost was added again). A line without t0 (older book) counts whole.
function afterShare(e, at) {
  const t0 = new Date(e.t0), t = new Date(e.t);
  if (!e.t0 || !(t0 < at) || !(t > t0)) return 1;
  return Math.min(1, Math.max(0, (t - at) / (t - t0)));
}
// API price per million tokens (Khoa 2026-11-13: "số tiền sử dụng API ... cần cập nhật mỗi khi sử dụng"): [input,
// output, cache read, cache write 5 min, cache write 1 h]. Opus 5.5 checked against a real result line (2.5240332 USD).
// A model not listed is priced as Opus 5.5; the run's total_cost_usd, when it comes, corrects the estimate.
const API_PRICE = {
  "claude-opus-5-5": [4, 20, 0.2, 5, 8], "claude-sonnet-5-5": [2, 10, 0.1, 2.5, 4],
  "claude-fable-5-2": [8, 40, 0.2, 10, 16], "claude-haiku-5-5": [0.1, 0.5, 0.01, 0.125, 0.2],
};
const WEB_SEARCH_USD = 0.01;
// Output tokens per character of what a run wrote (text + tool input), hidden thinking included: 1.04–1.33 on six
// Gợi ý cấu hình runs of 2026-11-13 (output_tokens of the result line / characters).
const OUT_PER_CHAR = 1.15;
// USD of one API message's usage.
function usageUsd(model, u) {
  if (!u) return 0;
  const p = API_PRICE[String(model || "").replace(/\[.*\]$/, "")] || API_PRICE["claude-opus-5-5"];
  const c = u.cache_creation || {}, h1 = Number(c.ephemeral_1h_input_tokens) || 0;
  const m5 = c.ephemeral_5m_input_tokens != null ? Number(c.ephemeral_5m_input_tokens) || 0 : Math.max(0, (Number(u.cache_creation_input_tokens) || 0) - h1);
  return ((Number(u.input_tokens) || 0) * p[0] + (Number(u.output_tokens) || 0) * p[1] + (Number(u.cache_read_input_tokens) || 0) * p[2]
    + m5 * p[3] + h1 * p[4]) / 1e6 + (Number(u.server_tool_use?.web_search_requests) || 0) * WEB_SEARCH_USD;
}
// The spend of one claude -p --output-format stream-json run, written to the spend book while it runs: every assistant
// message adds its token cost, and once the estimate is `step` USD above what was written, write(rec) gets the difference
// {usd, t0} (t0: when the part it covers began, for afterShare). A run killed half way (Tìm thông số "quá 40 phút",
// 2026-11-13: 22 runs, ~15 USD never written because only the result line was read) is still counted. finish() writes
// what is left: total_cost_usd of the result line when there is one (it may be below the estimate: then a negative
// line), else the estimate. Lines may carry config-bot's "[Ns] " prefix. stream-json repeats an assistant message once
// per content block with growing usage: each message id counts once, with its largest numbers.
function spendMeter(write, { step = 0.05, now = () => new Date(), start = now() } = {}) {
  const msgs = new Map();
  let est = 0, logged = 0, last = start, total = null, buf = "";
  const put = (usd) => {
    const r = Math.round(usd * 1e4) / 1e4;
    if (!r) return;
    const t = now();
    write({ usd: r, t0: last.toISOString() }, t); logged += r; last = t;
  };
  const line = (l) => {
    if (!l.includes('"type":"assistant"') && !l.includes('"type":"result"')) return;
    let j; try { j = JSON.parse(l.slice(l.indexOf("{"))); } catch { return; }
    if (j?.type === "result") { if (Number.isFinite(Number(j.total_cost_usd))) total = Number(j.total_cost_usd); return; }
    const m = j?.type === "assistant" && j.message;
    if (!m?.usage) return;
    const id = m.id || `n${msgs.size}`, old = msgs.get(id), u = { ...m.usage };
    if (old) for (const k of ["input_tokens", "output_tokens", "cache_read_input_tokens", "cache_creation_input_tokens"]) u[k] = Math.max(Number(u[k]) || 0, Number(old.u[k]) || 0);
    // stream-json gives output_tokens as at the message's start; what it wrote (text, tool input; one block per event)
    // tells the rest: OUT_PER_CHAR tokens a character, hidden thinking included.
    const chars = (old?.chars || 0) + (m.content || []).reduce((n, b) => n + (b.type === "text" ? String(b.text || "").length
      : b.type === "tool_use" ? JSON.stringify(b.input || {}).length : b.type === "thinking" ? String(b.thinking || "").length : 0), 0);
    const usd = usageUsd(m.model, { ...u, output_tokens: Math.max(Number(u.output_tokens) || 0, Math.round(chars * OUT_PER_CHAR)) });
    est += usd - (old?.usd || 0);
    msgs.set(id, { u, usd, chars });
    if (est - logged >= step) put(est - logged);
  };
  return {
    // Feeds stdout as it comes (any chunking).
    data(d) { buf += d; for (let i; (i = buf.indexOf("\n")) >= 0; buf = buf.slice(i + 1)) line(buf.slice(0, i)); },
    line,
    finish(rest = "") {
      if (buf) { line(buf); buf = ""; }
      if (rest) for (const l of String(rest).split(/\r?\n/)) line(l);
      const fin = total ?? est;
      if (Math.abs(fin - logged) >= 1e-4) put(fin - logged);
      return { usd: fin, logged, total, est };
    },
    get logged() { return logged; },
  };
}
const parseJson = (t) => { try { const j = JSON.parse(String(t || "").replace(/^﻿/, "")); return j && typeof j === "object" ? j : null; } catch { return null; } };
// The task of a request kind in Cấu hình hệ thống: Phân tích, Đối chiếu hồ sơ (HSDT and TLKT); others have none.
const AI_TASK_OF = { analysis: "analysis", compare: "compare", tlkt: "compare" };
// "plan" when Cấu hình hệ thống says the task goes on the monthly plan; else "api" (the API key while the budget allows).
function aiUseOf(settingsText, task) {
  return task && parseJson(settingsText)?.use?.[task] === "plan" ? "plan" : "api";
}
// Lĩnh vực trong Cấu hình hệ thống (settings/ai.fields; Khoa 14/11/2026: "trước mắt default chọn Máy phát điện, nếu sau
// này có lĩnh vực khác thì sẽ cào thêm các gói thầu khác trong lĩnh vực đó"). Mỗi lĩnh vực: các từ khoá tìm trên
// muasamcong. Thêm lĩnh vực = thêm một dòng ở đây và ở FIELDS của web/api/webreq.js + AI_FIELDS của web/index.html.
const FIELDS = { genset: { label: "Máy phát điện", keywords: ["máy phát điện"] } };
const FIELD_DEFAULT = ["genset"];
// The configured fields that exist here; none (no file, broken file, only unknown keys) → Máy phát điện.
function fieldsOf(settingsText) {
  const f = parseJson(settingsText)?.fields;
  const ok = Array.isArray(f) ? [...new Set(f.filter((k) => Object.hasOwn(FIELDS, k)))] : [];
  return ok.length ? ok : FIELD_DEFAULT;
}
// The muasamcong search texts of the configured fields, each once.
const searchTermsOf = (settingsText) => [...new Set(fieldsOf(settingsText).flatMap((k) => FIELDS[k].keywords))];
// One search result out of several (one per keyword): a tender found by two keywords counts once.
function mergeFound(parts) {
  const present = new Set(), changed = new Map();
  for (const p of parts) {
    for (const n of p.present || []) present.add(n);
    for (const t of p.changed || []) if (!changed.has(t.notifyNo)) changed.set(t.notifyNo, t);
  }
  return { count: present.size, present: [...present], changed: [...changed.values()] };
}

// Noise and fuel limits of an HSMT against what diesel sets can do (Khoa, 2026-11-13: "xác định ngưỡng độ ồn bình quân và
// tối đa có thể đạt được cho từng cấu hình máy để có thể cảnh báo bất thường khi phân tích. làm tương tự cho tiêu hao nhiên
// liệu"; the table was approved the same day). One row per band of prime kVA (upper bound, exclusive):
//   noise at 7 m with a canopy, 75 % load, dB(A): usual / best (super-silent canopy); at 1 m both are NOISE_1M higher;
//   fuel at 100 % load in L/h per prime kWe: usual / best; engine fuel in g/kWh (per kWm): usual / best.
// "Usual" is the median of the supplier tables (3,289 L/h rows of 62 suppliers, 2,228 g/kWh rows); "best" is the physical
// limit (engine about 190 g/kWh plus alternator and fan losses) and, for noise, the super-silent ranges of the makers.
// Both a limit tighter than "best" and one between "usual" and "best" are critical highlights, with their own titles
// (Khoa, 2026-11-13: the noise and fuel warnings are Quan trọng, not Thông tin); a looser one says nothing.
const NORM_BANDS = [
  [10, 70, 65, 0.34, 0.29, 270, 245], [30, 66, 60, 0.31, 0.27, 233, 210], [75, 68, 62, 0.28, 0.25, 215, 198],
  [150, 70, 64, 0.27, 0.245, 206, 192], [300, 72, 66, 0.265, 0.24, 205, 190], [500, 74, 68, 0.26, 0.235, 202, 190],
  [800, 76, 70, 0.26, 0.235, 203, 190], [1250, 78, 72, 0.26, 0.235, 203, 190], [2000, 80, 74, 0.255, 0.23, 204, 190],
  [Infinity, 82, 75, 0.25, 0.23, 199, 190],
];
const NOISE_1M = 9, NOISE_NO_LOAD = 2; // dB added at 1 m; dB a set is quieter running without load
// Specific consumption at part load against 100 %: [usual, best].
const FUEL_LOAD = { 100: [1, 1], 75: [1, 0.98], 50: [1.06, 1.03] };
const NORM_BY = "norm"; // marks the highlights of normHighlights, so a second pass replaces them
const normNum = (s) => { const t = String(s).trim(); return Number(/^\d{1,3}(\.\d{3})+$/.test(t) ? t.replace(/\./g, "") : t.replace(",", ".")); };
const normFmt = (n, d = 1) => String(+Number(n).toFixed(d)).replace(".", ",");
const NORM_STANDBY = /d[ựu]\s*ph[òo]ng|stand\s*-?by|\bESP\b/i, NORM_PRIME = /li[êe]n\s*t[ụu]c|prime|\bPRP\b|đ[ịi]nh\s*m[ứu]c/i;
const normKvas = (text) => [...String(text || "").matchAll(/(\d[\d.,]*)\s*(kva|kw)(?![a-z])/gi)].map((m) => Math.round(normNum(m[1].replace(/[.,]$/, "")) / (m[2].toLowerCase() === "kw" ? 0.8 : 1))).filter((x) => x >= 1 && x <= 5000);
// The prime kVA a requirement row is about: the size its item names, else the package's one size. `sure` is false when the
// figure may be a standby rating (fuel is then judged on figure / 1.1, the reading that raises fewer alarms).
function normPower(result, row) {
  const sets = setsOf(result.generatorSets).map((s) => ({ prime: s.primeKva || (s.primeKw ? s.primeKw / 0.8 : null), standby: s.standbyKva || (s.standbyKw ? s.standbyKw / 0.8 : null) })).filter((s) => s.prime || s.standby);
  const ofSet = (s) => (s.prime ? { kva: s.prime, sure: true } : { kva: s.standby / 1.1, sure: true });
  const inItem = [...new Set(normKvas(row.item))];
  if (inItem.length === 1) {
    const v = inItem[0], s = sets.find((x) => Math.round(x.prime) === v) || sets.find((x) => Math.round(x.standby) === v);
    if (s) return ofSet(s);
    if (NORM_STANDBY.test(row.item) && !NORM_PRIME.test(row.item)) return { kva: v / 1.1, sure: true };
    return { kva: v, sure: NORM_PRIME.test(row.item) };
  }
  if (inItem.length > 1) return null;
  if (sets.length === 1) return ofSet(sets[0]);
  if (sets.length > 1) return null;
  const cap = String(result.keyInfo?.generatorCapacity || ""), k = [...new Set(normKvas(cap))].sort((a, b) => a - b);
  if (k.length === 1) return NORM_STANDBY.test(cap) && !NORM_PRIME.test(cap) ? { kva: k[0] / 1.1, sure: true } : { kva: k[0], sure: NORM_PRIME.test(cap) };
  if (k.length === 2 && k[1] / k[0] <= 1.3) return { kva: k[0], sure: true };
  return null;
}
const NOISE_ROW = /đ[ộo]\s*[ồo]n|dB\s*\(?A|\bdBA\b|noise/i;
const FUEL_ROW = /ti[êe]u\s*(hao|th[ụu])\s*(nhi[êe]n\s*li[ệe]u|d[ầa]u)|su[ấa]t\s*ti[êe]u\s*hao|m[ứu]c\s*ti[êe]u\s*(hao|th[ụu])|fuel\s*consumption/i, NOT_FUEL_ROW = /nh[ớo]t|b[ôo]i\s*tr[ơo]n|lub/i;
const NOT_DIESEL = /(?<![\p{L}\p{N}])x[ăa]ng(?![\p{L}\p{N}])|gasoline|petrol|\bLPG\b|\bCNG\b|kh[íi]\s*(t[ựu]\s*nhi[êe]n|gas|đ[ốo]t)|biogas|inverter/iu;
// The noise limits of a row as [{ db, dist }]: per distance (1 m, 7 m) the loosest figure the row gives, "± n" added
// ("≤ 75 (10 điểm); ≤ 70 (20 điểm)" is 75; "69 dB(A) ±3" and "≤ 69dB (sai lệch +3dB)" are 72). A row with no distance, or another one, gives nothing.
function noiseLimits(text) {
  const s = String(text || ""), dbs = [], dists = [], loose = (s.match(/(?:sai\s*l[ệe]ch|dung\s*sai)\s*[:(]?\s*[±+]?\s*(\d)(?!\d)/i) || [])[1];
  for (const m of s.matchAll(/(\d{2,3}(?:[.,]\d)?)\s*(?:[±+]\s*(\d)\s*)?(?:dB|đề\s*xi|decibel)(?:\s*\(?A\)?)?(?:\s*[±+]\s*(\d)(?!\d))?/gi)) {
    const v = normNum(m[1]); if (v >= 40 && v <= 125) dbs.push({ v: v + Number(m[2] || m[3] || loose || 0), at: m.index });
  }
  for (const m of s.matchAll(/(\d+(?:[.,]\d+)?)\s*(m|mét|met|meter|metre)(?![\p{L}\p{N}])/giu)) dists.push({ v: normNum(m[1]), at: m.index });
  if (!dbs.length || !dists.length) return [];
  const by = new Map();
  // Several distances: the row puts each either before its figure ("tại 7m: 75 dB, tại 1m: 85 dB") or after it, as the first does.
  const before = dists[0].at < dbs[0].at;
  for (const d of dbs) {
    const side = before ? dists.filter((x) => x.at < d.at).pop() : dists.find((x) => x.at > d.at), near = side || (before ? dists[0] : dists[dists.length - 1]);
    by.set(near.v, Math.max(by.get(near.v) || 0, d.v));
  }
  return [...by].filter(([dist]) => dist === 1 || dist === 7).map(([dist, db]) => ({ db, dist }));
}
// The fuel limits of a row as [{ load, lph }] or [{ load, gkwh }]: one figure with at most one load (no load named is
// 100 %, the reading that allows most), or as many figures as loads, in order. A row that names its own kW gives nothing.
function fuelLimits(text) {
  const s = String(text || "");
  if (/\d\s*kw(?![a-z])/i.test(s.replace(/g\s*\/\s*\(?\s*kw\W{0,2}h\w*\)?/gi, " "))) return [];
  const loads = [...s.matchAll(/(\d{2,3})\s*%/g)].map((m) => Number(m[1])).filter((x) => [25, 50, 75, 100, 110].includes(x));
  const tol = /[±+]\s*5\s*%|dung\s*sai\s*5\s*%/i.test(s) ? 1.05 : 1;
  const lph = [...s.matchAll(/(\d+(?:[.,]\d+)?)\s*(?:l[íi]t|l)\s*\/\s*(?:gi[ờo]|h(?:r|our)?)(?![\p{L}\p{N}])/giu)].map((m) => normNum(m[1]) * tol);
  const gk = [...s.matchAll(/(\d+(?:[.,]\d+)?)\s*g\s*\/\s*\(?\s*kw/gi)].map((m) => normNum(m[1]) * tol);
  const pair = (vals, key) => (vals.length === 1 && loads.length <= 1 ? [{ load: loads[0] || 100, [key]: vals[0] }] : vals.length > 1 && vals.length === loads.length ? vals.map((v, i) => ({ load: loads[i], [key]: v })) : []);
  return [...pair(lph, "lph"), ...(lph.length ? [] : pair(gk, "gkwh"))].filter((x) => FUEL_LOAD[x.load]);
}
// The highlights for noise and fuel limits outside what diesel sets do. Figures come from the HSMT rows of technicalSpecs;
// the thresholds are ours, and each highlight says so. Gasoline / gas packages and rows of unknown size give nothing.
function normHighlights(result) {
  const specs = Array.isArray(result?.technicalSpecs) ? result.technicalSpecs.filter((t) => t && typeof t === "object") : [];
  if (specs.some((t) => NOT_DIESEL.test(`${t.item || ""} ${t.requirement || ""}`)) || NOT_DIESEL.test(String(result?.keyInfo?.generatorCapacity || ""))) return [];
  const out = [], seen = new Set();
  const add = (key, t, severity, title, detail, recommendation) => {
    if (seen.has(key)) return; seen.add(key);
    out.push({ severity, category: "technical", title, detail: `${detail} Ngưỡng so sánh là mức tham chiếu của GenBid cho tổ máy diesel, không phải nội dung HSMT.`, quote: t.quote || null, reference: t.reference || null, recommendation, by: NORM_BY });
  };
  for (const t of specs) {
    const text = `${t.item || ""} | ${t.requirement || ""}`, isNoise = NOISE_ROW.test(text), isFuel = FUEL_ROW.test(text) && !NOT_FUEL_ROW.test(String(t.item || ""));
    if (!isNoise && !isFuel) continue;
    const p = normPower(result, t); if (!p) continue;
    const band = NORM_BANDS.find((b) => p.kva < b[0]), size = `${normFmt(p.kva, 0)} kVA${p.sure ? " liên tục" : ""}`;
    if (isNoise) for (const { db, dist } of noiseLimits(text)) {
      const add1 = (dist === 1 ? NOISE_1M : 0) - (/kh[ôo]ng\s*t[ảa]i|no\s*-?\s*load/i.test(text) ? NOISE_NO_LOAD : 0), usual = band[1] + add1, best = band[2] + add1;
      if (db >= usual) continue;
      const at = `${normFmt(db)} dB(A) tại ${dist} m`, ref = `tổ máy khoảng ${size} có vỏ chống ồn thường đạt khoảng ${usual} dB(A), vỏ siêu chống ồn tốt nhất khoảng ${best} dB(A) tại ${dist} m`;
      if (db < best) add(`n|${Math.round(p.kva)}|${dist}|${db}`, t, "critical", `Độ ồn yêu cầu (${at}) chặt hơn mức máy đạt được`, `HSMT yêu cầu ${at}; ${ref}.`, "Khuyến nghị: gửi câu hỏi làm rõ khoảng cách đo, mức tải và cách đo; nếu giữ nguyên thì phải có vỏ siêu chống ồn đặt riêng và xác nhận bằng văn bản của nhà sản xuất trước khi chào.");
      else add(`n|${Math.round(p.kva)}|${dist}|${db}`, t, "critical", `Độ ồn yêu cầu (${at}) thấp hơn mức bình quân`, `HSMT yêu cầu ${at}; ${ref}.`, "Khuyến nghị: chọn vỏ siêu chống ồn và xin nhà cung cấp số đo độ ồn đúng khoảng cách và mức tải của HSMT.");
    }
    if (isFuel) for (const x of fuelLimits(text)) {
      const [fu, fb] = FUEL_LOAD[x.load], onStandby = NORM_STANDBY.test(text) && !NORM_PRIME.test(text);
      const kw = (p.sure ? p.kva : p.kva / 1.1) * 0.8 * (onStandby ? 1.1 : 1) * (x.load / 100);
      const key = `f|${Math.round(p.kva)}|${x.load}|${x.lph ?? x.gkwh}`;
      if (x.lph != null) {
        const r = x.lph / kw, usual = band[3] * fu, best = band[4] * fb;
        if (!(r > 0.12) || r >= usual) continue;
        const said = `${normFmt(x.lph, 2)} L/h ở ${x.load}% tải`, ref = `tổ máy khoảng ${size} thường tiêu hao khoảng ${normFmt(usual * kw)} L/h, động cơ tốt nhất khoảng ${normFmt(best * kw)} L/h ở mức tải này`;
        if (r < best) add(key, t, "critical", `Tiêu hao nhiên liệu yêu cầu (${said}) thấp hơn mức máy đạt được`, `HSMT cho phép tối đa ${said}; ${ref}.`, "Khuyến nghị: gửi câu hỏi làm rõ mức tải, loại công suất (liên tục hay dự phòng) và dung sai; kiểm lại con số có phải chép từ một model cụ thể không.");
        else add(key, t, "critical", `Tiêu hao nhiên liệu yêu cầu (${said}) thấp hơn mức bình quân`, `HSMT cho phép tối đa ${said}; ${ref}.`, "Khuyến nghị: chỉ một số động cơ đạt; đối chiếu bảng tiêu hao của nhà sản xuất đúng mức tải trước khi chọn cấu hình.");
      } else {
        const usual = band[5] * fu, best = band[6] * fb;
        if (!(x.gkwh > 120) || x.gkwh >= usual) continue;
        const said = `${normFmt(x.gkwh)} g/kWh ở ${x.load}% tải`, ref = `động cơ cho tổ máy khoảng ${size} thường khoảng ${normFmt(usual, 0)} g/kWh, tốt nhất khoảng ${normFmt(best, 0)} g/kWh`;
        if (x.gkwh < best) add(key, t, "critical", `Suất tiêu hao nhiên liệu yêu cầu (${said}) thấp hơn mức động cơ đạt được`, `HSMT cho phép tối đa ${said}; ${ref}.`, "Khuyến nghị: gửi câu hỏi làm rõ con số tính trên công suất cơ hay công suất điện, mức tải và dung sai.");
        else add(key, t, "critical", `Suất tiêu hao nhiên liệu yêu cầu (${said}) thấp hơn mức bình quân`, `HSMT cho phép tối đa ${said}; ${ref}.`, "Khuyến nghị: chỉ một số động cơ đạt; đối chiếu datasheet động cơ đúng mức tải trước khi chọn cấu hình.");
      }
    }
  }
  return out;
}
// The highlights of an analysis with those of normHighlights put in (in place of the ones an earlier pass put in).
const withNormHighlights = (result) => [...(Array.isArray(result?.highlights) ? result.highlights : []).filter((h) => h?.by !== NORM_BY), ...normHighlights(result)];

// ---------- archives (.rar, .zip, .7z) the bot unpacks to read (archiveText of genbid-sync.js; Publish 19/11/2026) ----------
// An archive is listed before it is unpacked: more entries or more bytes than this, or an entry that would land outside the
// folder, and it is not unpacked at all (a reason is noted). files / depth: documents read inside, archives inside archives.
// files was 30 (since the first import of the bot, no reason recorded): a tender with 42 and one with 48 files lost their last
// 12 and 18 (IB2500441397, IB2600576655, 20/11/2026). Now equal to entries: the listing refusal above is the guard against a
// bomb, so every file of an archive that may be unpacked is read. What is read first: archiveOrder.
const ARCHIVE_LIMITS = { entries: 500, bytes: 1024 ** 3, files: 500, depth: 1 };
// Order to read the files of an archive: files that already carry text (.docx .xlsx .doc .pdf with a text layer, nested
// archives) first, scans and pictures (OCR, slow) after, so that whatever stops the reading late costs scans, not text.
// items: [{ p: path, scan: bool }]. Stable: names keep their order inside each group.
const archiveOrder = (items) => [...items.filter((i) => !i.scan), ...items.filter((i) => i.scan)];
// readNote of an OCR that failed and left no text: "OCR lỗi (<what the OCR said, short>), chưa đọc".
const ocrFailNote = (err) => `OCR lỗi${String(err || "").trim() ? ` (${String(err).trim().replace(/\s+/g, " ").slice(0, 100)})` : ""}, chưa đọc`;
// Names of the files not read when an archive holds more than limit.files: "a, b, c ... (+N)".
const unreadList = (names, max = 8) => names.slice(0, max).join(", ") + (names.length > max ? ` ... (+${names.length - max})` : "");
// An entry name that would be written outside the folder: absolute ("/x", "C:\x", "\\srv\x") or with a ".." part.
const unsafeEntry = (name) => { const n = String(name || "").replace(/\\/g, "/"); return n.startsWith("/") || /^[a-z]:/i.test(n) || n.split("/").includes(".."); };
// `unrar lt -p-` (technical list): blocks of "Name: <name>", "Type: File|Directory|...", "Size: <bytes>".
function unrarList(out) {
  const list = [];
  for (const line of String(out || "").split(/\r?\n/)) {
    const m = line.match(/^\s*(Name|Type|Size):\s?(.*)$/);
    if (!m) continue;
    if (m[1] === "Name") list.push({ name: m[2], size: 0, dir: false });
    else if (list.length && m[1] === "Type") list[list.length - 1].dir = /^Directory/i.test(m[2].trim());
    else if (list.length && m[1] === "Size") list[list.length - 1].size = Number(m[2].trim()) || 0;
  }
  return list;
}
// `tar -tvf` (bsdtar, Windows tar.exe too): "-rw-r--r--  0 0      0        1234 Nov 19 17:41 name".
function tarList(out) {
  return String(out || "").split(/\r?\n/).map((l) => l.match(/^([dlhcbps-])[rwxsStT-]{9}\S*\s+\d+\s+\S+\s+\S+\s+(\d+)\s+\S+\s+\d+\s+[\d:]+\s(.+)$/))
    .filter(Boolean).map(([, t, size, name]) => ({ name: name.replace(/ -> .*$|link to .*$/, ""), size: Number(size), dir: t === "d", link: t === "l" || t === "h" }));
}
// Why a listed archive is not unpacked ("" when it may be).
function archiveRefusal(list, lim = ARCHIVE_LIMITS) {
  const bad = list.find((e) => unsafeEntry(e.name));
  if (bad) return `có mục đường dẫn ra ngoài thư mục (${bad.name.slice(0, 80)}), không giải nén`;
  if (list.length > lim.entries) return `có ${list.length} mục, quá giới hạn ${lim.entries}, không giải nén`;
  const bytes = list.reduce((s, e) => s + (e.size || 0), 0);
  if (bytes > lim.bytes) return `giải nén ra ${Math.round(bytes / 1048576)} MB, quá giới hạn ${Math.round(lim.bytes / 1048576)} MB, không giải nén`;
  return "";
}
// UnRAR's exit codes (RARLAB unrar, documented in rar.txt). 1 (warning) comes with errors on a truncated archive ("Unexpected
// end of archive", the files before the break are unpacked): noted, what came out is still read.
const UNRAR_EXIT = { 1: "tệp nén có lỗi (hỏng hoặc thiếu một phần)", 2:"tệp nén hỏng", 3: "tệp nén hỏng (sai CRC)", 4: "tệp nén bị khoá", 5: "không ghi được tệp giải nén", 6: "không mở được tệp nén",
  7: "lệnh giải nén sai", 8: "không đủ bộ nhớ", 9: "không tạo được tệp giải nén", 10: "không có tệp nào", 11: "có mật khẩu", 255: "giải nén bị dừng" };
const unrarFail = (status) => (status == null ? "giải nén quá thời gian" : status > 0 ? UNRAR_EXIT[status] || `giải nén lỗi (mã ${status})` : "");
// tar (libarchive) says why on stderr.
function tarFail(status, stderr) {
  const s = String(stderr || "");
  if (/passphrase|encrypt/i.test(s)) return "có mật khẩu";
  if (status == null) return "giải nén quá thời gian";
  if (!status) return "";
  const l = s.split(/\r?\n/).map((x) => x.replace(/^tar(\.exe)?:\s*/i, "").trim()).find(Boolean);
  return `tệp nén hỏng hoặc không đọc được${l ? ` (${l.slice(0, 120)})` : ""}`;
}
// bsdtar cannot decrypt a ZIP with AES-encrypted contents: it lists the entries, then writes files of NUL bytes without an error
// (found in the Sandbox trial 2026-11-20). A file whose first 64 KB are all NUL is not a readable document: archiveText drops
// it and notes "có mật khẩu". `head` is the first bytes of the file, `size` its full size.
function isNulFile(head, size) {
  if (!size || !head || !head.length) return false;
  for (let i = 0; i < head.length; i++) if (head[i] !== 0) return false;
  return true;
}
// A PDF read without OCR (Publish): left for OCR at Phân tích when it has 5+ pages and 30%+ of them nearly empty (scans),
// when its text layer is a broken font (garbled, ocr-pdf.js), or when it gives almost nothing. pdftotext ends every page
// with a form feed. Same rule as Get-FileText of Publish-GenBidHsmt.ps1, plus the "almost nothing" case.
function pdfNeedsOcr(text, garbled = () => false) {
  const t = String(text || ""), pages = t.split("\f").slice(0, -1);
  const empty = pages.filter((p) => p.replace(/\s/g, "").length < 60).length;
  return (pages.length >= 5 && empty / pages.length >= 0.3) || garbled(t) || t.replace(/\s/g, "").length <= 40;
}

// Writing many rows to /api/ingest (ocrHsmt: a tender read from a big archive gave ~3.4 million characters in ONE request:
// HTTP 413 FUNCTION_PAYLOAD_TOO_LARGE, 2026-11-19). A Vercel function takes at most 4.5 MB of body; Publish-GenBidHsmt.ps1
// already sends at most 15 text chunks (~3 MB) per call. Same here: at most 15 rows and 3,000,000 UTF-8 bytes of JSON per
// batch (api/ingest.js itself takes 1-200 rows). A single row larger than the limit goes alone (cannot be split).
const WRITE_BATCH = { rows: 15, bytes: 3000000 };
function batchRows(rows, { rows: maxRows, bytes: maxBytes } = WRITE_BATCH) {
  const out = []; let cur = [], size = 0;
  for (const r of rows.filter(Boolean)) {
    const n = Buffer.byteLength(JSON.stringify(r), "utf8");
    if (cur.length && (cur.length >= maxRows || size + n > maxBytes)) { out.push(cur); cur = []; size = 0; }
    cur.push(r); size += n;
  }
  if (cur.length) out.push(cur);
  return out;
}

// A scheduled Sync that fails is tried again inside the same process (Khoa 24/11/2026): the sandbox stops 5 minutes after
// its last round, so a later retry might never happen there. waits[i] = ms before try i + 2.
const SYNC_RETRY_WAITS = [30e3, 120e3];
async function withRetries(fn, { waits = [], sleep, onRetry } = {}) {
  for (let i = 0; ; i++) {
    try { return await fn(i); }
    catch (e) {
      if (i >= waits.length) throw e;
      if (onRetry) onRetry(e, i + 1, waits[i]);
      await sleep(waits[i]);
    }
  }
}
// sync-fail-<time>.png / .txt beyond the newest `keep` rounds (names sort by time).
function failShotsToDrop(names, keep = 10) {
  const re = /^(sync-fail-[\d-]+)\.(png|txt)$/;
  const bases = [...new Set(names.map((n) => re.exec(n)?.[1]).filter(Boolean))].sort().reverse();
  const old = new Set(bases.slice(keep));
  return names.filter((n) => old.has(re.exec(n)?.[1]));
}
// A translation request folder: part-<i>.txt written by prep, result-<i>.json by the model. have = the results in part
// order, missing = the part numbers with no result (a round stopped midway: nothing of it is published).
function translationParts(names) {
  const num = (re) => names.map((n) => re.exec(n)?.[1]).filter((x) => x !== undefined).map(Number).sort((a, b) => a - b);
  const results = num(/^result-(\d+)\.json$/), got = new Set(results);
  return { have: results.map((i) => `result-${i}.json`), missing: num(/^part-(\d+)\.txt$/).filter((i) => !got.has(i)) };
}
// What a Sync still owes the new tenders once the feed lists them (file downloads, automatic Phân tích): kept on this PC
// until done, so a Sync that stops half way is finished by the next one. files = file requests, auto = tenders (with `at`).
// A new entry replaces the saved one of the same tender; saved ones older than `days` are dropped.
function syncTodo(saved, files, auto, nowMs, days = 3) {
  const merge = (old, add, key, time) => [...(old || []).filter((x) => nowMs - Date.parse(x?.[time] || "") <= days * 864e5 && !add.some((a) => a[key] === x[key])), ...add];
  return {
    files: merge(saved?.files, files, "key", "requestedAt"),
    auto: merge(saved?.auto, auto.map((t) => ({ ...t, at: new Date(nowMs).toISOString() })), "notifyNo", "at"),
  };
}
// The schedule file after a scheduled Sync of `slot` succeeded: that slot needs no more tries (GenBid-Bot.ps1 sets retry first).
function scheduleAfterOk(s, slot) {
  if (!s?.retry || s.retry.slot !== slot) return s;
  const { retry, ...rest } = s;
  return rest;
}

// ---------- Phân tích: result.json bọc theo dạng tài liệu web (IB2600601829, 30/11/2026) ----------
// Đầu analysis-prompt.md tả tài liệu web {"status","result":<ANALYSIS_SHAPE>,"notes","analyzedAt","by"}; có lượt agent ghi
// result.json theo dạng đó thay vì chính ANALYSIS_SHAPE. Bot bọc thêm một lớp nên web không thấy keyInfo / generatorSets:
// công suất "Chưa rõ", Gợi ý cấu hình tự động bị bỏ ("không nêu công suất"). Gỡ các lớp bọc (tối đa 3); lớp bọc chỉ có
// khoá của tài liệu web (cả highlights / generatorSets mà bot tự thêm). Không còn trường nào của ANALYSIS_SHAPE → error.
// -> { result, notes (notes của lớp bọc), wrapped (số lớp đã gỡ), error ("" = dùng được) }.
const ANALYSIS_FIELDS = ["summary", "keyInfo", "generatorSets", "technicalSpecs", "contractTerms", "qualificationRequirements", "highlights", "requiredDocuments", "restrictiveClauses", "questionsForClarification"];
const ANALYSIS_WRAP_KEYS = new Set(["status", "result", "notes", "analyzedAt", "by", "highlights", "generatorSets", "basis", "error"]);
const isPlainObj = (o) => !!o && typeof o === "object" && !Array.isArray(o);
function unwrapAnalysis(raw) {
  let result = raw, wrapped = 0;
  const notes = [];
  while (wrapped < 3 && isPlainObj(result) && !isPlainObj(result.keyInfo) && isPlainObj(result.result) && Object.keys(result).every((k) => ANALYSIS_WRAP_KEYS.has(k))) {
    if (Array.isArray(result.notes)) notes.push(...result.notes.filter((x) => typeof x === "string" && x.trim()));
    result = result.result;
    wrapped++;
  }
  const error = !isPlainObj(result) ? "result.json không phải một đối tượng phân tích"
    : !ANALYSIS_FIELDS.some((k) => k !== "generatorSets" && k !== "highlights" && result[k] != null) ? "result.json không có trường nào của bản phân tích (keyInfo, summary, technicalSpecs...)"
    : analysisEmpty(result);
  return { result, notes, wrapped, error };
}

// ---------- Bản phân tích RỖNG (Khoa 01/12/2026: "Đã phân tích" mà 0 mục, 0 thông số thì là lỗi) ----------
// Rỗng = đúng dạng ANALYSIS_SHAPE nhưng không có gì đọc từ hồ sơ: keyInfo không có giá trị nào (ngoài bidName, notifyNo,
// investor, procuringEntity chép từ đề bài), generatorSets không có số
// công suất nào, và mọi danh sách (technicalSpecs, contractTerms, qualificationRequirements, highlights, requiredDocuments,
// restrictiveClauses, questionsForClarification) không có mục nào có chữ. Một mình summary KHÔNG đủ (agent hay viết
// "không đọc được tệp..." vào đó). Kiểm TRƯỚC khi bot tự thêm highlights (withNormHighlights).
// -> "" (có nội dung) hoặc lý do lỗi (ghi lên analysisreq.error, web hiện lỗi + nút thử lại).
// web/index.html analysisEmptyWhy là bản sao của luật này: sửa cả hai.
const ANALYSIS_LISTS = ["technicalSpecs", "contractTerms", "qualificationRequirements", "highlights", "requiredDocuments", "restrictiveClauses", "questionsForClarification"];
const hasText = (v) => typeof v === "string" ? v.trim() !== "" && !/^(null|undefined|n\/a|-+)$/i.test(v.trim())
  : typeof v === "number" ? Number.isFinite(v)
  : Array.isArray(v) ? v.some(hasText)
  : isPlainObj(v) ? Object.values(v).some(hasText) : false;
const POWER_KEYS = ["primeKva", "standbyKva", "primeKw", "standbyKw"];
// Bốn trường định danh của keyInfo là thứ agent chép được từ đề bài mà không đọc hồ sơ: một mình chúng không tính là nội dung
// (đo 01/12/2026 trên 1.300 bản done của doc-cache: 0 bản đổi từ có nội dung sang rỗng). web/index.html ANA_IDENT_KEYS: sửa cả hai.
const IDENT_KEYS = new Set(["bidName", "notifyNo", "investor", "procuringEntity"]);
function analysisEmpty(r) {
  if (!isPlainObj(r)) return "result.json không phải một đối tượng phân tích";
  if (isPlainObj(r.keyInfo) && Object.entries(r.keyInfo).some(([k, v]) => !IDENT_KEYS.has(k) && hasText(v))) return "";
  if ([].concat(r.generatorSets || []).some((g) => isPlainObj(g) && POWER_KEYS.some((k) => Number(g[k]) > 0))) return "";
  if (ANALYSIS_LISTS.some((k) => Array.isArray(r[k]) && r[k].some(hasText))) return "";
  const s = typeof r.summary === "string" ? r.summary.trim().replace(/\s+/g, " ") : "";
  return `bản phân tích rỗng: agent không ghi thông tin chung, thông số, yêu cầu hay điểm cần chú ý nào${s ? ` (tóm tắt của agent: "${s.slice(0, 160)}")` : ""}`;
}

// ---------- Lưới an toàn của chuỗi tự động sau Sync (Khoa 01/12/2026, IB2600601829) ----------
// Gói máy phát MỚI (đăng ≤ `days` ngày, chưa đóng, đã có tệp HSMT trên web) mà chuỗi Phân tích → Gợi ý cấu hình bị đứt:
// - chưa từng có yêu cầu Phân tích (lượt Sync chết trước autoRequests, máy tắt giữa chừng...) → gửi Phân tích;
// - yêu cầu Phân tích đã trả lời mà không có bản phân tích (lỗi, hết hạn mức...), trả lời cách đây ≥ errorWaitMs → gửi lại;
// - có bản phân tích nhưng agent ghi bọc theo dạng tài liệu web (unwrapAnalysis) nên Gợi ý cấu hình tự động bị bỏ, và chưa
//   có yêu cầu Gợi ý cấu hình nào → gửi Gợi ý cấu hình (không chạy lại Phân tích).
// Mỗi gói tối đa maxTries lần trên một máy (tries: { TBMT: số lần }), để gói lỗi mãi không tốn lượt agent mỗi lần Sync.
// tenders: feed/current; docs: { analysis, analysisreq, hsmt, configreq } (TBMT → data); skip: TBMT vừa gửi ở lượt này.
// -> [{ key, tender, action: "analysis" | "config", why }]
function missedAuto(tenders, docs, { nowMs, isAuto, skip = new Set(), tries = {}, days = 7, maxTries = 2, errorWaitMs = 3 * 3600e3 }) {
  const out = [];
  const at = (s) => { const v = Date.parse(s || ""); return Number.isFinite(v) ? v : NaN; };
  for (const t of tenders || []) {
    const key = t?.notifyNo;
    if (!key || !/^IB/.test(key) || skip.has(key) || !isAuto(t.bidName)) continue;
    const pub = at(t.publicDate);
    if (!(nowMs - pub <= days * 864e5)) continue;
    if (Number.isFinite(at(t.bidCloseDate)) && at(t.bidCloseDate) <= nowMs) continue;
    if (t.status === "cancelled") continue;
    if (!docs.hsmt?.[key]?.files?.length) continue;
    if ((tries[key] || 0) >= maxTries) continue;
    const req = docs.analysisreq?.[key];
    if (req?.requestedAt && !((req.doneAt || "") >= req.requestedAt)) continue; // đang chờ
    const a = docs.analysis?.[key];
    if (!(a?.status === "done" && a.result)) {
      if (!req) out.push({ key, tender: t, action: "analysis", why: "chưa có yêu cầu Phân tích" });
      else if (req.doneAt && nowMs - at(req.doneAt) >= errorWaitMs) out.push({ key, tender: t, action: "analysis", why: req.error ? `Phân tích lỗi: ${String(req.error).slice(0, 120)}` : "Phân tích không có kết quả" });
      continue;
    }
    const u = unwrapAnalysis(a.result);
    // Bản đã đăng mà rỗng (trước 01/12/2026 bot đăng cả bản rỗng): như Phân tích lỗi, gửi lại sau errorWaitMs.
    if (u.error) {
      const since = Math.max(at(a.analyzedAt) || 0, at(req?.doneAt) || 0);
      if (since && nowMs - since >= errorWaitMs) out.push({ key, tender: t, action: "analysis", why: `bản phân tích đã đăng không dùng được: ${u.error.slice(0, 120)}` });
      continue;
    }
    if (u.wrapped && !u.error && !docs.configreq?.[key] && autoConfigSkip(t.bidName, u.result) === "")
      out.push({ key, tender: t, action: "config", why: "bản phân tích bọc lớp nên Gợi ý cấu hình tự động bị bỏ" });
  }
  return out;
}

// R321 (nhóm A, 09/12/2026): mỗi lần ghi lại chữ HSMT dùng một bộ id MỚI `hsmttext/<TBMT>_<textSet>_<i>`, rồi mới ghi
// hsmt/<TBMT> mang `textSet`; ghi dở giữa chừng thì danh sách cũ vẫn trỏ bộ cũ còn nguyên (trước: ghi đè <TBMT>_<i> tại chỗ
// nên lỗi giữa chừng để lẫn hai bản). Danh sách không có `textSet` (bản cũ) đọc id cũ `<TBMT>_<i>`. Cùng luật ở web/index.html
// (`hsmtTextId`), suppliers/config-bot.mjs, Publish-GenBidHsmt.ps1: sửa một chỗ thì sửa cả bốn.
function hsmtTextId(key, hsmt, i) {
  return hsmt && hsmt.textSet ? `${key}_${hsmt.textSet}_${i}` : `${key}_${i}`;
}
const newTextSet = (now = Date.now()) => "t" + Number(now).toString(36);
// The ids of the chunks a manifest points to (to delete an older set once the new manifest is saved).
const hsmtTextIds = (key, hsmt) => Array.from({ length: (hsmt && hsmt.textChunks) || 0 }, (_, i) => hsmtTextId(key, hsmt, i));

// ---------- Nguồn chữ của mục "Yêu cầu kỹ thuật hay gặp" (màn Chủ đầu tư), làm trong Sync hằng ngày (Khoa 12/12/2026 qua điều phối) ----------
// Nguồn của mục: bidhist config.text (Chương V bot đọc), cột xuất xứ yêu cầu của hàng trúng, Phân tích, và reqtext/<TBMT> (Chương V
// mà Sync đã đọc trong thông báo mời thầu của gói MỚI, không mở thêm trang). KHÔNG lịch tháng, KHÔNG AI. Gói cũ thiếu chữ: tối đa
// REQ_BACKFILL_MAX gói sau mỗi Sync; hết thì tự dừng; tệp không đọc được 2 lần thì ghi dấu `config.unreadable`, không thử mãi.
const hasReqOrigin = (d) => (d?.lots || []).some((l) => (l?.goods || []).some((g) => String(g?.reqOrigin || "").trim()));
// Gói thiếu chữ yêu cầu: không config.text, không cột xuất xứ yêu cầu, không Phân tích (anaIds: id của analysis/<TBMT>), không reqtext.
const reqTextMissing = (d, anaIds, reqIds) => !String(d?.config?.text || "").trim() && !hasReqOrigin(d) && !anaIds?.has?.(d?.notifyNo) && !reqIds?.has?.(d?.notifyNo);
const REQ_BACKFILL_MAX = 10, REQ_UNREADABLE_TRIES = 2;
// Chương V gói cũ trong Sync: ngân sách mỗi Sync; "lỗi cả lượt" (mất mạng) chỉ xét khi lượt có đủ ngần ấy gói (soát 12/12/2026 N1).
const REQ_ROUND_MS = 5 * 60e3, REQ_ROUND_MIN = 3;
// Có Lấy tệp / Sync đang chờ thì nhường (lượt Chương V gói cũ, lượt chủ đầu tư).
const yieldPending = (sync, files) => !!(sync && sync.pending) || (Array.isArray(files) && files.length > 0);
// Gói cũ cần đọc Chương V: gói máy phát có trang kết quả (url), thiếu chữ, chưa đọc HSMT lần nào (cache của history-config), chưa bị
// đánh dấu không đọc được; mới nhất trước; tối đa max.
// slow: { <TBMT>: { n, at, why } } của máy này (tệp .genbid-reqslow.json): gói từng bị dừng vì "quá lâu" ở cuối hàng; n ≥ REQ_SLOW_MAX thì thôi.
function reqFillTargets(bidhist, anaIds, cache = {}, { reqIds = null, max = REQ_BACKFILL_MAX, slow = null } = {}) {
  const n = (d) => slow?.[d.notifyNo]?.n || 0;
  return (bidhist || []).filter((d) => d && d.url && d.notifyNo && isGenset(d) && !cache[d.notifyNo] && !d.config?.unreadable && n(d) < REQ_SLOW_MAX && reqTextMissing(d, anaIds, reqIds))
    .sort((a, b) => (n(a) ? 1 : 0) - (n(b) ? 1 : 0) || String(b.notifyNo).localeCompare(String(a.notifyNo))).slice(0, max);
}
// ---------- Ngân sách có hiệu lực CẢ TRONG MỘT gói (điều phối 12/12/2026: một gói scan 102 trang giữ Sync 43 phút) ----------
// Gói đang đọc phải dừng khi hết giờ của lượt hoặc khi có Lấy tệp / Sync chờ; không ghi dở. Hết giờ (mà gói đã chạy đủ lâu) thì KHÔNG
// tính lỗi đọc, ghi dấu "quá lâu" riêng ở máy này: xuống cuối hàng, quá REQ_SLOW_MAX lần thì thôi và ghi lý do.
const REQ_SLOW_MAX = 2, REQ_SLOW_MIN_MS = 2 * 60e3, REQ_SCAN_FIND = 40, REQ_POLL_MS = 1000, REQ_YIELD_EVERY_MS = 15e3;
const reqStopWhy = ({ now, until = Infinity, yieldNow = false }) => (now > until ? "hết giờ" : yieldNow ? "nhường" : "");
// Dấu "quá lâu" sau một lần gói bị dừng: chỉ khi dừng vì hết giờ VÀ gói đã chạy ít nhất REQ_SLOW_MIN_MS (gói chỉ còn vài giây ngân sách
// không bị tính oan). Trả slow mới (không sửa bản cũ) và mark (true: lần này có ghi dấu).
function reqSlowMark(slow, key, { why, ranMs, at = "" }) {
  const out = { ...(slow || {}) };
  if (why !== "hết giờ" || !(ranMs >= REQ_SLOW_MIN_MS)) return { slow: out, mark: false };
  const n = (out[key]?.n || 0) + 1;
  out[key] = { n, at, why: n >= REQ_SLOW_MAX ? `quá lâu ${n} lần (mỗi lần quá ngân sách Sync), thôi đọc gói này` : `quá lâu ${n} lần, xếp cuối hàng` };
  return { slow: out, mark: true };
}
// Chạy một việc đọc (done: Promise; kill: dừng nó) và dừng khi hết giờ / có việc chờ. now / sleep tiêm vào để test bằng đồng hồ giả.
async function reqRunStoppable({ done, kill, now, sleep, until = Infinity, yieldIf = null, pollMs = REQ_POLL_MS, yieldEveryMs = REQ_YIELD_EVERY_MS }) {
  let fin = false, value;
  const w = Promise.resolve(done).then((v) => { fin = true; value = v; });
  let lastY = now();
  for (;;) {
    await Promise.race([w, sleep(pollMs)]);
    if (fin) return { value };
    let y = false;
    if (yieldIf && now() - lastY >= yieldEveryMs) { lastY = now(); y = !!(await yieldIf()); }
    const why = reqStopWhy({ now: now(), until, yieldNow: y });
    if (why) { w.catch(() => {}); kill(); return { stopped: why }; }
  }
}
// Đọc lần lượt các tệp; trước MỖI tệp hỏi check() (trả "" hay lý do dừng); readOne có thể trả { stopped } (dừng giữa tệp).
async function reqReadEach(items, readOne, check = null) {
  const texts = [];
  for (const it of items) {
    const why = check ? await check() : "";
    if (why) return { stopped: why };
    const r = await readOne(it);
    if (r && r.stopped) return { stopped: r.stopped };
    texts.push(r);
  }
  return { texts };
}
// wide: tệp nén được chọn theo tên mở rộng (histCfgPick bước 2) và bên trong không có tệp Chương V nào (kể cả tên NFD) → YCKT, Chương III, HSYC
// trước bản vẽ, quyết định. Mọi trường hợp khác y như cũ.
// Tệp nén: đọc tối đa 6 tệp, tệp yêu cầu kỹ thuật (CFG_FILE_RE) trước. focus (chỉ phần bù Sync): có sẵn tệp Chương V / HSMT / yêu cầu
// kỹ thuật thì CHỈ đọc các tệp đó, bỏ qua bản vẽ và tệp khác.
function histArchivePick(files, { focus = false, wide = false } = {}) {
  const tech = (x) => (CFG_FILE_RE.test(path.basename(x)) ? 1 : 0);
  const list = [...files];
  if (focus && list.some(tech)) return list.filter(tech).slice(0, 6);
  if (wide && !list.some((x) => CFG_FILE_RE.test(path.basename(x).normalize("NFC")))) {
    const fullHsmt = cfgFullHsmt(list.map((x) => path.basename(x))), rank = (x) => cfgWideRank(path.basename(x), { fullHsmt });
    return list.sort((a, b) => rank(b) - rank(a)).slice(0, 6);
  }
  return list.sort((a, b) => tech(b) - tech(a)).slice(0, 6);
}
// Chữ yêu cầu từ thông báo mời thầu mà Sync đã đọc (notice/<TBMT>.chapters, các chương webform): chỉ Chương V (yêu cầu về kỹ thuật),
// tóm tắt như history-config (config.text). null khi gói không có chương V đọc được. Không mở thêm trang, không AI.
function noticeReqText(notice) {
  const ch = (notice?.chapters || []).find((c) => /^Chương\s+V(?![IVX])/iu.test(String(c?.name || "").trim()) && String(c?.text || "").length > 200);
  if (!ch) return null;
  const cfg = histConfigOf(ch.text, "Chương V trong thông báo mời thầu");
  return cfg.text ? { text: cfg.text, src: cfg.src, at: cfg.at } : null;
}
// Doc bidhist cần ghi khi một lượt (history chạy tay, hay Sync) vừa đọc xong trang kết quả của một gói. old: doc bidhist/<TBMT> ĐANG CÓ TRÊN WEB
// (bắt buộc đọc từ web, null chỉ khi web trả "không có"; web lỗi thì đừng gọi hàm này mà ném lỗi, không ghi); cfg: config trong tệp máy
// .genbid-histcfg.json (chỉ dùng khi bản trên web chưa có config; máy này thiếu tệp thì không mất config.text của web). Mọi trường chỉ có ở
// bản cũ được giữ (histKeepFuller). Trả doc cần ghi, hoặc null (bản cũ đầy đủ hơn).
function histRoundDoc(old, fresh, cfg = null, opts = {}) {
  // Config máy dùng khi web chưa có config, HOẶC web chỉ có dấu "không đọc được" (chữ rỗng) mà máy có chữ (soát lần 4 N4).
  const useCfg = cfg && !fresh.config && (!old?.config || (cfgLen(cfg) > 0 && cfgLen(old.config) === 0));
  return histKeepFuller(old, { ...fresh, ...(useCfg ? { config: cfg } : {}) }, opts);
}
// .genbid-history.json (danh sách gói đã đọc) mất / máy mới: dựng lại từ bidhist trên web để lượt `history` không đọc lại cả ngàn gói.
// docs: [{ id, data }] hoặc mảng doc. Chỉ gói có trang kết quả (url) và bước đã biết.
function histReadFromDocs(docs) {
  const read = {};
  for (const x of docs || []) {
    const d = x && x.data !== undefined && x.id !== undefined ? x.data : x, key = d?.notifyNo || x?.id;
    if (d && key && d.url) read[key] = { step: d.stepCode || "", final: !!d.final, at: d.at || "" };
  }
  return read;
}
// Gói của feed (Sync) thành các trường đầu của bidhist như histTender (chỉ trường feed có).
function histFromFeed(t) {
  return { notifyNo: t.notifyNo, bidName: t.bidName || "", investorName: t.investorName || "", investorCode: String(t.investorCode || "").replace(/^vn/i, ""),
    procuringEntityName: t.procuringEntityName || "", location: t.location || "", bidForm: t.bidForm || "", field: t.field || "", isInternet: !!t.isInternet,
    publicDate: t.publicDate || null, bidCloseDate: t.bidCloseDate || null, estimatedPrice: t.estimatedPrice ?? null };
}
const histBidders = (d) => (d?.lots || []).reduce((n, l) => n + (l?.bidders || []).length, 0);
// Ghi bidhist/<TBMT> từ trang kết quả Sync vừa mở: KHÔNG ghi đè bản đầy đủ hơn bằng bản thiếu (bản đã có kết quả cuối thay bản
// chưa có; ít nhà thầu hơn thì không thay); giữ config và các trường bản cũ có mà bản mới không có. Trả doc cần ghi, hoặc null.
// force (`history --full`: đọc lại để sửa bộ đọc): bỏ luật "đầy đủ hơn", bản mới ghi đè; vẫn giữ config có chữ và trường chỉ có ở bản cũ.
// Config rỗng của bản mới (không có chữ) không đè config có chữ của bản cũ.
function histKeepFuller(old, fresh, { allowEmpty = false, force = false } = {}) {
  if (!fresh || !Array.isArray(fresh.lots) || (!fresh.lots.length && !allowEmpty)) return null;
  if (!old) return fresh;
  if (!force) {
    if (old.final && !fresh.final) return null;
    if (!!old.final === !!fresh.final && histBidders(fresh) < histBidders(old)) return null;
  }
  const has = (c) => !!String(c?.text || "").trim();
  const config = has(fresh.config) ? fresh.config : has(old.config) ? old.config : fresh.config || old.config;
  return { ...old, ...fresh, ...(config ? { config } : {}) };
}
// Đếm lỗi đọc Chương V của gói cũ (.genbid-reqfail.json) sau một lượt Sync. outcomes: [{ key, kind: "ok" | "null" | "thrown" }]: ok = đọc được;
// null = tệp không tải được; thrown = lỗi NÉM (readNotice quá hạn, mạng…; CAPTCHA không vào đây vì dừng cả lượt). Lỗi chung của CẢ lượt (mọi gói
// đều ném lỗi, ví dụ mất mạng) không tính cho từng gói. fails: { key: số lần }. Trả { fails, mark: [key đủ max lần → ghi "không đọc được"] }.
function reqFailTally(fails, outcomes, max = REQ_UNREADABLE_TRIES) {
  const out = { ...(fails || {}) }, mark = [], list = outcomes || [];
  const roundWide = list.length >= REQ_ROUND_MIN && list.every((o) => o.kind === "thrown"); // lượt 1–2 gói ném lỗi: vẫn đếm (không đủ mẫu để nói mất mạng)
  for (const o of list) {
    if (o.kind === "ok") { delete out[o.key]; continue; }
    if (o.kind === "thrown" && roundWide) continue;
    out[o.key] = (out[o.key] || 0) + 1;
    if (out[o.key] >= max) mark.push(o.key);
  }
  return { fails: out, mark };
}

// ---------- Thông tin chủ đầu tư từ muasamcong (Khoa duyệt 12/12/2026; genbid-sync.js investors) ----------
// Trang công khai "Tổ chức, cá nhân được phê duyệt" → tab Chủ đầu tư → tìm theo mã → trang chi tiết. Bot đọc các phản hồi JSON
// trang tự tải (đo trên GitHub Actions 12/12/2026, nhánh thử claude/thu-cdt-muasamcong): danh sách `tenderer/um/lookup-orgInfo`
// (ebidOrgInfos.content[]), chi tiết `tenderer/um/org/get-detail-info` (orgInfo), tên tỉnh / phường `tenderer/get-area-by-code`,
// tên cơ quan chủ quản `tenderer/cat/categories-by-cat-type` (code = orgInfo.agencyName), tình hình pháp lý
// `tenderer/get-business-type-list`. CHỈ thông tin ĐƠN VỊ: repName / repPosition / repFullname / userName (người đại diện, tài
// khoản) không bao giờ được chép; điện thoại chỉ giữ số máy bàn / tổng đài (số di động có thể là của cá nhân).
const INVESTOR_LIST_URL = "https://muasamcong.mof.gov.vn/web/guest/approved-contractors-list";
// Mã chủ đầu tư như bidhist ghi (investorCode, đã bỏ "vn"): MST 10 số, MST-3 số chi nhánh, hoặc mã đơn vị "z…" của muasamcong.
// Mỗi mã một doc investor/<mã>; mã z… của các chi nhánh KHÔNG gộp (mỗi mã một đơn vị như trang ghi).
function investorId(code) {
  const c = String(code || "").trim().replace(/^vn/i, "");
  return /^[A-Za-z0-9][A-Za-z0-9-]{3,40}$/.test(c) ? c : "";
}
// Điện thoại cơ quan: chỉ số máy bàn (02x, 10–11 chữ số) và tổng đài 1800 / 1900; số di động (03/05/07/08/09…) bỏ.
function officePhoneOf(s) {
  const parts = String(s ?? "").split(/[;,/|]|\s[-–]\s|\s{2,}/).map((p) => p.replace(/[\s.()\-]/g, "").replace(/^\+?84(?=\d{9,10}$)/, "0")).filter(Boolean);
  return [...new Set(parts.filter((p) => /^02\d{8,9}$/.test(p) || /^(1800|1900)\d{4,6}$/.test(p)))].join(", ");
}
// Website: chỉ địa chỉ web (có dấu chấm, không "@", không khoảng trắng); giữ như trang ghi.
function officeWebOf(s) {
  const w = String(s ?? "").trim();
  return w && !/[@\s]/.test(w) && /^(https?:\/\/)?[\p{L}\p{N}-]+(\.[\p{L}\p{N}-]+)+(\/\S*)?$/iu.test(w) ? w : "";
}
// Chủ đầu tư là CÁ NHÂN (Khoa duyệt 12/12/2026 qua điều phối): không lưu tên, địa chỉ, số định danh. Nhận biết bằng trường trang trả về,
// không đoán theo tên hay theo mã: `idTypes` (loại giấy tờ; đơn vị có MST là "TAX_CODE", loại khác = giấy tờ cá nhân) hoặc loại hình
// (`businessType` đã dịch qua danh mục) bắt đầu bằng "Cá nhân", hoặc mã loại hình là hộ kinh doanh / cá nhân. Mã "z…" của đơn vị không
// phải dấu hiệu cá nhân. ĐO THẬT 12/12/2026 (GitHub Actions, 14 dòng, chỉ số đếm): dòng của DANH SÁCH `lookup-orgInfo` KHÔNG có `idTypes`
// (chỉ trang chi tiết có) mà có `businessType` (mã: LLC1, NON_BUSINESS_UNIT, HO_KD…); một dòng thiếu cả hai. Giá trị `idTypes` của cá
// nhân vẫn chưa gặp: mọi giá trị khác TAX_CODE tính là cá nhân. Thiếu CẢ idTypes lẫn loại hình ở trang chi tiết: chưa rõ → investorKindUnknown.
const INVESTOR_PERSONAL_TYPE_RE = /^(HO_?KD|HKD|CA_?NHAN|INDIVIDUAL|PERSON(AL)?)$/i;
function investorIsIndividual({ detail, row, types = [] } = {}) {
  const o = detail || {}, r = row || {};
  // Trang có khi ghi danh sách, thừa dấu phẩy (",TAX_CODE", đơn vị sự nghiệp, đo 13/12/2026): là đơn vị chỉ khi còn ít nhất một phần và
  // MỌI phần là TAX_CODE. Có loại giấy tờ khác, hay chỉ toàn dấu phẩy, thì không lưu. Xét cả trang chi tiết lẫn dòng danh sách.
  for (const t of [o.idTypes, r.idTypes].filter(investorHas)) {
    const parts = String(t).toUpperCase().split(",").map((s) => s.trim()).filter(Boolean);
    if (!parts.length || parts.some((s) => s !== "TAX_CODE")) return true;
  }
  return investorKindCodes(o, r).some((c) => INVESTOR_PERSONAL_TYPE_RE.test(c) || INVESTOR_PERSONAL_NAME_RE.test(investorKindName(c, types)));
}
const INVESTOR_PERSONAL_NAME_RE = /^hộ(\s|$)|cá\s*nhân/iu;
// Loại hình ĐƠN VỊ đã gặp thật (241 mã, 13/12/2026): chỉ dùng khi danh mục loại hình của trang không tải được.
const INVESTOR_ORG_KINDS = new Set(["BR", "ECONOMY_ORG", "LEGAL_TYPE_OTHER", "LLC1", "LLC2", "NON_BUSINESS_UNIT", "RO", "SC"]);
const investorHas = (x) => { const t = String(x ?? "").trim(); return !!t && t.toLowerCase() !== "null"; };
// Mã loại hình trang trả (trang chi tiết, dòng danh sách) và tên của mã trong danh mục loại hình của trang ("" khi không có).
const investorKindCodes = (o, r) => [o.businessType, r.businessType].filter(investorHas).map((x) => String(x).trim());
const investorKindName = (code, types) => String((Array.isArray(types) ? types : []).find((x) => x && String(x.code) === code)?.name || "").normalize("NFC").trim();
const investorKindsLoaded = (types) => Array.isArray(types) && types.some((x) => x && x.code && x.name);
// Không biết là đơn vị hay cá nhân → không lưu (coi như chưa rõ, ghi dấu băm), kể cả khi có TAX_CODE (hộ kinh doanh cũng có MST):
// thiếu CẢ idTypes lẫn loại hình, hoặc có mã loại hình không rõ là gì (không có tên trong danh mục; danh mục không tải được thì không thuộc
// INVESTOR_ORG_KINDS). idTypes trống mà trang ghi rõ loại hình đơn vị ("Chi nhánh") thì vẫn lưu (điều phối 13/12/2026).
function investorKindUnknown({ detail, row, types = [] } = {}) {
  const o = detail || {}, r = row || {}, codes = investorKindCodes(o, r), loaded = investorKindsLoaded(types);
  if (!codes.length) return !(investorHas(o.idTypes) || investorHas(r.idTypes));
  return codes.some((c) => (loaded ? !investorKindName(c, types) : !INVESTOR_ORG_KINDS.has(c)));
}
// Một doc investor/<mã> từ dữ liệu trang đã tải. null khi chi tiết không phải của đúng mã (tìm "contains" trả cả chi nhánh).
// at: giờ lấy (ISO); url: trang chi tiết đã mở (link nguồn). Trường nguồn không có → "".
function investorDoc({ code, detail, row, areas = [], agencies = [], types = [], url = "", at = "" }) {
  const id = investorId(code), o = detail || {}, r = row || {};
  const org = String(o.orgCode || r.orgCode || "").trim();
  if (!id || org.replace(/^vn/i, "").toLowerCase() !== id.toLowerCase()) return null;
  const str = (...v) => { for (const x of v) { const s = x == null ? "" : String(x).trim(); if (s && s !== "null") return s; } return ""; };
  const nameOf = (list, c) => (c ? str((Array.isArray(list) ? list : []).find((x) => x && String(x.code) === String(c))?.name) : "");
  const provinceCode = str(o.officePro, r.officePro), wardCode = str(o.officeWar, o.officeDis, r.officeWar, r.officeDis);
  const typeCode = str(o.businessType, r.businessType), agencyCode = str(o.agencyName);
  return {
    code: id, orgCode: org, fullName: str(o.orgFullName, r.orgFullname), enName: str(o.orgEnName, r.orgEnName),
    taxCode: str(o.taxCode, r.taxCode), businessType: nameOf(types, typeCode), businessTypeCode: typeCode,
    agency: nameOf(agencies, agencyCode), agencyCode, budgetCode: str(o.budgetCode),
    province: nameOf(areas, provinceCode), provinceCode, ward: nameOf(areas, wardCode), wardCode, street: str(o.officeAdd, r.officeAdd),
    phone: officePhoneOf(str(o.officePhone, r.officePhone)), web: officeWebOf(str(o.officeWeb, r.officeWeb)),
    fetchedAt: at, src: url,
  };
}
// Mã cần lấy: CHỈ mã chưa có doc (Khoa 12/12/2026 qua điều phối: lấy một lần cho chủ đầu tư đang có, sau đó chỉ chủ đầu tư MỚI;
// không làm mới bản đã có). Doc "không có trên trang" (notFound) cũng tính là đã lấy. Mã lỗi gần đây (tried[id] = { at, why })
// thử lại sau INVESTOR_RETRY_DAYS ngày.
const INVESTOR_RETRY_DAYS = 7;
const INVESTOR_STOP_HOURS = 12; // bị chặn (xác minh, 401 / 403 / 429): MỌI máy thôi thử trong chừng này giờ (investorround.stoppedAt)
// skipped: { <dấu của mã>: ngày } các mã đã xác định là cá nhân (KHÔNG lưu mã, chỉ dấu băm do hashOf(mã) tính): không đọc lại.
function investorTargets(codes, have, { now = Date.now(), tried = {}, skipped = {}, hashOf = null } = {}) {
  const out = [], seen = new Set();
  for (const c of codes || []) {
    const id = investorId(c);
    if (!id || seen.has(id)) continue;
    seen.add(id);
    // Có hashOf (bot thật): `tried` và `skipped` khoá bằng DẤU của mã, không bao giờ bằng mã (soát 12/12/2026). Không có (test cũ): theo mã.
    const t = tried?.[hashOf ? hashOf(id) : id], at = Date.parse(t?.at || "");
    if (t && Number.isFinite(at) && now - at < INVESTOR_RETRY_DAYS * 864e5) continue;
    if (hashOf && skipped?.[hashOf(id)]) continue;
    if (!have?.[id]) out.push(id);
  }
  return out;
}
// Dấu của mã (cá nhân / không có trên trang / lỗi): KHÔNG lưu mã ở investorround và log. HMAC-SHA256 trên "investor-mark:" + mã (tách miền),
// khoá riêng dẫn xuất (HKDF) từ khoá bot, không dùng thẳng khoá bot; 16 hex. Không in khoá / khoá bot ở đâu.
function investorMarkKey(secret) {
  const c = require("crypto");
  return Buffer.from(c.hkdfSync("sha256", Buffer.from(String(secret)), Buffer.from("genbid-investor-mark"), Buffer.from("investor-mark-key-v1"), 32));
}
const investorMarkOf = (key, code) => require("crypto").createHmac("sha256", key).update("investor-mark:" + String(code).trim().toLowerCase()).digest("hex").slice(0, 16);
const isInvestorMark = (k) => /^[0-9a-f]{16}$/.test(String(k));
// Chỉ giữ các khoá là dấu: khoá theo mã (bản cũ của `tried`) bị bỏ khi ghi lại.
const investorMarksOnly = (o) => Object.fromEntries(Object.entries(o && typeof o === "object" ? o : {}).filter(([k]) => isInvestorMark(k)));
// Doc investorround đọc từ web: bỏ khoá theo mã của bản cũ ngay khi đọc (soát #1501 N1), để lượt ghi khoá / lượt chết giữa chừng không ghi lại chúng.
const investorRoundClean = (round) => (round && typeof round === "object" ? { ...round, tried: investorMarksOnly(round.tried), skipped: investorMarksOnly(round.skipped) } : round);
// Lý do lỗi một dòng, mã (và dạng "vn<mã>") thay bằng "<mã>": lỗi của trình duyệt hay ghi cả bộ chọn có mã.
function investorFailWhy(msg, code) {
  const esc = String(code || "").replace(/^vn/i, "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const line = String(msg ?? "").split("\n")[0];
  return (esc ? line.replace(new RegExp(`(vn)?${esc}`, "gi"), "<mã>") : line).slice(0, 120);
}
const INVESTOR_MORE_MAX = 3; // mã khớp nhiều chi nhánh mà không thấy ở trang đầu: sau chừng này lần thì ngừng thử
// Quyết định của vòng lặp runInvestors cho MỘT mã (hàm thuần, kiểm bằng test): kết quả / lỗi → ghi gì, log gì. result: doc của
// investorOne ({ individual } | { notFound } | doc đơn vị); error: lỗi ném (không phải SiteStop); more: lỗi là MorePages. mark: dấu của mã.
// Không chuỗi nào ở skip / tried / log chứa mã; doc đơn vị (id = mã) chỉ có với đơn vị có doc. streak: có tính vào "3 mã lỗi liên tiếp".
function investorStep({ code, mark, now, prev = null, result = null, error = null, more = false }) {
  const at = now;
  if (error) {
    if (more) {
      const n = (Number(prev?.more) || 0) + 1;
      if (n >= INVESTOR_MORE_MAX) return { kind: "skip", doc: null, tried: null, skip: { [mark]: { at, why: `nhiều kết quả, không thấy ở trang đầu (${n} lần)` } }, streak: false, log: `dấu ${mark.slice(0, 4)}: nhiều kết quả, bỏ sau ${n} lần` };
      return { kind: "more", doc: null, skip: null, tried: { [mark]: { at, why: "nhiều kết quả, không thấy ở trang đầu", more: n } }, streak: false, log: `dấu ${mark.slice(0, 4)}: nhiều kết quả (lần ${n}), thử lại sau` };
    }
    const why = investorFailWhy(error.message, code);
    return { kind: "error", doc: null, skip: null, tried: { [mark]: { at, why, ...(prev?.more ? { more: prev.more } : {}) } }, streak: true, log: `dấu ${mark.slice(0, 4)}: lỗi ${why}` };
  }
  if (result?.individual) { const why = result.unknown ? "chưa rõ loại hình" : "cá nhân"; return { kind: "personal", doc: null, tried: null, skip: { [mark]: { at, why } }, streak: false, log: `dấu ${mark.slice(0, 4)}: ${why}, không lưu` }; }
  // Không thấy trên trang: không biết có phải cá nhân không → KHÔNG ghi doc theo mã, chỉ dấu (màn hiện như "chưa lấy được").
  if (!result || result.notFound) return { kind: "missing", doc: null, tried: null, skip: { [mark]: { at, why: "không có trên trang" } }, streak: false, log: `dấu ${mark.slice(0, 4)}: không có trên trang` };
  return { kind: "doc", doc: { coll: "investor", id: code, data: result }, tried: null, skip: null, streak: false, log: "" };
}
// Mã chủ đầu tư của mọi gói máy phát (bidhist: isGenset nhận cả ĐỐI TƯỢNG gói) + gói của danh sách trang (feed; gói tìm được
// lúc Sync hiện không mang investorCode), gói mới trước. Gói không ghi mã: không lấy được (tìm theo tên trả nhiều đơn vị).
function investorCodesOf(bidhist, tenders) {
  const list = [];
  for (const x of bidhist || []) if (x && isGenset(x)) list.push([x.investorCode, x.publicDate || x.bidCloseDate || ""]);
  for (const t of tenders || []) if (t) list.push([t.investorCode, t.publicDate || ""]);
  return list.filter(([c]) => c).sort((a, b) => String(b[1]).localeCompare(String(a[1]))).map(([c]) => c);
}
// Trang kết quả tìm mã (`ebidOrgInfos`: content[] + totalElements / totalPages / last, như các trang kết quả khác của muasamcong) đã
// chứa HẾT kết quả chưa? Tìm theo mã là "chứa" nên có thể trả nhiều chi nhánh; mã đúng không nằm trang đầu thì KHÔNG được ghi
// "không có trên trang" (doc notFound không bao giờ đọc lại). Chưa chắc (không có số tổng) thì coi trang đầy 10 dòng là chưa hết.
function investorLookupComplete(page, size = 10) {
  const rows = Array.isArray(page?.content) ? page.content : [];
  if (page?.last === true) return true;
  const pages = Number(page?.totalPages), total = Number(page?.totalElements);
  if (page?.totalPages != null && Number.isFinite(pages)) return pages <= 1;
  if (page?.totalElements != null && Number.isFinite(total)) return total <= rows.length;
  return rows.length < size;
}
// Bản mới thay bản cũ? Không: lượt làm mới mà trang không còn thấy mã (notFound) thì GIỮ bản cũ có dữ liệu (lỗi giữ bản cũ).
const investorKeep = (old, fresh) => (!fresh || (fresh.notFound && old && !old.notFound) ? null : fresh);
// Lịch (Khoa 12/12/2026 qua điều phối: KHÔNG lịch tháng): chạy SAU lượt Sync theo lịch trong ngày (máy nào Sync cũng được), ngày
// làm việc, không bắt đầu khi mốc Sync kế còn < gapMin phút; máy khác giữ khoá investorround/current còn hạn thì chờ. Lần đầu lấy
// mọi chủ đầu tư đang có (nhiều lượt 20 phút, lượt sau làm tiếp); sau đó lượt chỉ có việc khi có mã mới. Trả { due, why }.
function investorDue({ now = Date.now(), offsetH = 7, slots = ["10:10", "14:10", "18:10"], round = null, host = "", lastSync = "", gapMin = 30 } = {}) {
  const vn = new Date(now + offsetH * 3600e3), y = vn.getUTCFullYear(), m = vn.getUTCMonth(), d = vn.getUTCDate(), dow = vn.getUTCDay();
  const p2 = (n) => String(n).padStart(2, "0"), today = `${y}-${p2(m + 1)}-${p2(d)}`;
  const no = (why) => ({ due: false, why });
  if (dow === 0 || dow === 6) return no("cuối tuần");
  const mins = vn.getUTCHours() * 60 + vn.getUTCMinutes(), at = (s) => { const [h, mm] = String(s).split(":").map(Number); return h * 60 + mm; };
  const sorted = [...slots].sort((a, b) => at(a) - at(b));
  if (!sorted.length || mins < at(sorted[0])) return no("chờ Sync đầu ngày");
  if (String(lastSync || "") < `${today} ${sorted[0]}`) return no("Sync hôm nay chưa chạy xong");
  const next = sorted.find((s) => at(s) > mins);
  if (next && at(next) - mins < gapMin) return no(`sắp tới Sync ${next}`);
  if (round && round.host && round.host !== host && Date.parse(round.leaseUntil) > now) return no(`máy ${round.host} đang làm`);
  // Máy nào bị chặn thì máy khác cũng nghỉ (stoppedAt ghi ở investorround, không chỉ ở tệp của máy bị chặn).
  const stopAt = Date.parse(round?.stoppedAt || "");
  if (round?.stopWhy && Number.isFinite(stopAt) && now - stopAt < INVESTOR_STOP_HOURS * 3600e3 && now >= stopAt) return no(`bị chặn lúc ${round.stoppedAt} (${round.stopWhy}), nghỉ ${INVESTOR_STOP_HOURS} giờ`);
  return { due: true, why: "" };
}

module.exports = {
  hasReqOrigin, reqTextMissing, reqFillTargets, REQ_BACKFILL_MAX, REQ_UNREADABLE_TRIES, REQ_ROUND_MS, REQ_ROUND_MIN, REQ_SLOW_MAX, REQ_SLOW_MIN_MS, REQ_SCAN_FIND, REQ_POLL_MS, REQ_YIELD_EVERY_MS, reqStopWhy, reqSlowMark, reqRunStoppable, reqReadEach, histArchivePick, yieldPending, investorRoundClean, noticeReqText, histFromFeed, histKeepFuller, histRoundDoc, histReadFromDocs, reqFailTally,
  INVESTOR_RETRY_DAYS, INVESTOR_MORE_MAX, investorMarkKey, investorMarkOf, isInvestorMark, investorMarksOnly, investorFailWhy, investorStep, INVESTOR_STOP_HOURS, investorLookupComplete, investorIsIndividual, investorKindUnknown, investorKindsLoaded, INVESTOR_LIST_URL, investorId, officePhoneOf, officeWebOf, investorDoc, investorTargets, investorKeep, investorDue, investorCodesOf,
  hsmtTextId, newTextSet, hsmtTextIds,
  ANALYSIS_FIELDS, unwrapAnalysis, analysisEmpty, missedAuto,
  SYNC_RETRY_WAITS, withRetries, failShotsToDrop, scheduleAfterOk,
  NORM_BANDS, normPower, noiseLimits, fuelLimits, normHighlights, withNormHighlights,
  feedMerge, autoConfigSkip, apiBudgetOf, aiUseOf, AI_TASK_OF, FIELDS, FIELD_DEFAULT, fieldsOf, searchTermsOf, mergeFound, API_PRICE, usageUsd, spendMeter,
  sig, isDecisionFile, isGpkd, HIST_PREFIX, has, GENSET_RE, PLANT_RE, SET_RE, isGenset, vnTime, histUrl, histTender, histWinningPrice,
  POWER_RE, POWER_PAIR_RE, histNum, histPower, histNeedsConfig, CONFIG_TEXT_MAX, CONFIG_KEY, configText, setsOf,
  histConfigOf, histPickConfig, histFileSrc, histConfigKeep, killTreeOf, histTbmtUrl, CFG_FILE_RE, CFG_SKIP_RE, cfgWideRank, histCfgPick, histPickIsWide, histGensetPart, histWideConfigOf, SPEC_TITLE_RE, plainVi, chapterV, specsPick, specsFinish,
  SERVICE_RE, BUY_SET_RE, isServiceTender, AUTO_RE, isAutoTender, NOTICE_MAX, GOODS_MAX, WEBFORM_MAX, KEEP, splitSections,
  technicalOfIII, chapterRuns, trimHsmt, compact, lineOf, linesIn, headCut, noticeBody, SPEC_HIT, densestCut,
  SPECS_PART_OVERLAP, SPECS_PARTS_MAX, partsOf, SET_FIELDS, SET_POWER, setLabel, numSet, capFig, capCovers,
  capCompare, SPEC_COMP, specComp, sameItems, reqNear, itemBare, specTwin, specsMerge, specsEmpty, partHead,
  askCut, askTrace, normTxt, numsOf, sourceOf, found, nearby, scoreItems, comparedNothing, checkSupplier, SELF_KINDS,
  SELF_STATUS, subSections, SELF_AS, selfCheckItems, checkSelfChecks, checkResult,
  ARCHIVE_LIMITS, archiveOrder, unreadList, ocrFailNote, unsafeEntry, unrarList, tarList, archiveRefusal, UNRAR_EXIT, unrarFail, tarFail, isNulFile, pdfNeedsOcr,
  WRITE_BATCH, batchRows, translationParts, syncTodo,
};
