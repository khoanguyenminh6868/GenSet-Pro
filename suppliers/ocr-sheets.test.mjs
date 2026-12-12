// Bộ đọc tờ PDF ảnh (ocr-sheets.mjs): phần không cần Tesseract — dò lưới, chọn vạch chia, kiểm mực chạm mép, luật judge, đọc
// trang web. Ảnh tổng hợp theo đúng tông bảng Keypower (nền hàng 239 / 221 xen kẽ, đường kẻ trắng, mực đen).
import test from "node:test";
import assert from "node:assert/strict";
import { gridOf, colOf, inkTouches, linesIn, judge, confusable, webOf, glyphs, glyphsOf, glyphMismatch, TEMPLATES, compileTemplate, rowsOf, barredSymbols } from "./ocr-sheets.mjs";

const W = 1000, H = 1000;
// Bảng 10 hàng cao 40 điểm ảnh từ y = 200, cách nhau 3 điểm ảnh trắng; vạch chia dọc trắng rộng 3 điểm ảnh tại các x cho trước.
function table({ dividers, left = 40, right = 478, rows = 10, top = 200, pitch = 43 }) {
  const d = new Uint8Array(W * H).fill(255);
  for (let r = 0; r < rows; r++) for (let y = top + r * pitch; y < top + r * pitch + 40; y++) for (let x = left; x <= right; x++) d[y * W + x] = r % 2 ? 221 : 239;
  for (const dx of dividers) for (let y = top; y < top + rows * pitch; y++) for (let x = dx - 1; x <= dx + 1; x++) d[y * W + x] = 252;
  return { w: W, h: H, d };
}
const block = { page: 2, x: [0.05, 0.278], cols: [[0.284, 0.476]], y: 0.2, pitch: 0.043, n: 10, rows: [] };
const ink = (im, x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) im.d[y * im.w + x] = 40; };

test("gridOf finds every shaded row and the divider where the sheet really has it", () => {
  const g = gridOf(table({ dividers: [280] }), block);
  assert.equal(g.bands.length, 10);
  assert.deepEqual(g.lines, [[279, 281]]);
  assert.equal(g.left, 40);
  assert.equal(g.right, 478);
});

test("a divider shifted left of the template (p696: 0.266 instead of 0.28) moves the value cell with it", () => {
  const im = table({ dividers: [262] }), g = gridOf(im, block);
  // Theo khung, ô bắt đầu ở 0,284 → cắt mất chữ số đầu nằm ngay sau vạch chia; theo lưới, ô bắt đầu ngay sau vạch thật.
  assert.deepEqual(colOf(g, W, [0.284, 0.476]), [265, 477]);
});

test("a block that should have dividers but shows none is not read by the template", () => {
  const g = gridOf(table({ dividers: [] }), block);
  assert.equal(colOf(g, W, [0.284, 0.476]), null);
  // Khối không có vạch chia (bảng kích thước) thì vẫn lấy theo khung.
  assert.deepEqual(colOf(g, W, [0.284, 0.476], false), [287, 477]);
});

test("the PRP | ESP divider found only in its own row is used for that row", () => {
  const im = table({ dividers: [792], left: 540, right: 960 });
  // Vạch giữa hai ô công suất chỉ kẻ ở hàng thứ hai.
  for (let y = 243; y < 283; y++) for (let x = 874; x <= 876; x++) im.d[y * W + x] = 252;
  const b = { page: 1, x: [0.565, 0.719], cols: [[0.794, 0.956]], y: 0.2, pitch: 0.043, n: 10, rows: [] }, g = gridOf(im, b);
  assert.equal(g.lines.some(([a]) => a > 860 && a < 890), false);
  const own = linesIn(im, g, [g.bands[1]]), gr = { ...g, lines: [...g.lines, ...own.lines] };
  assert.deepEqual(colOf(gr, W, [0.794, 0.874]), [795, 872]);
  assert.deepEqual(colOf(gr, W, [0.8755, 0.956]), [878, 959]);
});

test("inkTouches catches a value cut at the cell edge, and passes the same value cut by the real grid", () => {
  const im = table({ dividers: [262] }), g = gridOf(im, block), band = g.bands[0];
  ink(im, 268, band[0] + 10, 300, band[1] - 10); // chữ số đầu ngay sau vạch chia thật (lệch trái so với khung)
  const byTemplate = [0.284 * W + 3, band[0] + 3, 0.476 * W - 3, band[1] - 3];
  assert.equal(inkTouches(im, byTemplate), "trái");
  const [l, r] = colOf(g, W, [0.284, 0.476]);
  assert.equal(inkTouches(im, [l, band[0] + 3, r, band[1] - 3]), null);
  // Chữ chạy qua mép phải / mép dưới cũng là ô bị cắt.
  ink(im, 470, band[0] + 10, 478, band[1] - 10);
  assert.equal(inkTouches(im, [l, band[0] + 3, r, band[1] - 3]), "phải");
  const im2 = table({ dividers: [280] }), b2 = gridOf(im2, block).bands[0];
  ink(im2, 300, b2[1] - 5, 320, b2[1]);
  assert.equal(inkTouches(im2, [284, b2[0] + 3, 476, b2[1] - 3]), "dưới");
});

test("glyph count catches a dropped decimal point and an invented letter", () => {
  const im = table({ dividers: [262] }), band = gridOf(im, block).bands[0], y0 = band[0] + 10, y1 = band[1] - 10;
  // "4.5 L": bốn nét (4 · 5 L).
  ink(im, 270, y0, 280, y1); ink(im, 286, y1 - 3, 288, y1); ink(im, 294, y0, 304, y1); ink(im, 315, y0, 325, y1);
  const box = [265, band[0] + 3, 477, band[1] - 3];
  assert.equal(glyphs(im, box), 4);
  assert.equal(glyphMismatch(4, "4.5 L"), null);
  assert.match(glyphMismatch(4, "45L"), /4 nét chữ/);
  assert.match(glyphMismatch(1, "Vv"), /cần 2/);
  assert.equal(glyphMismatch(1, "V"), null);
  // Chữ dài dính nét (ít nét hơn) thì không bỏ; i, : , % tính đúng số nét.
  assert.equal(glyphMismatch(9, "Four stroke"), null);
  assert.equal(glyphsOf("Brushless, self-excited"), 23);
  assert.equal(glyphsOf("13.5:1"), 7);
});

test("gridOf gives null when the block has no shaded rows (another sheet style)", () => {
  assert.equal(gridOf({ w: W, h: H, d: new Uint8Array(W * H).fill(255) }, block), null);
});

const sheet = (fields, bad = {}) => ({ fields, bad, raw: {} });
const web = { model: "KP-YC1125P", prime: "900/1125", standby: "1000/1250", hz: "50", fuel: "253.3", engine: "YC6C1520-D31" };
const base = { model: ["KP-YC1125P"], power: ["900/1125", "1000/ 1250"], hz: ["50"], fuel: ["253.3"], engine: ["YC6C1520-D31"] };

test("engine code differing from the web only in 6 / 8 / B or G / GB is treated as unread, not as a mismatch", () => {
  assert.equal(confusable("YCBC1520-D31", "YC6C1520-D31"), true);
  assert.equal(confusable("6M11GB176/6", "6M11G176/6"), true);
  assert.equal(confusable("QSK60-G7", "QSK60-G7"), false);
  const j = judge(sheet({ ...base, engine: ["YCBC1520-D31"] }), web);
  assert.equal(j.ok, true);
  assert.equal(j.keep.engine, undefined);
  assert.match(j.drop.engine, /chữ dễ lẫn/);
});

test("other engine differences (G1 / G2) stay listed as a mismatch", () => {
  const j = judge(sheet({ ...base, engine: ["QSK60-G1"] }), { ...web, engine: "QSK60-G2" });
  assert.equal(j.ok, false);
  assert.deepEqual(j.off.map((o) => o.key), ["engine"]);
});

test("a PDF power differing from the web is listed but kept (Khoa 12/12/2026: the PDF wins)", () => {
  const j = judge(sheet({ ...base, power: ["1350/1687.5", "1500/1875"] }), { ...web, prime: "1500/1875", standby: "1600/2000" });
  assert.deepEqual(j.off.map((o) => o.key), ["prime", "standby"]);
  assert.deepEqual(j.keep.power, ["1350/1687.5", "1500/1875"]);
});

test("height is no longer dropped when the canopy set is lower than the open set; width still is", () => {
  const j = judge(sheet({ ...base, length: ["5800", "12192"], width: ["2800", "2438"], height: ["3400", "2591"] }), web);
  assert.deepEqual(j.keep.height, ["3400", "2591"]);
  assert.equal(j.keep.width, undefined);
});

test("a dimension column the sheet marks TBD / NA leaves the other column readable", () => {
  const j = judge(sheet({ ...base, tank: [null, "2000"] }, { tank: "tờ ghi TBD" }), web);
  assert.deepEqual(j.keep.tank, [null, "2000"]);
  const k = judge(sheet({ ...base, tank: [null, "2000"] }, { tank: 'không đủ phiếu: "200" "2000"' }), web);
  assert.equal(k.keep.tank, undefined);
});

test("webOf reads the machine's own figures and ignores Related Products", () => {
  const html = `<title>KP-YC1125P 50Hz</title><div><p>Model: KP-YC1125P</p><p>Frequency: 50Hz</p><p>Prime Power (kW/kVA): 900/1125</p>
    <p>Standby Power (kW/kVA): 1000/1250</p><p>Fuel cons 100%(L/H): 253.3</p><p>Engine Model: YC6C1520-D31</p><p>Protection grade: IP23&#8203;</p></div>
    <h2>Related Products</h2><p>Model: KP-YC22P</p><p>Prime Power (kW/kVA): 17.6/22</p>`;
  assert.deepEqual(webOf(html), { model: "KP-YC1125P", prime: "900/1125", standby: "1000/1250", hz: "50", fuel: "253.3", engine: "YC6C1520-D31", ip: "IP23", title: "KP-YC1125P 50Hz" });
});

// ---- Khung theo NCC, luật mới (12/12/2026, lần 2) ----
test("the Keypower template loads from sheet-templates/keypower.json with string regexes compiled", () => {
  const T = TEMPLATES.keypower, rows = T.blocks.flatMap((b) => b.rows), row = (k) => rows.find((r) => r.key === k);
  assert.ok(T.site.pdf && T.site.page && T.site.web.model);
  assert.equal(row("bore").form.test("127x165mm"), true);
  assert.equal(row("exhFlow").form.test("22,2m³/min"), true);
  // Ô có ký hiệu: dạng là phần số, ký hiệu (sym) lấy theo hình nét.
  assert.equal(row("speedStab").form.test("5%"), true);
  assert.equal(row("speedStab").sym, "≤");
  assert.equal(row("vreg").sym, "≤±");
  assert.equal(new Set(rows.map((r) => r.key)).size, rows.length);
  const t = compileTemplate({ forms: { X: "{N}kW" }, blocks: [{ rows: [{ key: "a", label: "A", form: "X" }, { key: "b", label: "B", form: "{N}L" }] }] });
  assert.equal(t.blocks[0].rows[0].form.test("7.5kW"), true);
  assert.equal(t.blocks[0].rows[1].form.test("4.5L"), true);
  assert.equal(t.blocks[0].rows[1].unit, "");
});

test("a sheet printed for another model is not taken at all (p762: KPX-I20P sheet on the KPX-I25P page)", () => {
  const j = judge(sheet({ ...base, model: ["KPX-I20P"] }), { ...web, model: "KPX-I25P" });
  assert.match(j.reject, /KPX-I20P/);
  assert.deepEqual(j.keep, {});
  const k = judge(sheet({ ...base, model: [null], power: ["1"] }), web);
  assert.match(k.reject, /không đọc được model/);
  // Chỉ khác ở I / 1 (p310 "KP-125P" cho "KP-I25P"), công suất + Hz khớp: nhận tờ, model để trống.
  const m = judge(sheet({ ...base, model: ["KP-125P"] }), { ...web, model: "KP-I25P" });
  assert.equal(m.reject, undefined);
  assert.equal(m.keep.model, undefined);
  assert.ok(m.keep.power);
});

test("IP comes from the machine page when the sheet cell is not read, marked as web", () => {
  const j = judge(sheet(base), { ...web, ip: "IP23" });
  assert.deepEqual(j.fromWeb, { ip: { value: "IP23", src: "web: Protection grade" } });
  const k = judge(sheet({ ...base, ip: ["IP23"] }), { ...web, ip: "IP23" });
  assert.deepEqual(k.fromWeb, {});
});

test("a 16:01 compression ratio is a misprint: left empty and listed", () => {
  const s = { ...sheet(base), raw: { compr: [["16:01", "16:01", "16:01", "16:01", "16:01", "16:01"]] } };
  const j = judge(s, web);
  assert.equal(j.keep.compr, undefined);
  assert.match(j.drop.compr, /lỗi in/);
});

test("the engine make cell must be the make in the machine page title", () => {
  const j = judge(sheet({ ...base, engineMake: ["Yuchai®"] }), { ...web, title: "KP-YC1125P 50Hz 900kW Yuchai Engine YC6C1520-D31 Diesel Generator" });
  assert.deepEqual(j.keep.engineMake, ["YUCHAI"]); // hoa / thường không đọc chắc: lưu viết hoa, bỏ ®
  // Tiêu đề Keypower viết sai tên hãng ("Kholer", "Mitsubushi"): lệch ≤ 2 chữ với tên ≥ 6 chữ vẫn nhận; tên ngắn phải đúng.
  assert.deepEqual(judge(sheet({ ...base, engineMake: ["KOHLER®"] }), { ...web, title: "KP-KL8P 50Hz 6.4kW 8kVA Kholer Engine KDW 1003" }).keep.engineMake, ["KOHLER"]);
  assert.equal(judge(sheet({ ...base, engineMake: ["MTU®"] }), { ...web, title: "KP-M3300S 50Hz MTV Engine" }).keep.engineMake, undefined);
  const k = judge(sheet({ ...base, engineMake: ["Cummins®"] }), { ...web, title: "KP-YC1125P 50Hz Yuchai Engine" });
  assert.equal(k.keep.engineMake, undefined);
});

test("model / engine matching the web only without punctuation are dropped (p106 2206C-E13TAG3 read 2206CE13TAG3)", () => {
  const j = judge(sheet({ ...base, engine: ["YC6C1520D31"] }), web);
  assert.equal(j.keep.engine, undefined);
  assert.match(j.drop.engine, /dấu câu/);
  assert.deepEqual(judge(sheet({ ...base, engine: ["YC6C1520 -D31"] }), web).keep.engine, ["YC6C1520 -D31"]);
});

test("Yanmar rated output / continuous rating must run at the rated speed", () => {
  const j = judge(sheet({ ...base, rpm: ["1500"], ratedOut: ["26.8/1800 (kW/rpm)"], contRating: ["24.2/1500 (kW/rpm)"] }), web);
  assert.equal(j.keep.ratedOut, undefined);
  assert.deepEqual(j.keep.contRating, ["24.2/1500 (kW/rpm)"]);
});

test("fixed sentences are kept as printed and listed in rowsOf", () => {
  const rows = rowsOf({ model: ["KP-YC1125P"] }, "keypower", { refCond: "Ambient reference conditions 1000 mbar, 25°C, 30% relative humidity" });
  assert.ok(rows.includes("| Ambient reference conditions 1000 mbar, 25°C, 30% relative humidity"));
  assert.ok(rows.includes("| GENERATOR MODEL | KP-YC1125P"));
});

test("glyph counts of ≤ ≥ ± ® are two strokes each", () => {
  assert.equal(glyphsOf("≤±1.0%"), 2 + 2 + 3 + 3);
  assert.equal(glyphsOf("Perkins®"), 10);
});

// Vẽ ký hiệu tại x: "<" / ">" (hai nét chéo), "+" (nét dọc + ngang), có / không gạch dưới; một chữ số "1" sau cùng.
function symbolCell(kinds) {
  const im = { w: 400, h: 100, d: new Uint8Array(400 * 100).fill(239) }, dot = (x, y) => { for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) im.d[(y + dy) * 400 + x + dx] = 40; };
  let x = 20;
  for (const k of kinds) {
    const base = k.replace("_", "");
    if (base === "<" || base === ">") for (let t = 0; t <= 15; t++) { const dx = base === "<" ? 15 - t : t; dot(x + dx, 20 + t); dot(x + dx, 50 - t); }
    if (base === "+") { for (let t = 0; t <= 24; t++) { dot(x + 12, 22 + t); dot(x + t, 34); } }
    if (k.endsWith("_")) for (let t = 0; t <= 20; t++) dot(x + t, 58);
    x += 40;
  }
  for (let y = 20; y <= 60; y++) dot(x + 5, y);
  return { im, box: [5, 5, 395, 95] };
}
test("barredSymbols tells ≤ ≥ ± apart by stroke shape and refuses a bare <", () => {
  const sym = (k, n = 2) => { const { im, box } = symbolCell(k); return barredSymbols(im, box, undefined, n); };
  assert.deepEqual(sym(["<_"], 1), { s: "≤", rest: 1 });
  assert.deepEqual(sym([">_"], 1), { s: "≥", rest: 1 });
  assert.deepEqual(sym(["<_", "+_"]), { s: "≤±", rest: 1 });
  assert.equal(sym(["<"], 1).s, ""); // "<" không gạch: không phải ≤ → khung cần "≤" sẽ không nhận
});
