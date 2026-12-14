// sua-1697 (soát #1697, điều phối 14/12/2026): đầu phát ghép cho dòng NCC không ghi đầu phát.
// 1. Đầu phát AI đặt (alt-fill.json) qua altFit ở mức của CHÍNH dòng (max HSMT, rowKvaNeed), cùng Hz / pha / điện áp; không đạt → gỡ, code chọn lại.
// 2. Không dung sai 0,5 kVA cho đầu phát ghép theo dòng (Khoa duyệt "dòng ghi 40 kVA thì đầu phát từ 40 kVA trở lên"); luật chung giữ.
// 3. kW → kVA: cosφ của dòng chỉ nhận khi ≤ 0,8 (Khoa duyệt kW / 0,8).
// 4. Dòng không ghi công suất: điền theo mức HSMT + gap cần NCC xác nhận.
// 5. noteDropped không báo "Code đã bỏ" cho cấu hình code đã điền / gỡ đầu phát (so theo tổ máy + động cơ).
// 6. altAuto tìm thêm tờ hãng ở mức của chính dòng (không phụ thuộc dòng khác trong alt-fill.json).
// Khoa duyệt: dòng chỉ ghi dự phòng → đầu phát ≥ số dự phòng, không chia 1,1.
// Dữ liệu ở đây là tổng hợp (không chép HSMT, không chép dòng NCC thật).
process.env.GENBID_STD_ENGINE = "0";
process.env.GENBID_STD_CTL = "0";
import { test } from "node:test";
import assert from "node:assert/strict";
import * as B from "./config-bot.mjs";

const withFlag = (v, fn) => { const was = process.env.GENBID_COMPOSED; process.env.GENBID_COMPOSED = v; try { return fn(); } finally { if (was === undefined) delete process.env.GENBID_COMPOSED; else process.env.GENBID_COMPOSED = was; } };
const withOn = (fn) => withFlag("1", fn);
// Cột liên tục H / 40 °C, 3 pha; `rows` [[volt, kVA, hz?]].
const rt = (model, rows, supplierId, n) => rows.map(([volt, kVA, hz = 50]) => ({ part: "alternator", hz, duty: "Cont.", phase: 3, rise: "H 125/40 °C", volt, kVA, lines: [`| ${model} | ${volt} | ${kVA}`], supplierId, n, model, url: "u" }));
const RT = { alt: new Map([
  ["LS395", rt("LS 39.5", [[380, 39.5], [400, 40]], "leroy-somer-fuzhou", 1101)],
  ["LS40", rt("LS 40", [[380, 40], [400, 40]], "leroy-somer-fuzhou", 1102)],
  ["LS43", rt("LS 43", [[380, 43], [400, 43]], "leroy-somer-fuzhou", 1103)],
  ["LS50", rt("LS 50", [[380, 50], [400, 50]], "leroy-somer-fuzhou", 1104)],
  ["HZ60", rt("HZ 60", [[380, 50, 60], [400, 50, 60]], "leroy-somer-fuzhou", 1105)],
  ["V440", rt("V 440", [[440, 50]], "leroy-somer-fuzhou", 1106)],
]), attr: new Map() };
const SUP = [{ id: "leroy-somer-fuzhou", role: "alternator_maker" }];
const sheet = (n, kva) => ({ supplierId: "leroy-somer-fuzhou", n, label: "Continuous cấp H 125 K / 40 °C, 50 Hz, 3 pha, 380 / 400 V", kva, lines: [] });
const mk = (model, n, kva) => ({ model, make: "Leroy-Somer", src: { kind: "maker", supplierId: "leroy-somer-fuzhou", n, url: "u", lines: [] }, fromMaker: true, kva, rating: "x", options: [], sheet: sheet(n, kva) });
const L395 = mk("LS 39.5", 1101, 39.5), L40 = mk("LS 40", 1102, 40), L43 = mk("LS 43", 1103, 43);
// Đầu phát NCC khác chào (không phải tờ hãng): altFit trên tờ hãng của model.
const off = (model, n) => ({ model, make: "Leroy-Somer", src: { kind: "catalog", supplierId: "x", n, line: `| G | ${model} |` }, sheet: sheet(n, 0) });
const REQS = B.altReqsOf([{ item: "Công suất đầu phát", requirement: "Công suất liên tục ≥ 40 kVA" }, { item: "Tần số", requirement: "50 Hz" }, { item: "Điện áp", requirement: "380/220V – 400/230V" }]);
const CAP = { value: 40, unit: "kVA" };
const U = (power, extra = {}) => ({ supplierId: "s", n: 5, line: "| G1 | E1 |", genset: "G1", power, freq: 50, other: null, ...extra });
const cfg = (alt = null) => ({ rank: 4, genset: { model: "G1", src: { kind: "catalog", supplierId: "s", n: 5, line: "| G1 | E1 |" } }, engine: { model: "E1", make: "Yanmar", src: { kind: "catalog", supplierId: "s", n: 5, line: "| G1 | E1 |" } },
  alternator: alt, checks: [{ item: "Công suất đầu phát", part: "alternator", status: "met", offered: "agent" }, { item: "Công suất", part: "genset", status: "unclear" }], gaps: [] });
const run = (u, alt, list, { suppliers = SUP, flag = "1", problems = [] } = {}) => {
  const r = { requirements: REQS, configs: [cfg(alt)] }, built = { engines: [{ key: "E1", model: "E1", make: "Yanmar", uses: [u] }], alternators: [] };
  withFlag(flag, () => B.makerAltFix(r, { suppliers, RT, built, rowOf: () => u, cap: CAP, problems, ...(list !== undefined ? { altFill: list } : {}) }));
  return { r, c: r.configs[0], problems };
};
const pickOf = (m) => ({ model: m.model, make: m.make, src: { ...m.src } });

test("mục 1: AI đặt đầu phát dưới mức của dòng (39,5 cho dòng 43) → gỡ, code chọn ứng viên đủ; AI đặt ứng viên đủ → giữ", () => {
  const u = U({ prime: { kVA: 43 } });
  const { c, problems } = run(u, pickOf(L40), [L40, L43]);
  assert.equal(c.alternator?.model, "LS 43");
  assert.equal(c.alternator.altFill.byCode, true);
  assert.ok(problems.some((p) => /^#4 đầu phát ghép LS 40: tờ hãng 40 kVA \(cột liên tục\) < 43 kVA cần/.test(p)), problems.join(" / "));
  assert.ok(c.gaps.some((g) => /^Đầu phát ghép: code gỡ LS 40 agent chọn/.test(g)), c.gaps.join(" / "));
  // Dương: AI đặt LS 43 (đủ 43) → giữ, không byCode, không gap gỡ.
  const k = run(u, pickOf(L43), [L40, L43]).c;
  assert.equal(k.alternator.model, "LS 43"); assert.ok(!k.alternator.altFill.byCode);
  assert.ok(!k.gaps.some((g) => /code gỡ/.test(g)));
  // Đầu phát NCC chào (altFit trên tờ hãng): tờ chỉ có 60 Hz → không chứng minh 50 Hz → gỡ; tờ chỉ 440 V → không chứng minh điện áp HSMT → gỡ.
  for (const [model, n, re] of [["HZ 60", 1105, /tờ hãng không chứng minh đủ 43 kVA, 50 Hz, 3 pha tại điện áp HSMT/], ["V 440", 1106, /tờ hãng không chứng minh đủ 43 kVA, 50 Hz, 3 pha tại điện áp HSMT/]]) {
    const o = off(model, n), x = run(u, pickOf(o), [o, L43]);
    assert.equal(x.c.alternator?.model, "LS 43", model);
    assert.ok(x.problems.some((p) => re.test(p)), `${model}: ${x.problems.join(" / ")}`);
  }
  // Không ứng viên nào đủ (không tờ hãng nào ≥ 60 kVA ở check) → để trống, gap lý do, check đầu phát của AI thành "chưa rõ".
  const big = run(U({ prime: { kVA: 60 } }), pickOf(L43), [L40, L43]).c;
  assert.equal(big.alternator, null);
  assert.ok(big.gaps.some((g) => /^Đầu phát ghép: code thử \d+ ứng viên của lượt, không ghép: .*< 60 kVA cần/.test(g)), big.gaps.join(" / "));
  assert.ok(big.checks.filter((x) => x.part === "alternator").every((x) => x.status === "unclear" && /đã gỡ đầu phát LS 43/.test(x.note)));
});

test("mục 1: lũy đẳng — chạy lại với alt-fill.json và kết quả lưu không tệp cho y nguyên", () => {
  for (const [power, pick] of [[{ prime: { kVA: 43 } }, L40], [{ prime: { kVA: 60 } }, L43], [{ prime: { kVA: 43 } }, L43]]) {
    const u = U(power), { r } = run(u, pickOf(pick), [L40, L43]);
    const once = JSON.stringify(r.configs), built = { engines: [{ key: "E1", model: "E1", make: "Yanmar", uses: [u] }], alternators: [] };
    withOn(() => B.makerAltFix(r, { suppliers: SUP, RT, built, rowOf: () => u, cap: CAP, problems: [], altFill: [L40, L43] }));
    assert.equal(JSON.stringify(r.configs), once, `với tệp, ${pick.model}`);
    withOn(() => B.makerAltFix(r, { suppliers: SUP, RT, built, rowOf: () => u, cap: CAP, problems: [] }));
    assert.equal(JSON.stringify(r.configs), once, `kết quả lưu, ${pick.model}`);
  }
});

test("mục 2: đầu phát ghép phải ≥ mức cần, không dung sai 0,5 kVA (số nhỏ nhất ở điện áp HSMT); luật chung giữ dung sai", () => {
  const need = { ...B.altNeedOf(REQS, { cap: CAP }), kva: 40 };
  assert.equal(B.altFit(RT, need, "LS 39.5", undefined, { strict: true }).state, "below");
  assert.equal(B.altFit(RT, need, "LS 40", undefined, { strict: true }).state, "ok");
  // Luật chung (không strict): như trước, 39,5–40 kVA đạt 40 kVA.
  assert.equal(B.altFit(RT, need, "LS 39.5").state, "ok");
  assert.equal(B.altCandFit(RT, need, L395).state, "below");
  assert.equal(B.altCandFit(RT, need, L40).state, "ok");
  // Dòng ghi 40 kVA (không nói mức): LS 39.5 bị bỏ, LS 40 được chọn.
  const { c } = run(U({ rated: { kVA: 40 } }), null, [L395, L40]);
  assert.equal(c.alternator?.model, "LS 40");
  // AI đặt LS 39.5 cho dòng 40 → gỡ.
  const g = run(U({ rated: { kVA: 40 } }), pickOf(L395), [L395, L40]);
  assert.equal(g.c.alternator?.model, "LS 40");
  assert.ok(g.problems.some((p) => /LS 39\.5: tờ hãng 39,5 kVA \(cột liên tục\) < 40 kVA cần/.test(p)), g.problems.join(" / "));
  // altFillOf: danh sách chung (mức HSMT) cũng không nhận 39,5.
  const top = [{ e: { key: "E1", model: "E1" }, u: U({ rated: { kVA: 40 } }), a: null, ruled: [], score: 10 }];
  const m = (model, n, kva) => ({ make: "Leroy-Somer", supplierId: "leroy-somer-fuzhou", n, url: "u", model, kva, label: "x", lines: [], options: [], unknown: [] });
  const f = B.altFillOf({ top, rows: top, need, makerList: [m("LS 39.5", 1101, 39.5), m("LS 40", 1102, 40)], RT });
  assert.deepEqual(f.general, ["LS 40"]); assert.deepEqual(f.targets[0].cands, ["LS 40"]);
});

test("mục 3: kW → kVA — cosφ của dòng ≤ 0,8 thì dùng, lớn hơn thì dùng 0,8", () => {
  const p = (pf) => B.rowKvaNeed({ power: { prime: { kW: 40 } }, specs: [{ key: "pf", value: pf }] });
  assert.equal(p("0.85").kva, 50); assert.deepEqual(p("0.85").conv, { kW: 40, pf: 0.8, fromRow: false });
  assert.match(p("0.85").why, /dòng ghi cosφ 0,85 > 0,8, dùng 0,8/);
  assert.equal(p("1").kva, 50);
  assert.equal(p("0.75").kva, 53.3); assert.deepEqual(p("0.75").conv, { kW: 40, pf: 0.75, fromRow: true });
  assert.equal(p("0.8").kva, 50); assert.equal(p("0.8").conv.fromRow, true);
  assert.equal(B.rowKvaNeed({ power: { prime: { kW: 40 } } }).kva, 50);
});

test("Khoa duyệt: dòng chỉ ghi dự phòng → đầu phát ≥ số dự phòng, không chia 1,1", () => {
  const k = B.rowKvaNeed({ power: { standby: { kVA: 46 } } });
  assert.equal(k.kva, 46);
  const { c } = run(U({ standby: { kVA: 46 } }), null, [L43, mk("LS 50", 1104, 50)]);
  assert.equal(c.alternator?.model, "LS 50"); assert.equal(c.alternator.altFill.kva, 46);
});

test("mục 4: dòng không ghi công suất → điền theo mức HSMT + gap cần NCC xác nhận; dòng có công suất → không gap đó", () => {
  const GAP = "Đầu phát ghép: dòng chào không ghi công suất, code chọn theo mức HSMT (40 kVA): cần NCC xác nhận.";
  const { r, c } = run(U({}), null, [L40]);
  assert.equal(c.alternator?.model, "LS 40");
  assert.equal(c.gaps.filter((g) => g === GAP).length, 1, c.gaps.join(" / "));
  // AI đặt đầu phát cho dòng không ghi công suất: giữ, cùng gap.
  const a = run(U({}), pickOf(L40), [L40]).c;
  assert.equal(a.alternator.model, "LS 40"); assert.equal(a.gaps.filter((g) => g === GAP).length, 1);
  // Âm: dòng ghi prime 43 → không gap "không ghi công suất".
  assert.ok(!run(U({ prime: { kVA: 43 } }), null, [L43]).c.gaps.some((g) => /không ghi công suất/.test(g)));
  // Lũy đẳng: chạy lại không nhân đôi gap.
  const once = JSON.stringify(r.configs), u = U({});
  withOn(() => B.makerAltFix(r, { suppliers: SUP, RT, built: { engines: [{ key: "E1", model: "E1", uses: [u] }], alternators: [] }, rowOf: () => u, cap: CAP, problems: [], altFill: [L40] }));
  assert.equal(JSON.stringify(r.configs), once);
});

test("mục 5: noteDropped không báo 'Code đã bỏ' cho cấu hình code điền / gỡ đầu phát; cấu hình bỏ thật vẫn báo", () => {
  const given = [{ rank: 4, key: B.cfgKey(cfg()), name: "Yanmar G1" }, { rank: 5, key: "g2|e2|", name: "X G2" }];
  const { r } = run(U({ prime: { kVA: 43 } }), null, [L43]);
  r.summary = "2 cấu hình.";
  B.noteDropped(given, r, []);
  assert.ok(!(r.notes || []).some((n) => /Yanmar G1/.test(n)), (r.notes || []).join(" / "));
  assert.ok((r.notes || []).some((n) => /^Code đã bỏ cấu hình X G2 agent đề xuất/.test(n)));
  assert.doesNotMatch(r.summary, /Yanmar G1/); assert.match(r.summary, /Code đã bỏ X G2/);
  // AI đặt LS 40, code gỡ và thay LS 43: không báo.
  const g2 = run(U({ prime: { kVA: 43 } }), pickOf(L40), [L40, L43]).r;
  B.noteDropped([{ rank: 4, key: B.cfgKey(cfg(pickOf(L40))), name: "Yanmar G1" }], g2, []);
  assert.ok(!(g2.notes || []).length, (g2.notes || []).join(" / "));
  // Âm: cấu hình không do code ghép đầu phát, đổi đầu phát (không altFill) → vẫn báo.
  const r3 = { configs: [{ ...cfg({ model: "Z1" }) }] };
  B.noteDropped([{ rank: 4, key: B.cfgKey(cfg({ model: "Z2" })), name: "Yanmar G1" }], r3, []);
  assert.ok((r3.notes || []).some((n) => /Yanmar G1/.test(n)));
  // Hai cấu hình của agent cùng tổ máy + động cơ, chỉ còn một (code ghép): cái thứ hai vẫn báo.
  const r4 = run(U({ prime: { kVA: 43 } }), null, [L43]).r;
  B.noteDropped([{ rank: 4, key: B.cfgKey(cfg()), name: "A" }, { rank: 5, key: B.cfgKey(cfg({ model: "Q9" })), name: "B" }], r4, []);
  assert.deepEqual((r4.notes || []).map((n) => n.match(/cấu hình (\w+)/)[1]), ["B"]);
});

test("mục 6: dòng cần 43 kVA, alt-fill.json chỉ có ứng viên ≤ 40 → code tìm tờ hãng ở mức của chính dòng; không có thì để trống", () => {
  const { c } = run(U({ prime: { kVA: 43 } }), null, [L395, L40]);
  assert.equal(c.alternator?.model, "LS 43");
  assert.equal(c.alternator.fromMaker, true); assert.equal(c.alternator.altFill.byCode, true); assert.equal(c.alternator.altFill.kva, 43);
  assert.ok(c.gaps.some((g) => /^Đầu phát LS 43 ghép theo datasheet hãng leroy-somer-fuzhou \[1103\]/.test(g)), c.gaps.join(" / "));
  // Không NCC hãng đầu phát (không tờ hãng) → để trống + lý do.
  const none = run(U({ prime: { kVA: 43 } }), null, [L395, L40], { suppliers: [] }).c;
  assert.equal(none.alternator, null);
  assert.match(none.gaps.find((g) => /^Đầu phát ghép: code thử/.test(g)), /LS 40 tờ hãng 40 kVA \(cột liên tục\) < 43 kVA cần/);
});

test("cờ tắt (GENBID_COMPOSED=0): đường cũ của makerAltFix (tờ hãng theo makerAlts), không đầu phát ghép, không gỡ, không gap mới", () => {
  const u = U({ prime: { kVA: 43 } });
  for (const pick of [null, pickOf(L40)]) {
    const { c, problems } = run(u, pick, [L40, L43], { flag: "0" });
    assert.ok(!c.alternator?.altFill && !c.alternator?.label, JSON.stringify(c.alternator));
    assert.ok(!c.gaps.some((g) => /^Đầu phát ghép/.test(g)), c.gaps.join(" / "));
    assert.ok(!problems.some((p) => /đầu phát ghép/.test(p)));
  }
});
