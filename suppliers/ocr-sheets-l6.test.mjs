// Giai đoạn 2 lượt 6 (12/12/2026, điều phối duyệt): ô tỉ số nén tờ tự in lỗi ("17:01") không tính là "có in, đọc hỏng" ở phép đếm tỉ
// lệ đọc; mã động cơ chỉ khác hoa / thường lưu viết hoa; nhãn "pistonspeed" là nhãn đã biết.
import test from "node:test";
import assert from "node:assert/strict";
import { judge, TEMPLATES } from "./ocr-sheets.mjs";
import { cellStats, strangeLabels } from "./ocr-sheets-gate.mjs";

const T = TEMPLATES.keypower;
const web = { model: "KP-M1125P", prime: "900/1125", standby: "990/1238", hz: "50", engine: "12V2000G25", title: "KP-M1125P 50Hz 900kW MTU Engine 12V2000G25 Diesel Generator" };
const base = { model: ["KP-M1125P"], power: ["900/1125", "990/1238"], hz: ["50"], engine: ["12V2000G25"] };
const sheet = (fields, raw = {}) => ({ fields, bad: {}, raw });

test("a compression ratio cell the sheet misprints (17:01) is not counted as printed-but-unread", () => {
  const j = judge(sheet({ ...base, compr: [null] }, { compr: [["17:01", "17:01", "17.01", "17:01", "17:01", "17:01"]] }), web);
  assert.match(j.drop.compr, /lỗi in tỉ số nén/);
  const st = cellStats({ sheet: { bad: {} }, judge: j }, T);
  assert.deepEqual(st.compr, [{ col: 1, printed: false, filled: false }]);
  // Ô đọc hỏng thật (không đủ phiếu) vẫn là ô có in.
  const j2 = judge(sheet({ ...base, compr: [null] }, { compr: [["18.5: 1", "16.5: 1", "18.5: 1", "16.5: 1"]] }), web);
  j2.drop.compr ??= "không đủ phiếu";
  assert.equal(cellStats({ sheet: { bad: { compr: "không đủ phiếu" } }, judge: j2 }, T).compr[0].printed, true);
});

test("an engine code read in a different letter case from an all-capitals web code is stored in capitals", () => {
  assert.deepEqual(judge(sheet({ ...base, engine: ["12v2000G25"] }), web).keep.engine, ["12V2000G25"]);
  assert.deepEqual(judge(sheet(base), web).keep.engine, ["12V2000G25"]);
});

test("lượt 7: a starting power cell printed for several starters (2x10, 6/5.5) or read TBD on all passes but one is not counted as printed", () => {
  const stat = (votes) => cellStats({ sheet: { bad: { startKw: "không đủ phiếu" }, raw: { startKw: [votes] } }, judge: { keep: {}, drop: { startKw: "không đủ phiếu" } } }, T).startKw[0].printed;
  assert.equal(stat(["2x10", "2x10", "2x10", "2x10", "2x10", "2x10"]), false);
  assert.equal(stat(["6/5.5", "8/5.5", "6/5.5", "6/5.5", "6/5.5", "6/5.5"]), false);
  assert.equal(stat(["4.2/5.0", "4.2/5.0", "4.2/5.0"]), false);
  assert.equal(stat(["TBD", "8D", "TBD", "TBD", "TBD", "TBD"]), false);
  // Đọc hỏng thật (lẫn dấu thập phân) vẫn là ô có in; dạng nhiều máy đề chỉ cho công suất đề.
  assert.equal(stat(["54", "5.4", "5.4", "54", "5.4", "54"]), true);
  assert.equal(stat(["TBD", "8D", "8D"]), true);
  assert.equal(cellStats({ sheet: { bad: {}, raw: { fuel: [["2x10", "2x10", "2x10"]] } }, judge: { keep: {}, drop: { fuel: "không đủ phiếu" } } }, T).fuel[0].printed, true);
});

test("pistonspeed is a known label of the keypower template", () => {
  assert.ok(T.gate.knownLabels.includes("pistonspeed"));
  assert.equal(typeof strangeLabels, "function");
});

test("lượt 10: maxexhausttemperature (Max. exhaust temperature, p79 / p80) is a known label of the keypower template", () => {
  assert.ok(T.gate.knownLabels.includes("maxexhausttemperature"));
});

test("lượt 14: coolingsystemdesign (p552 / p69) and enginewaterflowtoengine are known labels of the keypower template", () => {
  assert.ok(T.gate.knownLabels.includes("coolingsystemdesign"));
  assert.ok(T.gate.knownLabels.includes("enginewaterflowtoengine"));
});
