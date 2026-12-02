// So khớp đường đọc CŨ ↔ MỚI của màn "Thông số" (bước 5 chuẩn hoá datasheet): cũ = nhóm thông số `e.specs` của
// GenbidCatalog.build (chữ nguyên văn theo từng cách viết, web đang hiện), mới = bản chuẩn (spec-standard.mjs standardOf) đọc
// qua web/spec-std.js, đúng hàm trang web dùng. Chạy trên MỌI model của phần, không lấy mẫu.
//   node suppliers/spec-std-compare.mjs [--group cyl,compr] [--out <thư mục>] [--md <tệp.md>]
// Không đổi dữ liệu, không gọi mạng: hai đường cùng dựng từ suppliers/cn/*.json (bản chuẩn trên Supabase cũng sinh từ đó).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
// web/ là "type": "module": tệp gắn vào globalThis như conversions.js / catalog.js.
await import(pathToFileURL(path.join(ROOT, "..", "web", "spec-std.js")).href);
const STD = globalThis.GenbidSpecStd;

// Số xi lanh đọc từ CHỮ của đường cũ, không qua spec-norm (để so độc lập với bộ đọc của bản chuẩn): số nguyên 1–2 chữ số
// đầu tiên của ô ("6", "6L", "V12", "12V", "6 cylinder in line", "4/16" xi lanh / van → 4). Không có → null.
export function oldCylNum(text) {
  const m = String(text ?? "").normalize("NFKC").match(/(?<!\d)(\d{1,2})(?!\d)/);
  const n = m ? Number(m[1]) : null;
  return n >= 1 && n <= 40 ? n : null;
}

// Tỉ số nén đọc từ CHỮ của đường cũ: số trước ":1" ("17.3:1", "17,3 : 1", "18·2 :1", "15：1"), hoặc ô chỉ là một số ("17.5").
// Phẩy / chấm giữa là thập phân (tỉ số nén không có hàng nghìn). Ngoài 4–30 → null.
export function oldComprNum(text) {
  const t = String(text ?? "").normalize("NFKC").trim();
  const m = t.match(/(?<![\d.,·])(\d{1,2}(?:[.,·]\d+)?)\s*:\s*1(?![\d.,])/) || t.match(/^(\d{1,2}(?:[.,·]\d+)?)$/);
  const n = m ? Number(m[1].replace(/[,·]/g, ".")) : null;
  return n >= 4 && n <= 30 ? n : null;
}

// Bố trí xi lanh đọc từ CHỮ cũ (chỉ để in cạnh số, không xếp loại): "12V" / "V12" / "60°V" / "V型" → V, "6L" / "L6" / "in-line" → inline.
export function oldLayout(text) {
  const t = String(text ?? "").normalize("NFKC");
  if (/\bv\s*-?\s*\d|[\d°]\s*-?\s*v\b|v[\s-]*type|v型|chữ\s*v|vee/i.test(t)) return "V";
  if (/\bl\s*-?\s*\d|\d\s*-?\s*l\b|in[\s-]*line|\bline\b|直列|thẳng/i.test(t)) return "inline";
  return null;
}

// Dung tích (lít) đọc từ CHỮ của đường cũ và nhãn cột, không qua spec-norm: đơn vị ghi ở ô thắng đơn vị ở nhãn; cc / cm³ /
// ml chia 1000; số kèm in³ chỉ đọc số cc trong ngoặc ("23.7 CU. IN. (390 CC)" → 0,39). Phẩy là thập phân ("22,921 L"), trừ số
// cc viết "2,156" (hàng nghìn). Số trơ không đơn vị: ≤ 400 là lít, lớn hơn thì KHÔNG đọc (không đoán là cc). Ô khoảng, hai số,
// số âm, 0 → null.
const CC = /(?<![a-z])(?:cc|ccm|cm3|ml)(?![a-z])|\bc\.c\./i;
export function oldDispNum(text, label = "") {
  let t = String(text ?? "").normalize("NFKC").trim();
  const both = t.match(/cu\.?\s*in\.?\s*\(\s*(\d+(?:\.\d+)?\s*(?:cc|ccm|cm3|ml))\s*\)$/i);
  if (both) t = both[1];
  const m = t.match(/^(\d+(?:[.,]\d+)?)\s*(l|ltr|lit|litres?|liters?|升|cc|ccm|cm3|ml|c\.c\.)?$/i);
  if (!m) return null;
  const l = String(label ?? "").normalize("NFKC");
  const cc = m[2] ? CC.test(m[2]) : CC.test(l);
  const n = Number(cc && /^\d{1,2},\d{3}$/.test(m[1]) ? m[1].replace(",", "") : m[1].replace(",", "."));
  const litres = cc ? n / 1000 : n;
  return litres > 0 && litres <= 400 ? litres : null;
}

// Tốc độ quay đọc từ CHỮ cũ → số (ô chỉ MỘT số 300–6000; dấu phẩy / chấm hàng nghìn "1,500"; đơn vị rpm / r/min / 转 hoặc không
// đơn vị) hoặc MẢNG số khi ô ghi nhiều tốc độ ("3000/3600", "3000 3600", "3000~3600", "1500 rpm / 1800 rpm", "50 Hz / 1500 rpm,
// 60 Hz / 1800 rpm"): mọi số 300–6000 của ô, trừ số kèm Hz / kW / kVA / V / HP. Để tập "mất" bắt được số của ô hai tốc độ (soát #1304).
export function oldSpeedNum(text) {
  const t = String(text ?? "").normalize("NFKC").trim();
  const m = t.match(/^(\d{1,2}[.,]\d{3}|\d{3,4})\s*(?:rpm|r\/min|r\/m|r\.p\.m\.?|转\/分|转)?$/i);
  if (m) {
    const n = Number(m[1].replace(/[.,](?=\d{3}$)/, ""));
    return n >= 300 && n <= 6000 ? n : null;
  }
  const out = [];
  for (const x of t.matchAll(/(\d{1,2}[.,]\d{3}|\d{3,4}|\d{1,2})\s*(hz|kw|kva|kwm|hp|ps|v\b)?/gi)) {
    if (x[2]) continue;
    const n = Number(x[1].replace(/[.,](?=\d{3}$)/, ""));
    if (n >= 300 && n <= 6000) out.push(n);
  }
  return out.length ? out : null;
}

// Công suất động cơ đọc từ CHỮ cũ → MẢNG số (kW hoặc HP, không quy đổi; không so đơn vị): mọi số trong ô trừ số là tốc độ (kèm
// rpm / r/min / 转 / Hz, hoặc đứng sau "/" / "@" / "at" khi là 1000 / 1200 / 1500 / 1800 / 3000 / 3600) và số kèm kVA. "1,097 kWm"
// = 1097 (phẩy + đúng ba chữ số là hàng nghìn), "12,2kW" = 12,2. Ô khoảng ("618-680") → rỗng (bản chuẩn cũng không coi là số).
const SPEED_SET = new Set([1000, 1200, 1500, 1800, 3000, 3600]);
export function oldPowerNums(text, label = "") {
  // Số vỡ dấu cách "10 . 6/1500" (yongcai 3M78 / EV80): người đọc chữ cũ hiểu 10,6, nên bộ đọc cũ gộp "N . N" thành một số.
  const t = String(text ?? "").normalize("NFKC").trim().replace(/(\d)[\s ]+\.[\s ]+(\d)/g, "$1.$2");
  // Nhãn cột ghi tốc độ (rpm / r/min / 转速 / speed): số ≥ 1000 đứng ngay sau "/" và là số CUỐI của chuỗi "a/b" là tốc độ ("93/3200").
  const rpmLabel = /rpm|r\/min|转速|speed/i.test(String(label ?? "").normalize("NFKC"));
  // Ô khoảng "618-680" / "287-316kw" / "75-118/3000": hai đầu khoảng là hai số nguồn ghi (ban-chuan-khoang: bản chuẩn lưu {min, max});
  // số sau "/" là tốc độ. Chuỗi khác có "số-số" (mã, ngày) vẫn không đọc.
  const rg = /^(\d+(?:[.,]\d+)?)\s*(?:kwm?|hp|ps)?\s*[-~–—]\s*(\d+(?:[.,]\d+)?)\s*(?:kwm?|hp|ps)?(?:\s*\/\s*\d+)?$/i.exec(t);
  if (rg) return [rg[1], rg[2]].map((x) => Number(x.replace(",", "."))).filter((x) => x > 0);
  if (/\d\s*[-~–—]\s*\d/.test(t)) return [];
  const out = [];
  for (const m of t.matchAll(/(\d+(?:[.,]\d+)*)\s*(kwm|kw|hp|ps|bhp|rpm|r\/min|转|hz|kva)?/gi)) {
    const unit = (m[2] || "").toLowerCase();
    if (["rpm", "r/min", "转", "hz", "kva"].includes(unit)) continue;
    const n = Number(/^\d{1,3},\d{3}$/.test(m[1]) ? m[1].replace(",", "") : m[1].replace(",", "."));
    if (!Number.isFinite(n) || n <= 0) continue;
    if (/@\s*$/.test(t.slice(0, m.index))) continue;
    // "746/1000" (kW / HP, tỉ số 1,30–1,37): số sau "/" là HP, không phải tốc độ (KT38-G, K38-DM: ô nhãn kW/Hp của ettes).
    const before = t.slice(0, m.index), kwBefore = /(\d+(?:[.,]\d+)?)\s*\/\s*$/.exec(before), hpOfKw = kwBefore && n / Number(kwBefore[1].replace(",", ".")) >= 1.3 && n / Number(kwBefore[1].replace(",", ".")) <= 1.37;
    if (SPEED_SET.has(n) && !hpOfKw && /(?:[@/]|\bat)\s*$/i.test(before)) continue;
    if (rpmLabel && n >= 1000 && /\/\s*$/.test(t.slice(0, m.index)) && !/^\s*\//.test(t.slice(m.index + m[0].length))) continue;
    out.push(n);
  }
  return out;
}

// Nhóm đã chuyển: khoá catalog cũ, cách đọc số từ chữ cũ (độc lập với bản chuẩn; `oldNum(chữ, nhãn cột)`), cách đọc bản
// chuẩn (hàm của trang). `read(f, opt)`: opt.round = false đọc CHƯA gộp làm tròn (để in số trước → sau; `round: true` ở nhóm có
// gộp). `skipped(f)`: mục bản chuẩn trang không coi là số chuẩn (dung tích không phải lít / thiếu đơn vị).
export const GROUP_DEF = {
  cyl: { vi: "Số xi lanh", catKey: "cyl", oldNum: oldCylNum, read: (f) => STD.cylOf(f), text: (c) => STD.cylText(c) },
  compr: { vi: "Tỉ số nén", catKey: "compr", round: true, oldNum: oldComprNum, read: (f, opt) => STD.comprOf(f, opt), text: (c) => STD.comprText(c) },
  disp: { vi: "Dung tích xi lanh", catKey: "disp", round: true, oldNum: oldDispNum, read: (f, opt) => STD.dispOf(f, opt), text: (c) => STD.dispText(c),
    skipped: (f) => (f?.displacement || []).filter((it) => !STD.isLitre(it)), skippedVi: "không phải số lít đã chuẩn hoá",
    // Dòng "còn N nguồn … chưa tính" trang in dưới nhóm (doc.unread: NCC bị bỏ hẳn vì không đọc chắc được số).
    note: (doc) => STD.dispLeftOf(doc?.fields, doc?.unread) },
  // Công suất động cơ: một ô cũ có thể ghi nhiều số (kW và HP) nên `oldNum` trả mảng; không có "số đầu" (prime / standby / HP
  // khác nhau là bình thường), nên không xếp loại theo số đầu (`noTop`). `skipped`: mục bản chuẩn trang không hiện (ô khoảng chữ,
  // ô quá hai số).
  power: { vi: "Công suất động cơ", catKey: "engPower", noTop: true, oldNum: oldPowerNums, read: (f) => STD.powerOf(f), text: (c) => STD.powerText(c),
    // Mục không hiện được (bản trùng của ô cặp kW / tốc độ không tính): model có mục như vậy giữ đường cũ cả model (`powerOf` null).
    skipped: (f) => STD.powerSkipped(f || {}).map((x) => x.it), skippedVi: "không hiện được (ô khoảng, ô quá hai số, mục hỏng)" },
  speed: { vi: "Tốc độ quay", catKey: "speed", oldNum: oldSpeedNum, read: (f) => STD.speedOf(f), text: (c) => STD.speedText(c),
    // Mục không phải số đơn (ô hai tốc độ) hoặc số ngoài 300–6000; model có mục như vậy giữ đường cũ cả model (`speedOf` null).
    skipped: (f) => (f?.speed || []).filter((it) => typeof it.value !== "number" || !STD.speedOf({ speed: [it] })), skippedVi: "không phải số rpm đơn (ô hai tốc độ / số ngoài 300–6000)" },
};
// Các số nguồn ghi của một giá trị bản chuẩn: giá trị gộp làm tròn (Khoa 30/11/2026) mang `members`; giá trị công suất mang `nums`.
const numsIn = (v) => (v.members ? v.members.map((m) => m.n) : v.nums || [v.n]);
const asNums = (x) => (x == null ? [] : Array.isArray(x) ? x : [x]);

// Một model: chữ cũ của nhóm ↔ fields bản chuẩn → loại khớp.
//   khop          cùng tập số, cùng số đứng đầu
//   gop-cach-viet cùng tập số và số đầu, đường cũ có nhiều cách viết hơn ("6" + "6L" là một giá trị ở bản chuẩn)
//   dau-hoa       cùng tập số, bản chuẩn có nhiều số bằng phiếu đứng đầu ("12 / 18") và số đầu cũ là một trong số đó
//   dau-khac      cùng tập số, số đứng đầu cũ không nằm trong số đứng đầu mới (bản chuẩn đếm NCC theo SỐ, đường cũ theo CHỮ)
//   moi-thieu     số có ở đường cũ, không có ở bản chuẩn (bản chuẩn bỏ ô không đọc ra số, dropspec / fixspec…)
//   moi-them      số có ở bản chuẩn, không có ở đường cũ
//   chi-cu        chỉ đường cũ có số (web sẽ ẩn khi dùng bản chuẩn)
//   chi-moi       chỉ bản chuẩn có
// Tỉ số nén sau gộp làm tròn (buoc-5-q2): tập số so mất / thêm là MỌI số nguồn ghi (members), "số đầu khác" xét số đầu cũ có
// nằm trong một nhóm đứng đầu không (cũ ghi 18.2, mới đứng đầu nhóm {18.2, 18.23} hiện 18.23: không khác), "bằng phiếu" đếm
// theo nhóm. `opt.round = false`: như trước khi gộp.
export function classify(group, oldG, fields, opt = {}) {
  const G = GROUP_DEF[group];
  const texts = (oldG?.values || []).map((v) => v.value);
  const read = (oldG?.values || []).map((v) => G.oldNum(v.value, v.label));
  const oldNums = [...new Set(read.flatMap(asNums))].sort((a, b) => a - b);
  const oldTop = read.length ? asNums(read[0])[0] ?? null : null;
  const skipped = G.skipped ? G.skipped(fields) : [];
  const c = G.read(fields, opt);
  const newNums = c ? [...new Set(c.values.flatMap(numsIn))].sort((a, b) => a - b) : [];
  const newTop = c ? c.top : [];
  const topNums = c ? c.values.filter((v) => !v.oneSource && newTop.includes(v.n)).flatMap(numsIn) : [];
  const merged = c ? c.values.filter((v) => v.members).length : 0;
  // Bố trí (chỉ nhóm xi lanh): in cạnh số để soát, không xếp loại.
  const oldLay = group === "cyl" ? [...new Set(texts.map(oldLayout).filter(Boolean))].sort() : [];
  const newLay = group === "cyl" && c ? c.layouts.map((l) => l.value).sort() : [];
  const groups = c ? c.values.filter((v) => v.members).map((v) => ({ n: v.n, members: v.members.map((m) => m.n) })) : [];
  // `unread`: chữ cũ không đọc ra số (không vào tập so mất / thêm).
  const unread = texts.filter((_, i) => !asNums(read[i]).length);
  const row = { texts, oldNums, oldTop, newNums, newTop, newText: G.text(c), oldLay, newLay, merged, groups, unread, skipped };
  if (!texts.length && !c) return null;
  if (!c) return { ...row, kind: "chi-cu" };
  if (!texts.length) return { ...row, kind: "chi-moi" };
  const lost = oldNums.filter((n) => !newNums.includes(n)), added = newNums.filter((n) => !oldNums.includes(n));
  if (lost.length) return { ...row, kind: "moi-thieu", lost, added };
  if (added.length) return { ...row, kind: "moi-them", lost, added };
  if (!G.noTop && !newTop.includes(oldTop) && !topNums.includes(oldTop)) return { ...row, kind: "dau-khac" };
  if (!G.noTop && newTop.length > 1) return { ...row, kind: "dau-hoa" };
  return { ...row, kind: texts.length > newNums.length ? "gop-cach-viet" : "khop" };
}
export const classifyCyl = (oldG, fields) => classify("cyl", oldG, fields);

// entries: build().engines; docs: Map key → doc bản chuẩn. → { group, counts, rows }
export function compare(group, entries, docs, opt = {}) {
  const G = GROUP_DEF[group], rows = [], counts = {};
  for (const e of entries) {
    const g = (e.specs || []).find((x) => x.key === G.catKey);
    const r = classify(group, g, docs.get(e.key)?.fields, opt);
    if (!r) continue;
    const left = G.note ? G.note(docs.get(e.key)) : null;
    rows.push({ key: e.key, model: e.model, suppliers: e.suppliers.length ?? e.suppliers.size, ...r, ...(left ? { left } : {}) });
    counts[r.kind] = (counts[r.kind] || 0) + 1;
  }
  // Model chỉ có ở bản chuẩn (không có ở danh mục): không thể xảy ra khi cùng đầu vào; đếm để lộ lệch dữ liệu.
  const known = new Set(entries.map((e) => e.key));
  counts["khong-co-o-danh-muc"] = [...docs.keys()].filter((k) => !known.has(k) && G.read(docs.get(k).fields)).length;
  return { group, counts, rows };
}
export const compareCyl = (entries, docs) => compare("cyl", entries, docs);

const KINDS = ["khop", "gop-cach-viet", "dau-hoa", "dau-khac", "moi-thieu", "moi-them", "chi-cu", "chi-moi", "khong-co-o-danh-muc"];
// `before`: kết quả compare của cùng nhóm khi CHƯA gộp làm tròn (tỉ số nén): bảng in thêm cột "trước gộp" và danh sách MỌI
// model có giá trị gộp.
export function mdOf({ group = "cyl", counts, rows }, before = null) {
  const total = rows.length;
  const lines = [`${GROUP_DEF[group].vi}, ${total} model động cơ có số ở ít nhất một đường:`, "", before ? "| loại | trước gộp làm tròn | sau gộp |" : "| loại | số model |", before ? "|---|---:|---:|" : "|---|---:|"];
  for (const k of KINDS) lines.push(before ? `| ${k} | ${before.counts[k] || 0} | ${counts[k] || 0} |` : `| ${k} | ${counts[k] || 0} |`);
  if (before) {
    const was = new Map(before.rows.map((r) => [r.key, r]));
    const merged = rows.filter((r) => r.merged);
    lines.push("", `Gộp làm tròn (roundCompat / roundGroups, chung với Gợi ý cấu hình): ${merged.length} model có giá trị gộp${merged.length ? ":" : "."}`);
    for (const r of merged.sort((a, b) => (a.key < b.key ? -1 : 1))) lines.push(`- ${r.model} (${r.suppliers} NCC): bản chuẩn ${JSON.stringify(r.newNums)}, đầu ${was.get(r.key)?.newTop.join(" / ")} → ${r.newTop.join(" / ")}; loại ${was.get(r.key)?.kind} → ${r.kind}`);
  }
  const wide = rows.flatMap((r) => (r.groups || []).filter((g) => g.members.length >= 3).map((g) => ({ r, g })));
  if (wide.length) {
    lines.push("", `Nhóm gộp từ ≥ 3 số (gộp bắc cầu): ${wide.length}:`);
    for (const { r, g } of wide.sort((a, b) => (a.r.key < b.r.key ? -1 : 1))) lines.push(`- ${r.model}: ${g.members.join(" / ")} → ${g.n}`);
  }
  if (GROUP_DEF[group].skipped) {
    const hit = rows.filter((r) => r.skipped?.length), kept = hit.filter((r) => !r.newNums.length);
    lines.push("", `Mục bản chuẩn ${GROUP_DEF[group].skippedVi || "không đọc được"} (không hiện): ${hit.reduce((m, r) => m + r.skipped.length, 0)} mục ở ${hit.length} model; ${kept.length} model không còn số nào nên giữ đường cũ.`);
    lines.push(`Model đường cũ có chữ không đọc ra số: ${rows.filter((r) => r.unread?.length).length}.`);
  }
  if (GROUP_DEF[group].note) {
    const left = rows.filter((r) => r.left);
    lines.push("", `Dòng "còn N nguồn … chưa tính": ${left.length} model (nguồn thiếu đơn vị ${left.reduce((m, r) => m + r.left.unit, 0)} ở ${left.filter((r) => r.left.unit).length} model; số chưa đọc chắc được ${left.reduce((m, r) => m + r.left.number, 0)} ở ${left.filter((r) => r.left.number).length} model; lý do khác ${left.reduce((m, r) => m + (r.left.other || 0), 0)} ở ${left.filter((r) => r.left.other).length} model).`);
    for (const r of left.sort((a, b) => (a.key < b.key ? -1 : 1))) lines.push(`- ${r.model}: ${STD.dispLeftText(r.left)}`);
  }
  if (group === "cyl") {
    const lay = (r) => `${r.oldLay.join("/")}→${r.newLay.join("/")}`;
    const layDiff = rows.filter((r) => r.oldLay.join("/") !== r.newLay.join("/"));
    lines.push("", `Bố trí xi lanh (in riêng, không nối vào số): cũ ↔ mới khác ở ${layDiff.length} model${layDiff.length ? `: ${Object.entries(layDiff.reduce((m, r) => ((m[lay(r)] = (m[lay(r)] || 0) + 1), m), {})).map(([k, n]) => `${k} ${n}`).join(", ")}` : ""}.`);
  }
  for (const k of ["dau-hoa", "dau-khac", "moi-thieu", "moi-them", "chi-cu", "chi-moi"]) {
    const list = rows.filter((r) => r.kind === k);
    if (!list.length) continue;
    lines.push("", `${k} (${list.length}${list.length > 25 ? ", 25 model nhiều NCC nhất" : ""}):`);
    for (const r of list.sort((a, b) => b.suppliers - a.suppliers || (a.key < b.key ? -1 : 1)).slice(0, 25)) lines.push(`- ${r.model} (${r.suppliers} NCC): cũ ${JSON.stringify(r.texts)} → mới ${JSON.stringify(r.newNums)}${r.newTop.length ? ` đầu ${r.newTop.join(" / ")}` : ""}`);
  }
  return lines.join("\n");
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2), opt = (k) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : null; };
  // --group cyl | compr | disp | cyl,compr (mặc định: mọi nhóm đã chuyển). --out <thư mục>: <nhóm>.tsv; --md <tệp>: mọi nhóm.
  const groups = (opt("--group") || Object.keys(GROUP_DEF).join(",")).split(",");
  const bad = groups.filter((g) => !GROUP_DEF[g]);
  if (bad.length) { console.error(`nhóm ${bad.join(", ")} chưa có (đã chuyển: ${Object.keys(GROUP_DEF).join(", ")})`); process.exit(2); }
  const { standardOf } = await import(pathToFileURL(path.join(ROOT, "spec-standard.mjs")).href);
  const CAT = globalThis.GenbidCatalog;
  const dir = path.join(ROOT, "cn");
  const list = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")))
    .filter((s) => s && s.status !== "incomplete");
  const built = CAT.build(list);
  const docs = new Map(standardOf(list, { built }).filter((d) => d.part === "engine").map((d) => [d.key, d]));
  const mds = [];
  if (opt("--out")) fs.mkdirSync(opt("--out"), { recursive: true });
  for (const g of groups) {
    const res = compare(g, built.engines, docs);
    // Nhóm gộp làm tròn (tỉ số nén, dung tích): in cả số trước gộp.
    const before = GROUP_DEF[g].round ? compare(g, built.engines, docs, { round: false }) : null;
    const wasKind = new Map((before?.rows || []).map((r) => [r.key, r.kind]));
    mds.push(mdOf(res, before));
    const noted = !!GROUP_DEF[g].note; // thêm hai cột cuối cho nhóm có dòng "chưa tính"
    if (opt("--out")) fs.writeFileSync(path.join(opt("--out"), `${g}.tsv`), [`key\tmodel\tncc\tloai\tcu_chu\tcu_so\tcu_dau\tmoi_so\tmoi_dau\tmoi_chu\tcu_bo_tri\tmoi_bo_tri\tgop_lam_tron\tloai_truoc_gop${noted ? "\tchua_tinh_don_vi\tchua_tinh_so" : ""}`, ...res.rows.map((r) => [r.key, r.model, r.suppliers, r.kind, r.texts.join(" ; "), r.oldNums.join(","), r.oldTop ?? "", r.newNums.join(","), r.newTop.join("/"), r.newText, r.oldLay.join("/"), r.newLay.join("/"), r.merged || "", wasKind.get(r.key) ?? "", ...(noted ? [r.left?.unit ?? "", r.left?.number ?? ""] : [])].join("\t"))].join("\n") + "\n");
  }
  const md = mds.join("\n\n");
  console.log(md);
  if (opt("--md")) fs.writeFileSync(opt("--md"), `${md}\n`);
}
