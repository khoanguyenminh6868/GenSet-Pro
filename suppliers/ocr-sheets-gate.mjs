// Chốt kiểm giai đoạn 2 của OCR tờ PDF (soát #1483 mục "Đề xuất chốt kiểm", sửa theo soát #1494): chạy sau MỖI lượt đọc của sheets-ocr.yml.
//   node suppliers/ocr-sheets-gate.mjs --ncc keypower --dir ocr-data/keypower --run <số lượt> [--keep <thư mục ảnh cắt>] [--summary <tệp md>]
//   node suppliers/ocr-sheets-gate.mjs --ncc keypower --dir <thư mục 48 tờ> --baseline <mã,mã,…>   (in mốc `gate` cho khung tờ)
// Lượt = MỌI `<mã>.json` của thư mục chưa có trong một `_gate-*.json` nào và không thuộc các tờ của mốc (`gate.sheets`): lượt lỗi
// giữa chừng (hết giờ fetch…) vẫn được chốt các tờ đã đọc (soát #1494 G1). Tự động: số tờ loại, số ô nhận theo trường, số tờ
// "không thấy nhãn / lưới", nhãn lạ, số tờ có `eye`. Danh sách soát mắt: 100 % ô `eye` + ô định danh của tờ bị loại; MỌI ô nước
// làm mát và khối lượng bản trần (khoảng rộng hơn ×10); mọi ô đủ phiếu của trường chưa có khoảng (`judge.pending`); 3 tờ ngẫu nhiên
// đủ ô (khác hãng); 30 ô ngẫu nhiên của các trường có khoảng; tờ đầu tiên của mỗi hãng / mẫu tờ chưa có trong 48 tờ: đủ ô; ô định
// danh của mọi tờ nhận theo đường C1 (model chưa đọc được; soát lần 2 #1494 N3).
// Ngẫu nhiên theo số lượt (chạy lại ra cùng danh sách). Ảnh cắt không thuộc danh sách bị xoá (chỉ đẩy ảnh cần soát).
// Điều kiện DỪNG (ghi `_dung.json`, ocr-sheets-run không đọc tiếp): tờ loại > 10 % lượt; một trường đọc được ít hơn kỳ vọng quá
// `LIMIT` = max(min(25 % ô có in, 50 % kỳ vọng), 3 độ lệch chuẩn nhị thức) khi lượt có ≥ 15 ô tờ CÓ in giá trị của trường (kỳ vọng
// = Σ tỉ lệ đọc của nhóm công suất ≤ 50 / 50–300 / > 300 kW ở 48 tờ; ô "không thấy nhãn" tính là ô có in khi trường có hàng trên
// ≥ 80 % tờ cùng nhóm của mốc; dưới 15 ô chỉ cảnh báo); một nhóm công suất in trường ở ≥ 8 tờ mà thiếu > max(80 % kỳ vọng
// nhóm, 3σ nhóm) (soát lần 3 #1494 S2); ≥ 3 tờ "không thấy nhãn / lưới"; nhãn lạ trên ≥ 2 tờ; lượt dừng vì 401 /
// 403 / 429 / CAPTCHA; tệp hỏng (`<mã>.json`, `_gate-*.json`, `_status.json` đọc lỗi / thiếu khoá, soát lần 2 #1494 G1b). Không
// dừng thì ghi `_cho-soat.json`: lượt kế chỉ chạy khi người soát xoá tệp này; thấy 1 số sai trong mẫu soát thì đổi tên thành `_dung.json`.
import fs from "node:fs";
import path from "node:path";
import { TEMPLATES, plain, dist, POWER_RATIO_WHY, POWER_ORDER_WHY } from "./ocr-sheets.mjs";

const RAND_SHEETS = 3, RAND_CELLS = 30, MIN_PRINTED = 15, ALWAYS = [["coolant", 1], ["weight", 1]];
// Hãng của tờ: ô hãng động cơ đã nhận, không có thì chữ trước "Engine" trong tiêu đề trang máy.
export const makeOf = (rec) => String(rec.judge?.keep?.engineMake?.[0] ?? (String(rec.web?.title ?? "").match(/([A-Za-z][\w-]*)\s+Engine/i) || [])[1] ?? "?").replace(/[®°]/g, "").trim().toUpperCase();
const missing = (why) => /^không thấy (nhãn|lưới)/.test(why ?? "");
// Mẫu tờ = tập khoá có hàng trên tờ (nhãn thấy được), xếp chữ cái.
export const shapeOf = (rec, T) => T.blocks.flatMap((b) => b.rows.map((r) => r.key)).filter((k) => !missing(rec.sheet?.bad?.[k])).sort().join(",");
// Nhãn đọc được của lưới mà không phải nhãn nào của khối (luật nhận nhãn như readImages).
export function strangeLabels(rec, T) {
  const out = [];
  T.blocks.forEach((b, j) => { for (const t of rec.sheet?.grid?.[j]?.labels ?? []) { const p = plain(t); if (p && !b.rows.some((r) => dist(p, plain(r.label)) <= Math.max(1, plain(r.label).length * 0.15))) out.push(p); } });
  return [...new Set(out)];
}
const ID_KEYS = ["model", "power", "hz", "engine", "fuel"];
// Tờ nhận theo đường C1 của `judge` (lý do ghi ở `drop.model`: "… nhận tờ vì công suất + Hz + … khớp trang").
export const viaC1 = (rec) => !rec.judge?.reject && /nhận tờ vì công suất \+ Hz/.test(rec.judge?.drop?.model ?? "");
const filled = (rec, k) => (rec.judge?.keep?.[k] ?? []).some((x) => x != null);
// Nhóm công suất của tờ (PRP điện, không có thì ESP, không có thì trang).
const kwOf = (p) => { const m = String(p ?? "").replace(/\s+/g, "").match(/^(\d+(?:\.\d+)?)\//); return m ? Number(m[1]) : null; };
export const groupOf = (rec) => { const kw = kwOf(rec.judge?.keep?.power?.[0]) ?? kwOf(rec.judge?.keep?.power?.[1]) ?? kwOf(rec.web?.prime) ?? kwOf(rec.web?.standby); return kw == null ? null : kw <= 50 ? "le50" : kw <= 300 ? "50-300" : "gt300"; };
// Ô của một trường trên tờ đã nhận: [{ col, printed, filled }]. Ô KHÔNG in giá trị: tờ ghi TBD / TBA / N/A / NA, hoặc hàng không
// có trên tờ (không thấy nhãn / lưới) — trừ khi `share(key)` ≥ 80 %: mốc cho thấy trường in trên ≥ 80 % tờ cùng nhóm, nên mất
// nhãn được tính là ô có in mà không đọc được (soát lần 2 #1494 N1: mất nhãn của trường ngoài `core` trước đây rời mẫu số).
// Tờ tự in lỗi tỉ số nén ("17:01", `judge` bỏ ô): không có số để đọc, như TBD (lượt 6 giai đoạn 2, điều phối 12/12/2026: 10 / 16 ô
// tỉ số nén trống của lượt là tờ in lỗi mà phép đếm tính là "có in, đọc hỏng" → dừng oan).
const MISPRINT = /\(lỗi in tỉ số nén\)/;
// Lượt 7 (điều phối 12/12/2026): ô công suất đề tờ in NHIỀU máy đề ("2x10", "2x8.5", "6/5.5", "4.2/5.0": khung NUM không nhận, không
// lưu số) và ô mà mọi lượt đọc trừ tối đa một là TBD / TBA / N/A ("TBD" ×5 + "8D") cũng là ô không có số đọc được. Không nới ngưỡng.
const MULTI = { startKw: /^\d+(?:\.\d+)?(?:[x×*]\d+(?:\.\d+)?|\/\d+(?:\.\d+)?)$/i }, NONE = /^(?:TBD|TBA|N\.?\/?A)$/i;
// Câu 5 (điều phối 13/12/2026, lượt 13): ô công suất động cơ in "NA/1500" (p290) hay "-/1500" (p391): không có số kW, như TBD.
const NONE_KEY = { engPrime: /^(?:N\.?\/?A\.?|-)\/\d{4}/i, engStandby: /^(?:N\.?\/?A\.?|-)\/\d{4}/i };
const unreadable = (key, votes) => {
  const v = (votes ?? []).map((x) => String(x ?? "").replace(/\s+/g, "")).filter(Boolean);
  if (v.length < 3) return false;
  const most = (r) => v.filter((x) => r.test(x)).length >= v.length - 1;
  return most(NONE) || (MULTI[key] != null && most(MULTI[key])) || (NONE_KEY[key] != null && most(NONE_KEY[key]));
};
export const ROW_SHARE = 0.8;
export function cellStats(rec, T, share = () => 0) {
  const out = {};
  for (const b of T.blocks) for (const r of b.rows) {
    const n = (r.cols ?? b.cols).length, bad = rec.sheet?.bad ?? {}, drop = rec.judge?.drop ?? {}, lost = missing(bad[r.key]) && share(r.key) < ROW_SHARE;
    out[r.key] = Array.from({ length: n }, (_, i) => { const k = `${r.key}${i ? "#2" : ""}`, none = lost || /^tờ ghi/.test(bad[k] ?? "") || /^tờ ghi/.test(drop[k] ?? "") || MISPRINT.test(drop[k] ?? "");
      const filled = rec.judge?.keep?.[r.key]?.[i] != null;
      return { col: i + 1, printed: !none && (filled || !unreadable(r.key, rec.sheet?.raw?.[r.key]?.[i])), filled }; });
  }
  return out;
}
// Tỉ lệ tờ của nhóm có hàng của trường, theo mốc ([đọc, có in, tờ có hàng, tờ]).
const shareOf = (base, g) => (k) => { const a = base.groups?.[k]?.[g]; return a?.[3] ? a[2] / a[3] : 0; };
// Mốc từ các tờ đã soát: theo trường × nhóm công suất [đọc được, có in, tờ có hàng, tờ nhận] (ô có in tính như `cellStats` với
// tỉ lệ tờ có hàng của chính mốc), khoá luôn có nhãn, nhãn lạ đã biết, hãng, mẫu tờ, danh sách tờ của mốc (không chốt lại).
export function baselineOf(recs, T) {
  const read = recs.filter((r) => r.sheet), ok = read.filter((r) => !r.judge.reject), keys = T.blocks.flatMap((b) => b.rows.map((r) => r.key)), groups = {};
  for (const r of ok) { const g = groupOf(r); if (!g) continue; for (const k of keys) { const a = ((groups[k] ||= {})[g] ||= [0, 0, 0, 0]); a[3]++; if (!missing(r.sheet.bad?.[k])) a[2]++; } }
  for (const r of ok) { const g = groupOf(r); if (!g) continue; const st = cellStats(r, T, shareOf({ groups }, g)); for (const k of keys) for (const c of st[k]) if (c.printed) { const a = groups[k][g]; a[1]++; if (c.filled) a[0]++; } }
  for (const k of keys) { for (const g of Object.keys(groups[k] ?? {})) if (!groups[k][g][1]) delete groups[k][g]; if (groups[k] && !Object.keys(groups[k]).length) delete groups[k]; }
  return {
    sheets: recs.map((r) => r.id), groups,
    core: keys.filter((k) => read.every((r) => !missing(r.sheet.bad?.[k]))), knownLabels: [...new Set(read.flatMap((r) => strangeLabels(r, T)))].sort(),
    makes: [...new Set(read.map(makeOf))].sort(), shapes: [...new Set(read.map((r) => shapeOf(r, T)))].sort(),
  };
}
// So tỉ lệ đọc của lượt với kỳ vọng theo nhóm: { key: { n, got, expect, sd, short, verdict: "dừng" | "cảnh báo" | null } }.
export const LIMIT = ({ n, expect, sd }) => Math.max(Math.min(0.25 * n, 0.5 * expect), 3 * sd);
export const LIMIT_TEXT = "max(min(25 % ô có in, 50 % kỳ vọng), 3σ)";
// Soát lần 3 #1494 S2: ngưỡng cả lượt bỏ lọt MỘT nhóm công suất mất hết ô trong lượt trộn (nhóm 50–300 kW = 23 % lượt 94 tờ mất
// 100 % ô: thiếu 22 < 25 % × 94). Thêm điều kiện theo từng nhóm: trường có in ở ≥ GROUP_MIN_SHEETS tờ của nhóm mà thiếu
// > max(GROUP_SHARE × kỳ vọng nhóm, 3σ nhị thức của nhóm) → dừng (GROUP_SHARE 0,8: điều phối chọn 12/12/2026, #1522). Đo trên
// 2.000 lượt rút có hoàn lại từ 48 tờ mốc, lượt dừng oan thêm chỉ vì luật nhóm (48 / 94 tờ): 50 % không 3σ 77 % / 61 %; 50 % + 3σ
// 9 % / 7 %; 80 % + 3σ 2,9 % / 1,6 %. Một nhóm mất 100 % ô trong lượt trộn 94 tờ dừng ở 146 / 154 cặp trường × nhóm với mọi ngưỡng
// có 3σ (8 cặp không dừng: nhóm chỉ đọc được ở ≤ 6 tờ). `groups` của mỗi trường:
// { nhóm: { sheets, n, got, expect, sd, short, limit, verdict } }.
export const GROUP_MIN_SHEETS = 8, GROUP_SHARE = 0.8;
export const GROUP_LIMIT = ({ expect, sd }) => Math.max(GROUP_SHARE * expect, 3 * sd);
export function fillCheck(ok, T, base, limit = LIMIT, groupLimit = GROUP_LIMIT) {
  const out = {}, st = ok.map((r) => { const g = groupOf(r); return [g, cellStats(r, T, shareOf(base, g))]; });
  for (const k of T.blocks.flatMap((b) => b.rows.map((r) => r.key))) {
    let n = 0, got = 0, expect = 0, v = 0;
    const byGroup = {};
    for (const [g, s] of st) {
      const a = base.groups?.[k]?.[g]; if (!a || !a[1]) continue;
      const p = a[0] / a[1], G = (byGroup[g] ||= { sheets: 0, n: 0, got: 0, expect: 0, v: 0 });
      if (s[k].some((c) => c.printed)) G.sheets++;
      for (const c of s[k]) if (c.printed) { n++; got += c.filled ? 1 : 0; expect += p; v += p * (1 - p); G.n++; G.got += c.filled ? 1 : 0; G.expect += p; G.v += p * (1 - p); }
    }
    const sd = Math.sqrt(v), short = expect - got, lim = limit({ n, expect, sd }), over = n && short > lim;
    const groups = Object.fromEntries(Object.entries(byGroup).map(([g, G]) => { const sh = G.expect - G.got, gsd = Math.sqrt(G.v), gl = groupLimit({ expect: G.expect, sd: gsd });
      return [g, { sheets: G.sheets, n: G.n, got: G.got, expect: +G.expect.toFixed(1), sd: +gsd.toFixed(2), short: +sh.toFixed(1), limit: +gl.toFixed(1), verdict: G.sheets >= GROUP_MIN_SHEETS && sh > gl ? "dừng" : null }]; }));
    out[k] = { n, got, expect: +expect.toFixed(1), sd: +sd.toFixed(2), short: +short.toFixed(1), limit: +lim.toFixed(1), verdict: over ? (n >= MIN_PRINTED ? "dừng" : "cảnh báo") : null, groups };
  }
  return out;
}
const GROUP_NAME = { le50: "≤ 50 kW", "50-300": "50–300 kW", gt300: "> 300 kW" };
// Số giả ngẫu nhiên theo hạt (mulberry32), trộn danh sách.
const rng = (seed) => { let a = [...String(seed)].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261); return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const shuffle = (xs, r) => { const a = [...xs]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const cellsOf = (rec) => Object.entries(rec.sheet?.boxes ?? {}).flatMap(([k, bs]) => bs.map((b, i) => b && { id: rec.id, key: k, col: i + 1 }).filter(Boolean));

// Chốt một lượt. recs: bản ghi của các tờ trong lượt; status: `_status.json` của lượt; base: mốc (`T.gate`).
export function gateOf(recs, T, status, base, seed) {
  const r = rng(seed), read = recs.filter((x) => x.sheet), ok = read.filter((x) => !x.judge.reject), rejected = read.filter((x) => x.judge.reject);
  const review = [], add = (c, why) => { if (!review.some((x) => x.id === c.id && x.key === c.key && x.col === c.col)) review.push({ ...c, why }); };
  const full = (rec, why) => cellsOf(rec).forEach((c) => add(c, why));
  // 100 % ô eye (công suất tờ khác web) và ô định danh của tờ bị loại.
  for (const x of ok) for (const k of x.judge.eye ?? []) add({ id: x.id, key: "power", col: k === "standby" ? 2 : 1 }, "eye: công suất tờ khác web");
  // Ô công suất bị `judge` bỏ vì kW / kVA lệch 0,8 hoặc PRP > ESP (giai đoạn 2 lượt 3, p274): soát ảnh, không lấy số khác thay.
  // Soát #1533 N1: luật PRP > ESP bỏ CẢ HAI cột nhưng chỉ ghi `drop.power` → đưa cả cột 2 vào danh sách.
  for (const x of ok) for (const [k, col] of [["power", 1], ["power#2", 2]]) { const why = x.judge.drop?.[k] ?? ""; if (why.includes(POWER_RATIO_WHY) || why.includes(POWER_ORDER_WHY)) for (const c of k === "power" && why.includes(POWER_ORDER_WHY) ? [1, 2] : [col]) add({ id: x.id, key: "power", col: c }, `công suất bị bỏ: ${why.split(":")[0]}`); }
  for (const x of rejected) for (const c of cellsOf(x)) if (ID_KEYS.includes(c.key)) add(c, `tờ bị loại: ${x.judge.reject}`);
  // Soát lần 2 #1494 N3: tờ nhận theo đường C1 (model chưa đọc được, nhận nhờ công suất + Hz + mã động cơ / tiêu hao khớp trang;
  // tiêu hao trùng giữa hai máy cùng công suất có thật) → mọi ô định danh vào danh sách soát.
  for (const x of ok) if (viaC1(x)) for (const c of cellsOf(x)) if (ID_KEYS.includes(c.key)) add(c, "tờ nhận theo đường C1 (model chưa đọc được): soát ô định danh");
  // Mọi ô nước làm mát / khối lượng bản trần đã nhận (khoảng rộng hơn ×10) và mọi ô đủ phiếu của trường chưa có khoảng.
  for (const x of ok) for (const [k, col] of ALWAYS) if (x.judge.keep[k]?.[col - 1] != null) add({ id: x.id, key: k, col }, "khoảng rộng hơn ×10: soát mọi ô");
  for (const x of ok) for (const [k, vs] of Object.entries(x.judge.pending ?? {})) vs.forEach((v, i) => v != null && add({ id: x.id, key: k, col: i + 1, value: v }, "trường chưa có khoảng: soát để đặt khoảng"));
  // Tờ đầu tiên của mỗi hãng / mẫu tờ chưa có trong mốc: đủ ô.
  const newMake = new Map(), newShape = new Map();
  for (const x of read) { const m = makeOf(x), s = shapeOf(x, T); if (!base.makes.includes(m) && !newMake.has(m)) newMake.set(m, x); if (!base.shapes.includes(s) && !newShape.has(s)) newShape.set(s, x); }
  for (const [m, x] of newMake) full(x, `hãng mới ${m}: tờ đầu tiên, đủ ô`);
  for (const [, x] of newShape) full(x, "mẫu tờ mới (tập hàng khác 48 tờ): tờ đầu tiên, đủ ô");
  // 3 tờ ngẫu nhiên đủ ô, khác hãng.
  const seen = new Set(), picks = [];
  for (const x of shuffle(ok, r)) { if (picks.length >= RAND_SHEETS) break; if (seen.has(makeOf(x))) continue; seen.add(makeOf(x)); picks.push(x); }
  for (const x of picks) full(x, "tờ ngẫu nhiên: đủ ô");
  // 30 ô ngẫu nhiên của các trường C2 (có khoảng hợp lý) đã nhận.
  const c2 = ok.flatMap((x) => Object.keys(T.ranges ?? {}).flatMap((k) => (x.judge.keep[k] ?? []).map((v, i) => v != null && { id: x.id, key: k, col: i + 1 }).filter(Boolean)));
  for (const c of shuffle(c2, r).slice(0, RAND_CELLS)) add(c, "ô C2 ngẫu nhiên");
  // Giai đoạn 2 (điều phối 12/12/2026, sau p274): MỌI ô công suất đã cắt của tờ nhận vào danh sách soát, sau mọi luật khác (lý do của luật khác giữ) (ảnh hàng công suất được giữ).
  for (const x of ok) for (const c of cellsOf(x)) if (c.key === "power") add(c, "công suất: soát mọi ô của tờ nhận");
  // Số liệu tự động + điều kiện dừng.
  const keys = T.blocks.flatMap((b) => b.rows.map((x) => x.key)), fill = fillCheck(ok, T, base);
  const noLabel = read.filter((x) => Object.entries(x.sheet.bad ?? {}).some(([k, w]) => /^không thấy lưới/.test(w) || (base.core.includes(k) && missing(w))));
  const strange = new Map(); for (const x of read) for (const l of strangeLabels(x, T)) if (!base.knownLabels.includes(l)) strange.set(l, [...(strange.get(l) ?? []), x.id]);
  const stop = [], warn = [], pct = (a, b) => (b ? Math.round((100 * a) / b) : 0);
  if (status?.stop) stop.push(`lượt dừng: ${status.stop}`);
  if (status?.error) warn.push(`lượt lỗi giữa chừng: ${status.error} (các tờ đã đọc vẫn được chốt)`);
  if (read.length && rejected.length / read.length > 0.1) stop.push(`tờ bị loại ${rejected.length} / ${read.length} > 10 %`);
  for (const [k, f] of Object.entries(fill)) if (f.verdict) (f.verdict === "dừng" ? stop : warn).push(`trường ${k} đọc ${f.got} / ${f.n} ô có in (${pct(f.got, f.n)} %), kỳ vọng ${f.expect} (${pct(f.expect, f.n)} %), thiếu ${f.short} > ngưỡng ${f.limit} = ${LIMIT_TEXT} (25 % = ${(0.25 * f.n).toFixed(1)}, 50 % kỳ vọng = ${(0.5 * f.expect).toFixed(1)}, 3σ = ${(3 * f.sd).toFixed(1)})${f.verdict === "cảnh báo" ? ` — dưới ${MIN_PRINTED} ô có in nên chỉ cảnh báo` : ""}`);
  for (const [k, f] of Object.entries(fill)) if (f.verdict !== "dừng") for (const [gr, G] of Object.entries(f.groups ?? {})) if (G.verdict === "dừng")
    stop.push(`trường ${k} nhóm ${GROUP_NAME[gr] ?? gr}: in ở ${G.sheets} tờ, đọc ${G.got} / ${G.n} ô có in, kỳ vọng ${G.expect}, thiếu ${G.short} > ngưỡng ${G.limit} = max(${Math.round(100 * GROUP_SHARE)} % kỳ vọng nhóm = ${(GROUP_SHARE * G.expect).toFixed(1)}, 3σ = ${(3 * G.sd).toFixed(1)})`);
  if (noLabel.length >= 3) stop.push(`${noLabel.length} tờ "không thấy nhãn / lưới" (mẫu tờ mới?): ${noLabel.map((x) => x.id).join(" ")}`);
  for (const [l, ids] of strange) if (ids.length >= 2) stop.push(`nhãn lạ "${l}" trên ${ids.length} tờ: ${ids.join(" ")}`);
  return {
    sheets: read.length, accepted: ok.length, noPdf: recs.filter((x) => !x.sheet).map((x) => ({ id: x.id, why: x.why ?? null })), rejected: rejected.map((x) => ({ id: x.id, why: x.judge.reject, model: x.sheet.raw?.model?.[0] ?? null })),
    failed: status?.failed ?? [], fill, cellsByField: Object.fromEntries(keys.map((k) => [k, ok.reduce((a, x) => a + (x.judge.keep[k] ?? []).filter((v) => v != null).length, 0)])),
    noLabel: noLabel.map((x) => x.id), strangeLabels: Object.fromEntries(strange), eye: ok.filter((x) => x.judge.eye?.length).map((x) => x.id),
    newMakes: [...newMake.keys()], newShapes: [...newShape.values()].map((x) => x.id), review, stop, warn,
  };
}

export function markdownOf(g, run) {
  const L = [`## Chốt kiểm OCR lượt ${run}`, "", `- Tờ đọc: ${g.sheets}, nhận ${g.accepted}, loại ${g.rejected.length}${g.rejected.length ? ": " + g.rejected.map((x) => `${x.id} (${x.why})`).join("; ") : ""}; trang không có / nhiều tờ PDF: ${g.noPdf.length}`,
    `- Tờ lỗi tải: ${g.failed.length}; tờ có eye: ${g.eye.join(" ") || "0"}; tờ không thấy nhãn / lưới: ${g.noLabel.join(" ") || "0"}`,
    `- Nhãn lạ: ${Object.entries(g.strangeLabels).map(([l, ids]) => `"${l}" (${ids.join(" ")})`).join("; ") || "0"}; hãng mới: ${g.newMakes.join(" ") || "0"}; mẫu tờ mới: ${g.newShapes.join(" ") || "0"}`,
    `- Ô nhận theo trường: ${Object.entries(g.cellsByField).filter(([, n]) => n).map(([k, n]) => `${k} ${n}`).join(", ")}`,
    `- Soát mắt: ${g.review.length} ô (ảnh ở nhánh tạm của lượt)`, ...g.warn.map((w) => `- Cảnh báo: ${w}`), "", g.stop.length ? `**DỪNG:** ${g.stop.join("; ")}` : "Không chạm điều kiện dừng; chờ soát mắt (`_cho-soat.json`)."];
  return L.join("\n") + "\n";
}

// Ghi JSON qua tệp tạm `<tệp>.part` rồi đổi tên (soát lần 2 #1494 G1b): tiến trình bị giết giữa lúc ghi không để lại `<mã>.json`
// cắt cụt. Tệp `.part` không khớp `*.json` nên chốt kiểm không đọc; ocr-sheets-run xoá chúng khi bắt đầu lượt.
export function writeJsonAtomic(file, obj) {
  const tmp = `${file}.part`;
  fs.writeFileSync(tmp, JSON.stringify(obj, null, 1) + "\n");
  fs.renameSync(tmp, file);
}
// Mã tờ của thư mục kết quả: mọi `<mã>.json` không bắt đầu bằng `_`.
export const sheetIds = (dir) => fs.readdirSync(dir).filter((f) => f.endsWith(".json") && !f.startsWith("_")).map((f) => f.slice(0, -5)).sort();
// Tờ đã chốt = tờ của mốc (`gate.sheets`) + `ids` của mọi `_gate-*.json`. `bad`: tệp `_gate-*.json` đọc lỗi (JSON hỏng, thiếu
// `ids`) — khi đó KHÔNG biết tờ nào đã chốt.
export function gatedOf(dir, T) {
  const ids = new Set(T.gate?.sheets ?? []), bad = [];
  for (const f of fs.readdirSync(dir).filter((f) => /^_gate-.+\.json$/.test(f)).sort()) {
    try { const j = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")); if (!Array.isArray(j?.ids)) throw new Error("thiếu khoá ids"); for (const id of j.ids) ids.add(id); }
    catch (e) { bad.push(`${f}: ${e.message}`); }
  }
  return { ids, bad };
}
// Tờ chưa chốt (`todo`) + tệp `_gate-*.json` hỏng (`bad`). ocr-sheets-run không đọc tờ mới khi một trong hai khác rỗng.
export function ungatedOf(dir, T) { const { ids, bad } = gatedOf(dir, T); return { todo: sheetIds(dir).filter((id) => !ids.has(id)), bad }; }
// Bản ghi tờ chốt kiểm dùng được không: null = được, không thì lý do. Tờ không có PDF (`sheet: null`) được.
export function recordProblem(rec, id) {
  if (!rec || typeof rec !== "object" || Array.isArray(rec)) return "không phải đối tượng JSON";
  if (rec.id !== id) return `khoá id "${rec.id}" khác tên tệp`;
  if (rec.sheet == null) return null;
  if (typeof rec.sheet !== "object") return "khoá sheet không phải đối tượng";
  if (!rec.judge || typeof rec.judge !== "object") return "có sheet mà không có judge";
  if (!rec.judge.keep || typeof rec.judge.keep !== "object") return "judge thiếu khoá keep";
  return null;
}

// Chốt các tờ chưa chốt của thư mục kết quả; ghi `_gate-<run>.json`, `_cho-soat.json` / `_dung.json`; xoá ảnh ngoài danh sách soát.
// Không ném lỗi vì tệp hỏng (soát lần 2 #1494 G1b): `_gate-*.json` hỏng → `_dung.json`, không chốt gì (không biết tờ nào đã chốt);
// `<mã>.json` hỏng / thiếu khoá, `_status.json` hỏng, hay chính phép chốt lỗi → `_dung.json` nêu tệp hỏng. Tờ hỏng không vào
// `_gate-<run>.json` nên còn "chưa chốt": ocr-sheets-run vẫn không đọc tờ mới tới khi sửa tệp và chốt lại.
// Trả null (không có tờ mới), hoặc kết quả `gateOf` kèm `broken` (danh sách tệp hỏng), hoặc `{ fatal: true, broken, stop }`.
export function gateDir(dir, T, run, { keep = null, ncc = "" } = {}) {
  const dung = (stop, extra = {}) => writeJsonAtomic(path.join(dir, "_dung.json"), { run, stop, ...extra, note: "Chạm điều kiện dừng: chỉ xoá khi điều phối / Khoa cho chạy tiếp." });
  const clearCrops = (want) => { if (keep && fs.existsSync(keep)) for (const id of fs.readdirSync(keep)) {
    const d = path.join(keep, id); if (!fs.statSync(d).isDirectory()) { fs.rmSync(d); continue; }
    for (const f of fs.readdirSync(d)) { const m = f.match(/^(\w+)-c(\d+)-p\d+-x\d+-y\d+\.png$/); if (!m || !want(id, m[1], Number(m[2]))) fs.rmSync(path.join(d, f)); }
    if (!fs.readdirSync(d).length) fs.rmdirSync(d);
  } };
  const { todo: ids, bad: badGate } = ungatedOf(dir, T);
  if (badGate.length) {
    const stop = badGate.map((b) => `tệp hỏng ${b}: không biết tờ nào đã chốt, không chốt tờ nào`);
    dung(stop, { broken: badGate }); clearCrops(() => false);
    return { fatal: true, broken: badGate, stop };
  }
  if (!ids.length) return null;
  const broken = [], recs = [];
  for (const id of ids) {
    let rec, why;
    try { rec = JSON.parse(fs.readFileSync(path.join(dir, `${id}.json`), "utf8")); why = recordProblem(rec, id); } catch (e) { why = `JSON hỏng (${e.message})`; }
    if (why) broken.push(`${id}.json: ${why}`); else recs.push(rec);
  }
  const stFile = path.join(dir, "_status.json");
  let st = null;
  try { st = fs.existsSync(stFile) ? JSON.parse(fs.readFileSync(stFile, "utf8")) : null; } catch (e) { broken.push(`_status.json: JSON hỏng (${e.message})`); }
  const status = st && !st.gated ? st : null;
  let g = null;
  try { g = gateOf(recs, T, status, T.gate, run); } catch (e) { broken.push(`chốt kiểm lỗi (${e.message})`); }
  if (!g) {
    const stop = broken.map((b) => `tệp hỏng ${b}`);
    dung(stop, { broken }); clearCrops(() => false);
    return { fatal: true, broken, stop };
  }
  g.broken = broken;
  g.stop.push(...broken.map((b) => `tệp hỏng ${b} (tờ này chưa chốt; sửa tệp rồi chốt lại)`));
  // Soát lần 3 #1494 S3: "Re-run" workflow giữ nguyên run_id → `_gate-<run>.json` có sẵn KHÔNG ghi đè (tờ của lần chạy trước sẽ
  // thành "chưa chốt"): ghi `_gate-<run>-2.json`, `-3`…
  let gateName = `_gate-${run}.json`;
  for (let i = 2; fs.existsSync(path.join(dir, gateName)); i++) gateName = `_gate-${run}-${i}.json`;
  g.gateFile = gateName;
  // Soát lần 3 #1494 S1: tệp chặn (`_dung.json` / `_cho-soat.json`) ghi TRƯỚC `_gate-*.json`. Bị giết giữa hai lệnh ghi thì còn tệp
  // chặn mà tờ chưa chốt: lượt kế dừng, bước Checkpoint chốt lại. Thứ tự ngược lại để lại tờ đã chốt mà không có danh sách soát.
  if (g.stop.length) dung(g.stop, { review: g.review.length, broken });
  else writeJsonAtomic(path.join(dir, "_cho-soat.json"), { run, stop: [], review: g.review.length, note: `Soát ${g.review.length} ô của ${gateName} (ảnh: nhánh tmp/${ncc}-crops-${run}). Đúng hết: xoá tệp này rồi push. Có 1 số sai: đổi tên thành _dung.json.` });
  writeJsonAtomic(path.join(dir, gateName), { run, at: new Date().toISOString(), ids: recs.map((x) => x.id), ...g });
  if (st) writeJsonAtomic(stFile, { ...st, gated: run });
  clearCrops((id, key, col) => g.review.some((c) => c.id === id && c.key === key && c.col === col));
  return g;
}

const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
if (process.argv[1]?.endsWith("ocr-sheets-gate.mjs")) {
  const T = TEMPLATES[arg("ncc")], dir = arg("dir"), load = (id) => JSON.parse(fs.readFileSync(path.join(dir, `${id}.json`), "utf8"));
  if (!T) { console.error("không có khung tờ"); process.exit(2); }
  if (arg("baseline")) { console.log(JSON.stringify(baselineOf(arg("baseline").split(",").map(load), T), null, 1)); process.exit(0); }
  if (!T.gate) { console.error("khung tờ chưa có mốc `gate`"); process.exit(2); }
  const run = arg("run", "local"), g = gateDir(dir, T, run, { keep: arg("keep"), ncc: arg("ncc") });
  if (!g) { console.log("không có tờ mới để chốt"); process.exit(0); }
  const md = g.fatal ? `## Chốt kiểm OCR lượt ${run}\n\n**DỪNG:** ${g.stop.join("; ")}\n` : markdownOf(g, run);
  if (arg("summary")) fs.appendFileSync(arg("summary"), md);
  console.log(md);
  // Tệp hỏng: bước Checkpoint đỏ để thấy ngay (đã ghi `_dung.json`, lượt kế không đọc).
  if (g.broken?.length) process.exitCode = 3;
}
