// Sửa sau soát #1483 (12/12/2026): C1 (model không đọc được thì cần thêm mã động cơ hoặc tiêu hao 100 % khớp trang), C2 (dấu cách
// giữa hai chữ số, khoảng hợp lý theo công suất), N1 (ô công suất "NA"), N2 (kiểu xếp xi lanh), N3 (chỉ ảnh cắt hàng), chốt kiểm.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { judge, votesOf, winnerOf, gapped, rangeWhy, cellNums, rowsOf, keepRows, pngGray, TEMPLATES } from "./ocr-sheets.mjs";
import { gateOf, baselineOf, makeOf } from "./ocr-sheets-gate.mjs";

const T = TEMPLATES.keypower, row = (k) => T.blocks.flatMap((b) => b.rows).find((r) => r.key === k);
const sheet = (fields, extra = {}) => ({ fields, bad: {}, raw: {}, ...extra });
const web = { model: "KP-B375P", prime: "300/375", standby: "320/400", hz: "50", fuel: "82.1", engine: "6M21G400/5", title: "KP-B375P 50Hz 300kW Baudouin Engine 6M21G400/5" };
const base = { model: ["KP-B375P"], power: ["300/375", "320/400"], hz: ["50"], fuel: ["82.1"], engine: ["6M21G400/5"] };

test("C1: model unread + power + Hz is not enough; the engine code or the 100 % fuel must also match the page", () => {
  const noModel = { ...base, model: [null] };
  // Không có dấu hiệu thứ ba (tờ của máy khác cùng công suất): không nhận tờ.
  const j = judge(sheet({ ...noModel, engine: ["6M16G350/5"], fuel: ["75"] }), web);
  assert.match(j.reject, /mã động cơ và tiêu hao 100 % đều không khớp/);
  assert.deepEqual(j.keep, {});
  assert.match(judge(sheet({ ...noModel, engine: [null], fuel: [null] }), web).reject, /không khớp \/ không đọc được/);
  // Mã động cơ khớp (p268) hoặc chỉ khác ở chữ dễ lẫn 6 / 8 / B, G / GB, I / 1: nhận.
  assert.equal(judge(sheet({ ...noModel, fuel: [null] }), web).reject, undefined);
  assert.equal(judge(sheet({ ...noModel, engine: ["BM21GB400/5"], fuel: [null] }), web).reject, undefined);
  // Mất gạch nối KHÔNG phải chữ dễ lẫn (p106 "2206C-E13TAG3" đọc "2206CE13TAG3").
  assert.match(judge(sheet({ ...noModel, engine: ["2206CE13TAG3"], fuel: [null] }), { ...web, engine: "2206C-E13TAG3" }).reject, /không khớp/);
  // Tiêu hao 100 % khớp (p249, p310: mã động cơ chưa đọc / trang viết sai mã): nhận, lý do ghi ở drop.model.
  const k = judge(sheet({ ...noModel, engine: [null] }), web);
  assert.equal(k.reject, undefined);
  assert.match(k.drop.model, /tiêu hao 100 % 82.1 L\/h khớp trang/);
  // Model chỉ khác I / 1 (p310) theo cùng luật.
  assert.equal(judge(sheet({ ...base, model: ["KP-125P"], engine: ["JE493DB-02"], fuel: ["6.6"], power: ["20/25", "22/27.5"] }), { ...web, model: "KP-I25P", engine: "JJE493DB-02", fuel: "6.6", prime: "20/25", standby: "22/27.5" }).reject, undefined);
  assert.match(judge(sheet({ ...base, model: ["KP-125P"], engine: ["JE493DB-02"], fuel: ["6.9"], power: ["20/25", "22/27.5"] }), { ...web, model: "KP-I25P", engine: "JJE493DB-02", fuel: "6.6", prime: "20/25", standby: "22/27.5" }).reject, /không khớp/);
});

test("C2: a read with a space between two digits never wins, and still counts against the other value", () => {
  const r = row("intake");
  assert.equal(gapped("22 2m3/min"), true);
  assert.equal(gapped("2640/ 3300"), false);
  // Ca âm bắt buộc: "22,2" đọc "22 2" ở mọi lượt → trống (trước đây khoá phiếu bỏ dấu cách: "222" nhận).
  assert.equal(winnerOf(votesOf(Array(6).fill("22 2 m3/min"), r), r), null);
  // Lẫn: 4 lượt đúng + 2 lượt có dấu cách → hai phiếu khác nhau có ≥ 2 lượt → trống.
  assert.equal(winnerOf(votesOf(["22,2 m3/min", "22,2 m3/min", "22,2 m3/min", "22,2 m3/min", "22 2 m3/min", "22 2 m3/min"], r), r), null);
  assert.equal(winnerOf(votesOf(["22,2 m3/min", "22,2 m3/min", "22,2 m3/min", "22,2 m3/min", "222 m3/min", "22,2 m3/min"], r), r), "22,2 m3/min");
  // "8.5" mất dấu chấm thành "8 5": không nhận.
  assert.equal(winnerOf(votesOf(["8 5", "8 5", "8 5", "8 5", "8 5", "8 5"], row("startKw")), row("startKw")), null);
  // Mã Scania (spaced): dấu cách là của tờ.
  assert.equal(winnerOf(votesOf(Array(6).fill("DC13 071A 02-02"), row("engine")), row("engine")), "DC13 071A 02-02");
  // --rejudge: ô đã nhận từ các lượt có dấu cách giữa hai chữ số bị bỏ.
  const j = judge(sheet({ ...base, intake: ["22 2 m3/min"] }, { raw: { intake: [Array(6).fill("22 2 m3/min")] } }), web);
  assert.equal(j.keep.intake, undefined);
  assert.match(j.drop.intake, /dấu cách giữa hai chữ số/);
});

test("C2: values outside the per-kW range are left empty, not corrected (8.5 → 85 kW starting power)", () => {
  const p1144 = { ...base, power: ["1350/1687.5", "1500/1875"] }, w = { ...web, prime: "1350/1687.5", standby: "1500/1875" };
  assert.deepEqual(judge(sheet({ ...p1144, startKw: ["8.5"] }), w).keep.startKw, ["8.5"]);
  const j = judge(sheet({ ...p1144, startKw: ["85"] }), w);
  assert.equal(j.keep.startKw, undefined);
  assert.match(j.drop.startKw, /"85" ngoài khoảng hợp lý .* kW ở 1350 kW .*không sửa số/);
  // "22,2" phẩy thập phân đọc đúng là 22,2 m3/min; "222" (mất phẩy) ngoài khoảng ở 300 kW.
  assert.deepEqual(cellNums("22,2m³/min"), { nums: [22.2], unit: "m3/min" });
  assert.deepEqual(judge(sheet({ ...base, intake: ["22,2 m3/min"] }), web).keep.intake, ["22,2 m3/min"]);
  assert.equal(judge(sheet({ ...base, intake: ["222 m3/min"] }), web).keep.intake, undefined);
  // Đơn vị đổi chỉ để so khoảng: 370 L/S = 22,2 m3/min.
  assert.deepEqual(judge(sheet({ ...base, intake: ["370 L/S"] }), web).keep.intake, ["370 L/S"]);
  // Trường chưa đủ 5 tờ đã soát (dòng sạc: 2 tờ) → không có khoảng → trống.
  assert.match(judge(sheet({ ...base, chargeA: ["35"] }), web).drop.chargeA, /chưa đủ dữ liệu/);
  // Khoảng mỗi cột; một cột ngoài khoảng thì bỏ cả cặp (p106: 400 / 610 kg ở 320 kW).
  const k = judge(sheet({ ...base, power: ["320/400", "352/440"], weight: ["400", "610"] }), { ...web, prime: "320/400", standby: "352/440" });
  assert.equal(k.keep.weight, undefined);
  assert.equal(rangeWhy("10", T.ranges.backP, T.ranges.backP.cols[0], null) != null, true);
  // Mọi trường có khoảng thì khoảng hẹp hơn ×10 ở các trường bắt buộc của ca âm (đề, khí nạp).
  for (const k of ["startKw", "intake", "exhFlow", "battAh", "exhTemp", "oil"]) assert.ok(T.ranges[k].cols[0].hi / T.ranges[k].cols[0].lo < 10, k);
});

test("N1: a power cell printed NA is stored empty like N/A, and rowsOf skips it", () => {
  const w = { ...web, prime: "NA", standby: "2640/3300" };
  const j = judge(sheet({ ...base, power: ["NA", "2640/ 3300"] }), w);
  assert.equal(j.reject, undefined);
  assert.deepEqual(j.keep.power, [null, "2640/ 3300"]);
  assert.match(j.drop.power, /NA/);
  const rows = rowsOf(j.keep, "keypower");
  assert.ok(rows.includes("| Standby Power (ESP) (kW/kVA) | 2640/ 3300"));
  assert.ok(!rows.some((r) => /null|Prime Power/.test(r)));
});

test("N2: a cylinder arrangement contradicting the engine code or the cylinder count is left empty", () => {
  const mtu = { ...web, engine: "20V4000G84F" };
  assert.match(judge(sheet({ ...base, engine: ["20V4000G84F"], layout: ["Vertical in-line"], cyl: ["20"] }), mtu).drop.layout, /máy chữ V/);
  assert.match(judge(sheet({ ...base, layout: ["In line"], cyl: ["12"] }), web).drop.layout, /12 xi lanh/);
  assert.match(judge(sheet({ ...base, layout: ["V-type"], cyl: ["5"] }), web).drop.layout, /lẻ/);
  assert.deepEqual(judge(sheet({ ...base, layout: ["In line"], cyl: ["6"] }), web).keep.layout, ["In line"]);
  assert.deepEqual(judge(sheet({ ...base, layout: ["90° V Type"], cyl: ["8"] }), web).keep.layout, ["90° V Type"]);
  assert.deepEqual(judge(sheet({ ...base, layout: ["Vertical"], cyl: ["12"] }), web).keep.layout, ["Vertical"]);
});

test("N3: only one PNG per read cell (its whole table row) is kept for checking, never a page or block image", () => {
  const im = { w: 2480, h: 3508, d: new Uint8Array(2480 * 3508).fill(239) }, dir = fs.mkdtempSync(path.join(os.tmpdir(), "keep-"));
  try {
    keepRows({ 1: im, 2: im }, { boxes: { startKw: [[1, 1900, 1200, 2300, 1260]], weight: [[1, 1500, 2600, 1800, 2660], [1, 1900, 2600, 2300, 2660]] }, grid: {} }, T, dir);
    const files = fs.readdirSync(dir).sort();
    assert.equal(files.length, 3);
    for (const f of files) assert.match(f, /^\w+-c\d-p\d-x\d+-y\d+\.png$/);
    const png = fs.readFileSync(path.join(dir, files[0]));
    assert.deepEqual([...png.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
    assert.ok(png.readUInt32BE(20) < 120); // cao một hàng (ô ± 12 điểm ảnh), không phải trang
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  assert.equal(pngGray({ w: 2, h: 1, d: new Uint8Array([0, 255]) }).readUInt32BE(16), 2);
  const src = fs.readFileSync(new URL("./ocr-sheets.mjs", import.meta.url), "utf8"), wf = fs.readFileSync(new URL("../.github/workflows/sheets-ocr.yml", import.meta.url), "utf8");
  assert.doesNotMatch(src, /"-png"/); // không còn cắt khối / đoạn chữ bằng pdftoppm
  assert.match(wf, /ocr-sheets-gate\.mjs/);
  assert.match(wf, /! -regex/); // nhánh tạm chỉ nhận ảnh cắt hàng
});

// Bản ghi giả cho chốt kiểm.
const rec = (id, { reject, eye = [], make = "BAUDOUIN", keep = {}, bad = {}, labels = [] } = {}) => ({
  id, web: { title: `KP 50Hz ${make} Engine X` },
  sheet: { bad, raw: { model: [["KP-X"]] }, boxes: { model: [[1, 1, 1, 2, 2]], power: [[1, 1, 1, 2, 2], [1, 1, 1, 2, 2]], startKw: [[1, 1, 1, 2, 2]], oil: [[1, 1, 1, 2, 2]] }, grid: { 1: { labels } } },
  judge: { reject, eye, keep: reject ? {} : { power: ["1/1", "1/1"], startKw: ["3"], oil: ["10L"], ...keep } },
});
test("checkpoint: review list (eye, rejected model, random full sheets of different makes, C2 cells) and stop rules", () => {
  const recs = [rec("p1"), rec("p2", { make: "CUMMINS", eye: ["prime"] }), rec("p3", { make: "PERKINS" }), rec("p4", { make: "YUCHAI" }), rec("p5", { reject: "tờ ghi model khác" })];
  const base = baselineOf([rec("p9"), rec("p8", { make: "CUMMINS" }), rec("p7", { make: "PERKINS" }), rec("p6", { make: "YUCHAI" })], T);
  assert.equal(base.fill.oil, 1);
  const g = gateOf(recs, T, { stop: null }, base, "42");
  assert.ok(g.review.some((c) => c.id === "p2" && c.key === "power" && c.col === 1 && /eye/.test(c.why)));
  assert.ok(g.review.some((c) => c.id === "p5" && c.key === "model" && /loại/.test(c.why)));
  const full = [...new Set(g.review.filter((c) => /ngẫu nhiên: đủ ô/.test(c.why)).map((c) => c.id))];
  assert.equal(full.length, 3);
  assert.equal(new Set(full.map((id) => makeOf(recs.find((r) => r.id === id)))).size, 3);
  assert.deepEqual(gateOf(recs, T, { stop: null }, base, "42").review, g.review); // cùng hạt → cùng danh sách
  // 1 / 5 tờ loại > 10 %: dừng.
  assert.ok(g.stop.some((s) => /bị loại 1 \/ 5/.test(s)));
  const ok4 = recs.slice(0, 4);
  assert.deepEqual(gateOf(ok4, T, { stop: null }, base, "1").stop, []);
  // Trường tụt > 25 điểm %; ≥ 3 tờ không thấy nhãn cốt lõi; nhãn lạ trên ≥ 2 tờ; lượt dừng vì 403; hãng mới → tờ đủ ô.
  const noOil = ok4.map((r) => ({ ...r, judge: { ...r.judge, keep: { ...r.judge.keep, oil: undefined } } }));
  assert.ok(gateOf(noOil, T, { stop: null }, base, "1").stop.some((s) => /oil tụt 100/.test(s)));
  const lost = ok4.map((r) => ({ ...r, sheet: { ...r.sheet, bad: { power: "không thấy nhãn (X)" } } }));
  assert.ok(gateOf(lost, T, { stop: null }, { ...base, core: ["power"] }, "1").stop.some((s) => /không thấy nhãn/.test(s)));
  const odd = ok4.map((r) => ({ ...r, sheet: { ...r.sheet, grid: { 1: { labels: ["Turbo boost pressure"] } } } }));
  assert.ok(gateOf(odd, T, { stop: null }, base, "1").stop.some((s) => /nhãn lạ "turboboostpressure"/.test(s)));
  assert.ok(gateOf(ok4, T, { stop: "403 ở https://x" }, base, "1").stop.some((s) => /403/.test(s)));
  const nm = gateOf([...ok4, rec("p10", { make: "DOOSAN" })], T, { stop: null }, base, "1");
  assert.deepEqual(nm.newMakes, ["DOOSAN"]);
  assert.ok(nm.review.some((c) => c.id === "p10" && /hãng mới/.test(c.why)));
});

test("the Keypower template carries the checkpoint baseline built from the 48 sheets", () => {
  assert.equal(T.gate.makes.length, 17);
  assert.equal(T.gate.fill.power, 1);
  assert.ok(T.gate.core.includes("model"));
});
