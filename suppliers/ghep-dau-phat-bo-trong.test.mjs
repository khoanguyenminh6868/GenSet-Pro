// ghep-dau-phat-bo-trong (điều phối 14/12/2026; Khoa 09/12/2026 "chỉ cần bất cứ đầu phát nào đáp ứng yêu cầu hsmt thì ghép vào"):
// IB2600626251, lượt Gợi ý 14/12 — #6 (aosif n104 "| AD46 | 43/34 | 46/37 | DP024CAP | 9.1 | 4 | 2.4 |") và #7 (elitech-power n10576, tờ một
// model "| Engine Model | 4TNV98") ra "Cấu hình ghép" + "Thiếu đầu phát": agent để trống `alternator` dù lượt có alt-fill.json.
// Nay `check` (makerAltFix → altAuto) tự đặt ứng viên ĐẦU TIÊN đạt kVA của CHÍNH cấu hình + mọi yêu cầu đầu phát khi chấm; không ứng viên nào
// đạt thì giữ trống + gap nêu lý do. Dòng dữ liệu là của NCC (cn/); yêu cầu HSMT ở đây là chữ tổng hợp, không chép HSMT.
process.env.GENBID_STD_ENGINE = "0";
process.env.GENBID_STD_CTL = "0";
import { test } from "node:test";
import assert from "node:assert/strict";
import * as B from "./config-bot.mjs";

const withOn = (fn) => { const was = process.env.GENBID_COMPOSED; process.env.GENBID_COMPOSED = "1"; try { return fn(); } finally { if (was === undefined) delete process.env.GENBID_COMPOSED; else process.env.GENBID_COMPOSED = was; } };
// Định mức tờ hãng cột liên tục H / 40 °C, 3 pha, như ratingsOf đọc (TAL 042 E [1016]: 39,5 kVA ở 380 V, 40 kVA ở 400 V).
const rt = (model, rows, supplierId, n) => rows.map(([volt, kVA]) => ({ part: "alternator", hz: 50, duty: "Cont.", phase: 3, rise: "H 125/40 °C", volt, kVA, lines: [`| ${model} | kVA | ${kVA}`], supplierId, n, model }));
const RT = { alt: new Map([["TAL042E", rt("TAL 042 E", [[380, 39.5], [400, 40]], "leroy-somer-fuzhou", 1016)], ["LSA423S5", rt("LSA 42.3 S5", [[380, 40], [400, 40]], "leroy-somer-fuzhou", 1008)],
  ["PI144J", rt("PI144J", [[380, 40], [400, 40]], "stamford-avk-china", 2001)], ["S1L2K1", rt("S1L2-K1", [[380, 45], [400, 45]], "stamford-avk-china", 2002)]]), attr: new Map() };
const sheet = (supplierId, n, kva) => ({ supplierId, n, label: "Continuous cấp H 125 K / 40 °C, 50 Hz, 3 pha, 380 / 400 V", kva, lines: [] });
const TAL = { model: "TAL 042 E", make: "Leroy-Somer", src: { kind: "maker", supplierId: "leroy-somer-fuzhou", n: 1016, url: "u", lines: [] }, fromMaker: true, kva: 39.5, rating: "Continuous cấp H 125 K / 40 °C", options: [], sheet: sheet("leroy-somer-fuzhou", 1016, 39.5) };
const LSA = { model: "LSA 42.3 S5", make: "Leroy-Somer", src: { kind: "maker", supplierId: "leroy-somer-fuzhou", n: 1008, url: "u", lines: [] }, fromMaker: true, kva: 40, rating: "Continuous cấp H 125 K / 40 °C", options: [], sheet: sheet("leroy-somer-fuzhou", 1008, 40) };
const PI = { model: "PI144J", make: "Stamford", src: { kind: "catalog", supplierId: "wintpower", n: 143, line: "| WT-KU47 | 34/42.5 | 37/47 | V3300-T | PI 144J | TAL-A42-F | WT184H | 2150x930x1150 | 1650x800x1080" }, sheet: sheet("stamford-avk-china", 2001, 40) };
const S1 = { model: "S1L2-K1", make: "Stamford", src: { kind: "catalog", supplierId: "kaihua-genset", n: 120, line: "| X | S1L2-K1 |" }, sheet: sheet("stamford-avk-china", 2002, 45) };
const LIST = [TAL, LSA, PI];
const REQS = B.altReqsOf([{ item: "Công suất đầu phát", requirement: "Công suất liên tục ≥ 40 kVA" }, { item: "Tần số", requirement: "50 Hz" }, { item: "Điện áp", requirement: "380/220V – 400/230V" }]);
const CAP = { value: 40, unit: "kVA" };
// Dòng chào (catalog.js): DP024CAP là dòng bảng (u.line); 4TNV98 là tờ một model (không u.line, src.line là một dòng của u.lines.rows).
const DP = { supplierId: "aosif", n: 104, line: "| AD46 | 43/34 | 46/37 | DP024CAP | 9.1 | 4 | 2.4 |", genset: "AD46", power: { prime: { kVA: 43, kW: 34 }, standby: { kVA: 46, kW: 37 } }, freq: 50, other: null };
const YM = { supplierId: "elitech-power", n: 10576, genset: "EPS40YMA-3S", power: { rated: { kVA: 40 } }, freq: null, other: null,
  lines: { header: [], rows: ["Model: EPS40YMA-3S | 40kVA | 3-Phase | 50Hz, 60Hz", "| Power (kVA) | 40", "| Engine Model | 4TNV98", "| Phase | 3-Phase"] } };
const built = { engines: [{ key: "DP024CAP", model: "DP024CAP", make: "Hyundai", uses: [DP] }, { key: "4TNV98", model: "4TNV98", make: "Yanmar", uses: [YM] }], alternators: [] };
const rowOf = (src) => (src?.supplierId === "aosif" && Number(src.n) === 104 && src.line === DP.line ? DP : null);
const sheetUseOf = (src) => (src?.supplierId === "elitech-power" && Number(src.n) === 10576 && YM.lines.rows.includes(src.line) ? YM : null);
const agentAlt = () => [{ item: "Công suất đầu phát", part: "alternator", status: "unclear", offered: "Nguồn không ghi" }, { item: "Cấp cách điện", part: "alternator", status: "unclear", offered: "Nguồn không ghi" }];
const cfg = (rank, engine, line, supplierId, n, make) => ({ rank, engine: { model: engine, make, src: { kind: "catalog", supplierId, n, line } }, alternator: null, controller: { model: "DSE7320 MKII", src: { kind: "maker", supplierId: "deep-sea-electronics", n: 1001 } },
  checks: [...agentAlt(), { item: "Công suất", part: "genset", status: "unclear" }], gaps: ["Dòng chào chưa ghi đầu phát, cần NCC nêu model và thông số đầu phát"] });
const result = () => ({ requirements: REQS, configs: [cfg(6, "DP024CAP", DP.line, "aosif", 104, "Hyundai"), cfg(7, "4TNV98", "| Engine Model | 4TNV98", "elitech-power", 10576, "Yanmar")] });
const fix = (r, altFill, extra = {}) => withOn(() => B.makerAltFix(r, { RT, built, rowOf, sheetUseOf, cap: CAP, problems: [], ...(altFill !== undefined ? { altFill } : {}), ...extra }));

test("rowKvaNeed: prime của dòng; không ghi prime → số kVA lớn nhất dòng ghi; không kVA → null", () => {
  assert.equal(B.rowKvaNeed(DP).kva, 43);
  assert.equal(B.rowKvaNeed(YM).kva, 40);
  assert.match(B.rowKvaNeed(YM).why, /không ghi công suất liên tục, lấy số lớn nhất dòng ghi 40 kVA \(không ghi mức\)/);
  assert.equal(B.rowKvaNeed({ power: { standby: { kVA: 46, kW: 37 } } }).kva, 46);
  // ghep-dau-phat-theo-dong (Khoa 14/12/2026): chỉ kW, máy 3 pha → kW / 0,8 (hoặc cosφ dòng ghi), chỉ để chọn đầu phát; 1 pha → không quy đổi.
  assert.deepEqual(B.rowKvaNeed({ power: { prime: { kW: 34 } } }).kva, 42.5);
  assert.deepEqual(B.rowKvaNeed({ power: { prime: { kW: 34 } } }).conv, { kW: 34, pf: 0.8, fromRow: false });
  assert.match(B.rowKvaNeed({ power: { prime: { kW: 34 } } }).why, /quy đổi theo cosφ 0,8 = 42,5 kVA, chỉ để chọn đầu phát/);
  // sua-1697 mục 3 (Khoa duyệt kW / 0,8): cosφ dòng 0,9 > 0,8 → dùng 0,8 (36 / 0,8 = 45), không phải 36 / 0,9 = 40.
  assert.equal(B.rowKvaNeed({ power: { prime: { kW: 36 } }, specs: [{ key: "pf", value: "0.9" }] }).kva, 45);
  assert.match(B.rowKvaNeed({ power: { prime: { kW: 34 } } }, { phase: 1 }).skip, /máy 1 pha: không quy đổi/);
  assert.match(B.rowKvaNeed({ genset: "X-1P", power: { prime: { kW: 34 } } }).skip, /máy 1 pha/);
  assert.equal(B.rowKvaNeed({}), null);
});

test("IB2600626251 #6 DP024CAP (prime 43 kVA): ba ứng viên 39,5–40 kVA đều dưới kVA của chính cấu hình → giữ trống, gap nêu lý do từng ứng viên", () => {
  const r = result();
  fix(r, LIST);
  const c = r.configs[0];
  assert.equal(c.alternator, null);
  const g = c.gaps.find((x) => /^Đầu phát ghép: code thử 3 ứng viên/.test(x));
  assert.ok(g, c.gaps.join(" / "));
  // sua-1697 mục 2: số nhỏ nhất ở điện áp HSMT (TAL 042 E 39,5 kVA ở 380 V).
  for (const [m, v] of [["TAL 042 E", "39,5"], ["LSA 42.3 S5", "40"], ["PI144J", "40"]]) assert.match(g, new RegExp(`${m.replace(/\./g, "\\.")} tờ hãng ${v} kVA \\(cột liên tục\\) < 43 kVA cần`));
  assert.match(g, /công suất liên tục của dòng 43 kVA, HSMT 40 kVA/);
  // Check của agent giữ nguyên (không đầu phát nào được ghép).
  assert.deepEqual(c.checks.filter((x) => x.part === "alternator"), agentAlt());
  // Có ứng viên đủ 43 kVA (S1L2-K1, NCC khác chào, tờ hãng 45 kVA) → ghép nó, check công suất đầu phát theo tờ hãng.
  const r2 = result();
  fix(r2, [...LIST, S1]);
  const d = r2.configs[0];
  assert.equal(d.alternator?.model, "S1L2-K1");
  assert.equal(d.alternator.label, B.ALT_FILL_LABEL);
  assert.equal(d.alternator.altFill.byCode, true); assert.equal(d.alternator.altFill.kva, 43);
  const pw = d.checks.find((x) => x.item === "Công suất đầu phát");
  assert.equal(pw.status, "met"); assert.equal(pw.rule, B.ALT_AUTO_RULE);
  assert.match(pw.note, /45 kVA ≥ 43 kVA \(công suất liên tục của dòng 43 kVA; HSMT 40 kVA\)/);
  assert.ok(d.gaps.some((x) => /^Đầu phát S1L2-K1 ghép theo dòng kaihua-genset \[120\] \(NCC khác chào\)/.test(x)), d.gaps.join(" / "));
  assert.ok(!d.gaps.some((x) => /^Đầu phát ghép: code thử/.test(x)));
});

test("IB2600626251 #7 4TNV98 (tờ một model, 40 kVA không ghi mức): TAL 042 E 39,5 kVA < 40 bị bỏ (sua-1697 mục 2), ghép LSA 42.3 S5 — nhãn, altFill, gap hỏi NCC, check đầu phát chấm lại, không NCC trọn bộ", () => {
  const r = result();
  fix(r, LIST);
  const c = r.configs[1];
  assert.equal(c.alternator?.model, "LSA 42.3 S5");
  assert.equal(c.alternator.fromMaker, true);
  assert.equal(c.alternator.label, "Đầu phát ghép, NCC chưa ghi trên dòng chào");
  assert.deepEqual({ kind: c.alternator.altFill.kind, supplierId: c.alternator.altFill.supplierId, n: c.alternator.altFill.n, byCode: c.alternator.altFill.byCode }, { kind: "maker", supplierId: "leroy-somer-fuzhou", n: 1008, byCode: true });
  assert.deepEqual(c.alternator.altFill.checksWas, agentAlt());
  // Check đầu phát của agent (viết cho "không có đầu phát") thay bằng check chưa rõ mới, để các hàm chấm của check chấm lại.
  const alt = c.checks.filter((x) => x.part === "alternator");
  assert.equal(alt.length, 2);
  assert.ok(alt.every((x) => x.status === "unclear" && x.altAuto && /LSA 42\.3 S5/.test(x.offered)));
  assert.ok(c.checks.some((x) => x.item === "Công suất" && x.part === "genset"));
  assert.ok(c.gaps.some((g) => /^Đầu phát LSA 42\.3 S5 ghép theo datasheet hãng leroy-somer-fuzhou \[1008\]; .*động cơ 4TNV98\./.test(g)), c.gaps.join(" / "));
  assert.equal(B.wholeSupplier({ ...c, controller: { model: "DSE7320 MKII", src: { kind: "catalog" } } }), false);
  assert.equal(B.cfgKindOf(c), "composed");
  // Soát #1690: dòng ghi 40 kVA không nói mức → gap nói rõ (một lần, lũy đẳng qua các lần chạy lại ở test lũy đẳng).
  assert.equal(c.gaps.filter((g) => g === "Đầu phát ghép: dòng chào ghi 40 kVA, không nói prime hay standby; code chọn đầu phát từ 40 kVA: cần NCC xác nhận mức công suất.").length, 1, c.gaps.join(" / "));
  assert.ok(!r.configs[0].gaps.some((g) => /không nói prime hay standby/.test(g)));
  assert.equal(B.cfgKindOf(r.configs[0]), "lack");
});

test("chấm thử: ứng viên có 'không đạt' khi chấm → thử ứng viên kế; không ứng viên nào → giữ trống + lý do", () => {
  const seen = [];
  const r = result();
  fix(r, LIST, { altTry: (t) => { seen.push(t.alternator.model); return t.alternator.model === "LSA 42.3 S5" ? ["Cấp cách điện"] : []; } });
  assert.equal(r.configs[1].alternator?.model, "PI144J");
  // TAL 042 E (39,5 kVA < 40) không tới bước chấm thử.
  assert.deepEqual(seen, ["LSA 42.3 S5", "PI144J"]);
  // Bản chấm thử là bản sao: check của cấu hình không mang kết quả chấm thử.
  const r2 = result();
  fix(r2, LIST, { altTry: () => ["Cấp cách điện"] });
  assert.equal(r2.configs[1].alternator, null);
  assert.match(r2.configs[1].gaps.find((g) => /^Đầu phát ghép:/.test(g)), /TAL 042 E tờ hãng 39,5 kVA \(cột liên tục\) < 40 kVA cần; LSA 42\.3 S5 không đạt khi chấm: Cấp cách điện; PI144J không đạt khi chấm: Cấp cách điện/);
});

test("không đè đầu phát dòng ghi / agent chọn; dòng chỉ ghi kW → không đoán; đồng bộ thương hiệu đầu phát → cùng họ động cơ", () => {
  // Agent đặt PI144J của danh sách: giữ (altFillPut), không byCode.
  const r = result();
  r.configs[1].alternator = { model: "PI144J", make: "Stamford", src: { ...PI.src } };
  fix(r, LIST);
  assert.equal(r.configs[1].alternator.model, "PI144J"); assert.ok(!r.configs[1].alternator.altFill.byCode);
  // Dòng ghi đầu phát: không ghép.
  const named = { ...DP, other: "S1L2-K1" }, b2 = { ...built, engines: [{ ...built.engines[0], uses: [named] }, built.engines[1]], alternators: [{ key: "S1L2K1", model: "S1L2-K1", make: "Stamford" }] };
  const r2 = result();
  r2.configs[0].alternator = { model: "S1L2-K1", make: "Stamford", src: { ...r2.configs[0].engine.src } };
  withOn(() => B.makerAltFix(r2, { RT, built: b2, rowOf: (s) => (rowOf(s) ? named : null), sheetUseOf, cap: CAP, problems: [], altFill: [...LIST, S1] }));
  assert.equal(r2.configs[0].alternator.model, "S1L2-K1"); assert.ok(!r2.configs[0].alternator.altFill);
  // Dòng chỉ ghi kW (34 kW): quy đổi 42,5 kVA theo cosφ 0,8 chỉ để chọn → ứng viên 40 kVA không đủ, S1L2-K1 45 kVA; gap nêu quy đổi.
  const kw = { ...DP, power: { prime: { kW: 34 } } };
  const r3 = result();
  withOn(() => B.makerAltFix(r3, { RT, built, rowOf: (s) => (rowOf(s) ? kw : null), sheetUseOf, cap: CAP, problems: [], altFill: [...LIST, S1] }));
  assert.equal(r3.configs[0].alternator?.model, "S1L2-K1");
  assert.deepEqual(r3.configs[0].alternator.altFill.conv, { kW: 34, pf: 0.8, fromRow: false });
  assert.ok(r3.configs[0].gaps.some((g) => /^Đầu phát ghép: dòng chào chỉ ghi kW, code quy đổi theo cosφ 0,8 \(34 kW → 42,5 kVA\) chỉ để chọn đầu phát, không phải số NCC chào/.test(g)), r3.configs[0].gaps.join(" / "));
  // Máy 1 pha (tên model đuôi -1P): không quy đổi, giữ trống.
  const kw1 = { ...kw, genset: "AD46-1P" }, r5 = result();
  withOn(() => B.makerAltFix(r5, { RT, built, rowOf: (s) => (rowOf(s) ? kw1 : null), sheetUseOf, cap: CAP, problems: [], altFill: [...LIST, S1] }));
  assert.equal(r5.configs[0].alternator, null);
  assert.match(r5.configs[0].gaps.find((g) => /^Đầu phát ghép:/.test(g)), /máy 1 pha: không quy đổi/);
  // Đồng bộ thương hiệu có đầu phát: Leroy-Somer không cùng họ Yanmar → bỏ cả ba.
  const r4 = result();
  fix(r4, LIST, { sync: { parts: ["engine", "alternator"], need: 2 } });
  assert.equal(r4.configs[1].alternator, null);
  assert.match(r4.configs[1].gaps.find((g) => /^Đầu phát ghép:/.test(g)), /HSMT đòi đồng bộ thương hiệu đầu phát với động cơ/);
});

test("lũy đẳng: chạy lại với alt-fill.json (gỡ rồi chọn lại) và kết quả lưu không tệp → y nguyên; cờ tắt / không tệp → không ghép", () => {
  const r = result();
  fix(r, LIST);
  const once = JSON.stringify(r.configs);
  fix(r, LIST);
  assert.equal(JSON.stringify(r.configs), once, "chạy lại với danh sách");
  fix(r, undefined);
  assert.equal(JSON.stringify(r.configs), once, "chạy lại kết quả đã lưu (không có alt-fill.json)");
  // Danh sách đổi (lượt sau có ứng viên đủ 43 kVA): gỡ bản ghép cũ của #7, chọn lại; #6 nay ghép.
  fix(r, [S1, ...LIST]);
  assert.equal(r.configs[0].alternator?.model, "S1L2-K1");
  assert.equal(r.configs[1].alternator?.model, "S1L2-K1");
  assert.deepEqual(r.configs[1].checks.filter((x) => x.part === "alternator").map((x) => x.item).sort(), ["Cấp cách điện", "Công suất đầu phát"].sort());
  assert.equal(r.configs[1].alternator.altFill.checksWas.length, 2, "check của agent cất lại đúng bản gốc, không lồng bản ghép cũ");
  assert.deepEqual(r.configs[1].alternator.altFill.checksWas, agentAlt());
  // Không danh sách (lượt cũ / cờ tắt): makerAltFix không tự ghép (soát #1409 L1 vẫn giữ: không có đường điền ngoài alt-fill.json).
  const r2 = result();
  fix(r2, undefined);
  assert.deepEqual(r2.configs.map((c) => c.alternator), [null, null]);
  const r3 = result();
  const was = process.env.GENBID_COMPOSED; process.env.GENBID_COMPOSED = "0";
  try { B.makerAltFix(r3, { RT, built, rowOf, sheetUseOf, cap: CAP, problems: [], altFill: LIST }); } finally { if (was === undefined) delete process.env.GENBID_COMPOSED; else process.env.GENBID_COMPOSED = was; }
  assert.deepEqual(r3.configs.map((c) => c.alternator), [null, null]);
});
