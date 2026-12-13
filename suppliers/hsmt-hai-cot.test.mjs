// Khoa 13/12/2026, câu 9 mục 5 (nghiem-thu/trinh-khoa-sang-13-12.md, nhánh dieu-phoi): HSMT PDF hai cột bị chen chữ (IB2400375383,
// IB2400448320, IB2400367420, IB2400564384, IB2200021336, IB2400496799): ghép cột theo vị trí chữ (BP.unColumn) trước khi đọc câu
// đồng bộ thương hiệu. Đo trên mọi HSMT + lô ở nghiem-thu/hsmt-cau-4-9.md.
import { test } from "node:test";
import assert from "node:assert/strict";
process.env.GENBID_STD_ENGINE = "0";
await import("./config-bot.mjs");
const BP = globalThis.GenbidBidprice;
const syncOf = (lines) => { const s = BP.brandSyncOf(lines.join("\n")); return s && [s.need, s.parts]; };
const P = (n) => " ".repeat(n);

test("the label set in the middle of a value of the right column is taken out, the value read as one sentence", () => {
  // IB2400367420 (chữ rút gọn, giữ vị trí cột)
  const t = [`${P(2)}-   Chất lượng                - Mới 100%, đã được nhiệt đới hóa để hoạt động trong`, `${P(32)}điều kiện khí hậu Việt Nam.`,
    `${P(33)}Tổ máy phát điện phải là loại đồng bộ với động cơ dầu`, `${P(33)}diesel, đầu phát điện và bộ điều khiển tích hợp được thiết`,
    `${P(2)}-   Tính đồng bộ thương hiệu   kế, sản xuất và lắp ráp bởi một nhà sản xuất duy nhất`, `${P(33)}nhằm đảm bảo tính đồng bộ và chất lượng, tổ máy lắp`, `${P(33)}ráp OEM sẽ không được chấp nhận.`];
  assert.deepEqual(syncOf(t), [3, ["engine", "alternator", "controller"]]);
  // the quote is a line of the text, word for word
  assert.ok(t.map((l) => l.trim()).includes(BP.brandSyncOf(t.join("\n")).quote));
  // IB2400375383: the label on a line of its own between the value's lines
  assert.deepEqual(syncOf([`${P(36)}Tổ máy phát điện phải là loại đồng`, `${P(36)}bộ: Động cơ dầu điêzen, đầu phát`, `${P(36)}điện và bộ điều khiển tích hợp được`, ` -    Tính đồng bộ thương hiệu:`,
    `${P(36)}thiết kế, sản xuất và lắp ráp bởi một`, `${P(36)}nhà sản xuất duy nhất nhằm đảm`, `${P(36)}bảo tính đồng bộ và chất lượng.`]), [3, ["engine", "alternator", "controller"]]);
  // IB2200021336: the row's number and label in the value, the ATS one more item of the list
  assert.deepEqual(syncOf([`${P(47)}Máy phát điện mới 100%, nhập khẩu`, `${P(47)}nguyên chiếc, động cơ, đầu phát, bảng`, `${P(3)}1         Tổ máy                            điều khiển và tủ tự động chuyển nguồn`,
    `${P(47)}ATS yêu cầu cùng một hãng sản xuất để`, `${P(47)}đảm bảo tính đồng bộ`]), [3, ["engine", "alternator", "controller"]]);
  // IB2600465194: a centred cell, its last line off the column
  assert.deepEqual(syncOf([`${P(61)}Động cơ Diesel, đầu phát điện, bộ`, ` + Tính đồng bộ${P(44)}điều khiển đồng bộ, khung đế do cùng`, `${P(65)}một thương hiệu sản xuất`]), [3, ["engine", "alternator", "controller"]]);
});

test("IB2400564384: 'Đồng bộ với thương hiệu đầu phát điện' in the engine's row, its label chen into the value", () => {
  assert.deepEqual(syncOf([" 2     Yêu cầu đối với động cơ", `${P(28)}Đồng bộ với thương hiệu đầu phát điện,`, `${P(7)}Hãng sản xuất,`, ` 2.1${P(24)}đảm bảo máy hoạt động với độ tin cậy`, `${P(7)}model, xuất xứ:`]), [2, ["engine", "alternator"]]);
  // a past lot's summary, as before
  assert.deepEqual(syncOf(["Máy 500 kVA: Động cơ - Hãng sản xuất, model, xuất xứ: Đồng bộ với thương hiệu đầu phát điện, đảm bảo máy hoạt động với độ tin cậy cao nhất"]), [2, ["engine", "alternator"]]);
  // "hòa đồng bộ với lưới" is no make
  assert.equal(syncOf(["Bộ điều khiển: Có thể hòa đồng bộ với lưới và với thương hiệu tủ ATS"]), null);
});

test("unColumn leaves a text with no layout, a table of short values and a third column alone", () => {
  const plain = ["Tổ máy: Động cơ: cùng thương hiệu với tổ máy", "Đầu phát: Thương hiệu G7"];
  assert.deepEqual(BP.unColumn(plain).lines, plain);
  // values that do not go on in lower case: not one sentence
  const table = ["1    Kiểu động cơ                    Diesel 4 kỳ", "2    Tốc độ                          1500 v/p", "3    Xuất xứ                         G7"];
  assert.deepEqual(BP.unColumn(table).lines, table);
  // the "Đạt / Không đạt" column after the value is not read into it (IB2400481610)
  const r = BP.unColumn(["II   Yêu cầu đối với động cơ", `${P(26)}Nhà thầu đề xuất/Có cùng nhãn hiệu với nhãn hiệu đầu phát${P(18)}Không`, `1    Xuất xứ/Nhãn hiệu${P(70)}Đạt`, `${P(26)}điện${P(72)}đạt`]).lines;
  assert.equal(r[1], "1 Xuất xứ/Nhãn hiệu Nhà thầu đề xuất/Có cùng nhãn hiệu với nhãn hiệu đầu phát điện");
});
