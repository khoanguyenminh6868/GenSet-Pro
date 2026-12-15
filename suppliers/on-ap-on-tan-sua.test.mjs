// node --test suppliers/on-ap-on-tan-sua.test.mjs — ổn áp / ổn tần theo nguồn ở bước chọn ứng viên (on-ap-on-tan-sua, Khoa duyệt
// 15/12/2026 C1–C3; điều tra nghiem-thu/on-ap-on-tan.md nhánh dieu-phoi):
//   C1 ổn áp: ô của CHÍNH dòng thắng (kể cả ô `rowOnly` không vào fact model, C8); dòng không ghi → tờ hãng đầu phát theo từng cột AVR;
//      tờ nhiều AVR mà HSMT chặt hơn số lỏng nhất, hoặc dòng ghi chặt hơn mọi AVR của tờ hãng → "cần xác nhận AVR" (0 điểm).
//   C2 / C3 ổn tần: không chấm, chỉ ghi chú "cần xác nhận"; số tổ máy thắng, lớp G động cơ chỉ khi tổ máy không ghi; khác lớp → nêu cả hai.
import test from "node:test";
import assert from "node:assert/strict";
import * as SW from "./spec-wants.mjs";
import { specRowCells } from "./config-bot.mjs";

// Dòng nguyên văn của tờ hãng trong repo (stamford-avk-china n1050 / n1062, leroy-somer-fuzhou).
const sheet = (line, value, n = 1050, supplierId = "stamford-avk-china") => ({ key: "vreg", value, supplierId, n, line, sheet: true });
const S1050 = sheet("| VOLTAGE REGULATION | ± 0.5 % | ± 1.0 % | With 4% ENGINE GOVERNING", "± 0.5 %");
const S1062 = sheet("| VOLTAGE REGULATION | ± 1 % | ± 0.5 % | With 4% ENGINE GOVERNING", "± 1 %", 1062);
const rowFact = (supplierId, n, value, line) => ({ key: "vreg", value, supplierId, n, line });
const own = (supplierId, n, line) => [{ supplierId, n: [n], ...(line ? { line } : {}) }];

test("C1 tờ hãng nhiều AVR: số theo từng cột, ô điều kiện 'With 4%' không phải số ổn áp", () => {
  assert.deepEqual(SW.vregSheetPcts(S1050), [0.5, 1]);
  assert.deepEqual(SW.vregSheetPcts(S1062), [1, 0.5]);
  assert.deepEqual(SW.vregSheetPcts(sheet("| Voltage regulation (*) | ± 0.8 % | ± 0.5 %", "± 0.8 %", 1001, "leroy-somer-fuzhou")), [0.8, 0.5]);
  assert.deepEqual(SW.vregSheetPcts(sheet("| VOLTAGE REGULATION | ± 1.5 % | ± 1.0 % | With 4%", "± 1.5 %")), [1.5, 1]);
});

test("C1 dòng không ghi: tờ hãng ±0,5 / ±1 %, HSMT ±0,5 % → cần xác nhận AVR, 0 điểm (trước: ô đầu ±0,5 → +30)", () => {
  const r = SW.scoreRow({ avr: 0.5 }, [], [S1050]);
  assert.equal(r.score, 0);
  assert.equal(r.marks.avr, "unclear");
  assert.match(r.why.at(-1), /cần xác nhận: dao động điện áp \(tờ hãng đầu phát ghi theo AVR ±0,5 \/ ±1%, cần xác nhận AVR\)/);
  // Cột thứ hai chặt hơn ô đầu (n1062 "± 1 % | ± 0.5 %"): trước là −300 (ô đầu ±1 trượt ±0,5), nay cũng cần xác nhận AVR.
  assert.equal(SW.scoreRow({ avr: 0.5 }, [], [S1062]).score, 0);
  // HSMT lỏng hơn mọi cột: đạt; chặt hơn mọi cột: không đạt.
  const ok = SW.scoreRow({ avr: 1 }, [], [S1050]);
  assert.equal(ok.score, SW.POINTS.avr);
  assert.match(ok.why[0], /±0,5 \/ ±1% \(tờ hãng đầu phát\) đạt HSMT ±1%/);
  assert.equal(SW.scoreRow({ avr: 0.25 }, [], [S1050]).score, SW.FAIL);
  // Tờ hãng thắng các dòng NCC khác của cùng model đầu phát (dòng khác không phải của dòng này).
  assert.equal(SW.scoreRow({ avr: 0.5 }, [], [S1050, rowFact("other", 5, "≤±0.5%", "| X | ≤±0.5%")], { own: own("me", 9) }).score, 0);
});

test("C1 ô của chính dòng thắng tờ hãng và nguồn khác", () => {
  const facts = [S1050, rowFact("other", 5, "±1%", "| A | ±1%")];
  // Dòng ghi ≤±0,5 % (không chặt hơn cột MX321 ±0,5 của tờ hãng) → đạt HSMT ±0,5 %.
  const met = SW.scoreRow({ avr: 0.5 }, [], facts, { row: [{ key: "vreg", value: "≤±0.5%", supplierId: "me", n: 9 }] });
  assert.equal(met.score, SW.POINTS.avr);
  assert.match(met.why[0], /≤±0.5% \(dòng chào\) đạt HSMT ±0.5%/);
  assert.equal(met.basis.avr.src, "row");
  // Dòng ghi ±1,5 %: dòng thắng → không đạt dù tờ hãng có AVR ±0,5.
  assert.equal(SW.scoreRow({ avr: 1 }, [], facts, { row: [{ key: "vreg", value: "±1.5%" }] }).score, SW.FAIL);
  // Dòng ghi chặt hơn MỌI AVR của tờ hãng (±0,25 < ±0,5) → cần xác nhận AVR.
  const tight = SW.scoreRow({ avr: 0.5 }, [], facts, { row: [{ key: "vreg", value: "±0.25%" }] });
  assert.equal(tight.score, 0);
  assert.match(tight.why.at(-1), /dòng chào ghi chặt hơn mọi AVR của tờ hãng đầu phát ±0,5 \/ ±1%, cần xác nhận AVR/);
  // Không tờ hãng: dòng chặt cỡ nào cũng theo dòng.
  assert.equal(SW.scoreRow({ avr: 0.5 }, [], [rowFact("other", 5, "±1%", "| A | ±1%")], { row: [{ key: "vreg", value: "±0.25%" }] }).score, SW.POINTS.avr);
});

test("C1 / C8 ô `rowOnly` (không vào fact model) và dòng không đọc được đầu phát vẫn được chấm", () => {
  // af null (dòng không có đầu phát đọc được): trước bỏ qua, nay theo ô của dòng.
  assert.equal(SW.scoreRow({ avr: 0.5 }, [], null, { row: [{ key: "vreg", value: "≤±0.5%" }] }).score, SW.POINTS.avr);
  assert.deepEqual(SW.scoreRow({ avr: 0.5 }, [], null).why, []);
  // specRowCells lấy ô của bản ghi động cơ + bản ghi đầu phát CÙNG dòng (NCC, n, line), kể cả ô rowOnly; dòng khác cùng trang thì không.
  const line = "| SC700GFK | 700 | KTAA19-G6A | HC534FS";
  const u = { supplierId: "supermaly", n: 101, line, specs: [{ key: "voltage", value: "400V" }, { key: "freg", label: "Steady State Frequency Regulation", value: "≤±2%", rowOnly: true }] };
  const a = { key: "HC534FS", uses: [
    { supplierId: "supermaly", n: 101, line: "| SC800GFK | 800 | KTA38 | HC534FS", specs: [{ key: "vreg", value: "≤±1%" }] },
    { supplierId: "supermaly", n: 101, line, specs: [{ key: "vreg", label: "Steady State Voltage Regulation", value: "≤±0.5%", rowOnly: true }] },
  ] };
  const cells = specRowCells(u, a);
  assert.deepEqual(cells.map((c) => [c.key, c.value]), [["freg", "≤±2%"], ["vreg", "≤±0.5%"]]);
  assert.equal(SW.scoreRow({ avr: 0.5 }, [], [], { row: cells }).score, SW.POINTS.avr);
});

test("C1 fact của chính dòng trong fact model (main: ô tổ máy vào fact đầu phát) là ô của dòng; dòng khác cùng bảng thì không", () => {
  const mine = rowFact("me", 9, "≤±0.5%", "| G1 | ≤±0.5%"), other = rowFact("me", 9, "±1.5%", "| G2 | ±1.5%");
  const r = SW.vregStateOf(0.5, [], [S1050, mine, other], own("me", 9, "| G1 | ≤±0.5%"));
  assert.equal(r.src, "row");
  assert.equal(r.verdict, "met");
  assert.deepEqual(r.list.map((f) => f.value), ["≤±0.5%"]);
  // Bảng nhãn (dòng không có `line`): mọi ô cùng NCC + n là của dòng.
  assert.equal(SW.vregStateOf(1, [], [mine], own("me", 9)).src, "row");
  // Không ô dòng, không tờ hãng: các nguồn khác như trước C1.
  const old = SW.vregStateOf(1, [], [rowFact("x", 1, "±1%", "| A | ±1%"), rowFact("y", 2, "±1.5%", "| B | ±1.5%")], own("me", 9));
  assert.equal(old.src, "others");
  assert.equal(old.verdict, "unclear");
});

test("C3 ổn tần: đọc dải ổn định của HSMT, câu quá độ / câu điện áp không xét", () => {
  assert.equal(SW.fregWantOf("Tổ máy: Độ ổn định tần số: ≤ ±0,5%"), 0.5);
  assert.equal(SW.fregWantOf("Frequency regulation (steady state): ±0.25%"), 0.25);
  assert.equal(SW.fregWantOf("Dao động tần số quá độ ±5%"), null);
  assert.equal(SW.fregWantOf("Ổn định điện áp và tần số ±1%"), null);
  assert.equal(SW.fregWantOf("Tần số 50Hz"), null);
  assert.deepEqual(SW.wantsOf("Đầu phát: dao động điện áp ±1%\nTổ máy: biến thiên tần số ±0,5%"), { avr: 1, freg: 0.5 });
});

test("C2 / C3 ổn tần: không điểm, ghi chú riêng, số tổ máy thắng, lớp G động cơ chỉ khi tổ máy không ghi", () => {
  const gEng = [{ key: "gov", value: "Electronic, ISO 8528-5 Class G2 with Isochronous Capability", supplierId: "genlitec", n: 1 }];
  const r = SW.scoreRow({ freg: 0.5 }, gEng, [], { row: [{ key: "freg", value: "≤1.5%" }] });
  assert.equal(r.score, 0);
  assert.deepEqual(r.why, [], "không vào 'cần xác nhận:' của các mục chấm (không làm dòng chưa sạch)");
  assert.deepEqual(r.info, ["ổn tần: HSMT ±0,5%, cần xác nhận (chưa chấm điểm); dòng chào ghi ≤1.5%"]);
  // Tổ máy không ghi → năng lực điều tốc động cơ.
  assert.match(SW.scoreRow({ freg: 0.5 }, gEng, []).info[0], /tổ máy không ghi, năng lực điều tốc động cơ ISO 8528-5 G2 \(chưa phải lớp của tổ máy\)/);
  // Tổ máy G3 ↔ động cơ G2 (FG Wilson 2206A-E13TAG5 ↔ Perkins): nêu cả hai.
  assert.match(SW.scoreRow({ freg: 0.5 }, gEng, [], { row: [{ key: "iso8528", value: "G3" }] }).info[0], /dòng chào ghi ISO 8528-5 G3; nguồn ghi khác lớp: tổ máy G3, năng lực điều tốc động cơ G2/);
  // Ô điều tốc của chính dòng ghi lớp G: là của động cơ, không phải tổ máy.
  assert.match(SW.scoreRow({ freg: 0.5 }, [], [], { row: [{ key: "gov", value: "Electronic ( ISO 8528 Part1 Class | G3)" }] }).info[0], /năng lực điều tốc động cơ ISO 8528-5 G3/);
  assert.match(SW.scoreRow({ freg: 0.5 }, [], []).info[0], /nguồn không ghi$/);
  assert.equal(SW.scoreRow({ avr: 1 }, [], []).info, undefined);
});
