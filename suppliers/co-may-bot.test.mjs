// Cỡ máy bot đọc từ Phân tích (co-may-bot, Khoa duyệt 17/12/2026, cau-hoi/do-gop-co-may.md C2): sizesOf / capacity / prepCapOf.
// Câu là chữ `generatorCapacity` / tên gói thật của các gói nêu (không phải chữ HSMT nguyên văn của Chương V).
import test from "node:test";
import assert from "node:assert/strict";
import { sizesOf, capacity, prepCapOf, nameCapOff } from "./config-bot.mjs";

const labels = (s) => s.map((x) => `${x.qty ? `${x.qty} x ` : ""}${x.label}${x.cap.rating ? " " + x.cap.rating : ""}`);
const an = (gc, specs = []) => ({ keyInfo: { generatorCapacity: gc }, technicalSpecs: specs });

test("IB2400121273: '8,5 + 0,5KVA' là 8,5 kVA, không 0,5 kVA; câu trích 'hàng 1.2 ghi \"85KVA…\"' không là cỡ", () => {
  const gc = '19 bộ x 8,5 + 0,5KVA, 1 pha, công suất liên tục (bản scan ghi "8,5 + 0,5KVA"; hàng 1.2 ghi "85KVA +0,5KVA")';
  assert.deepEqual(labels(sizesOf([gc])), ["8,5 kVA"]);
  assert.deepEqual(prepCapOf("Mua sắm máy phát điện cho các Trạm BTS dự án pha 8 năm 2024", an(gc)), { value: 8.5, unit: "kVA" });
  assert.deepEqual(capacity(["Máy 8,5 + 0,5 kVA"]), { value: 8.5, unit: "kVA" });
});

test("dấu '+' chỉ là dung sai khi số đầu không có đơn vị và số sau < 1/5 số đầu", () => {
  // Hai số cùng có đơn vị: hai máy như trước.
  assert.deepEqual(labels(sizesOf(["1 x 100 kVA + 1 x 10 kVA"])), ["1 x 10 kVA", "1 x 100 kVA"]);
  // Số sau không nhỏ: giữ như trước (không đọc thành dung sai).
  assert.deepEqual(capacity(["8 + 5 kVA"]), { value: 5, unit: "kVA" });
});

test("IB2300232318: công suất động cơ sau dấu phẩy ('động cơ diesel 24hp, công suất >=15.2kw') không là cỡ", () => {
  const gc = "12 kW (điện áp đầu ra 12KW 220V); động cơ diesel 24hp, công suất >=15.2kw; số lượng 04 bộ";
  assert.deepEqual(labels(sizesOf([gc])), ["12 kW"]);
  // Chữ tổ máy gần hơn chữ động cơ: vẫn là cỡ.
  assert.deepEqual(labels(sizesOf(["Động cơ Cummins, máy phát công suất 100 kW"])), ["100 kW"]);
  // Hết vế (";") thì chữ động cơ vế trước không tính.
  assert.deepEqual(labels(sizesOf(["động cơ Cummins; công suất 80 kW"])), ["80 kW"]);
});

test("IB2300248981 / IB2300324220 / IB2400219443 / IB2500445635: đơn vị trong ngoặc '(kW/kVA)' đi với từng số", () => {
  assert.deepEqual(labels(sizesOf(["≥ 1200/1500 (kW/kVA) công suất Prime Power theo ISO 8528"])), ["1.200 kW"]);
  const g2 = "1 máy: công suất liên tục 125/100 (KVA/KW); công suất dự phòng 145/116 KVA";
  assert.deepEqual(labels(sizesOf([g2])), ["1 x 125 kVA"]);
  assert.deepEqual(prepCapOf("Mua máy phát điện", an(g2)), { value: 125, unit: "kVA" });
  assert.deepEqual(prepCapOf("Gói số 3: Cung cấp, lắp đặt máy giặt công nghiệp; tổ máy phát điện", an("Liên tục > 100/125 (Kw/Kva); dự phòng > 110/137,5 (Kva/Kva)")), { value: 100, unit: "kW" });
  const g4 = "01 máy phát điện 3 pha; đầu phát công suất liên tục ≤ 400/320 (kVA/kW), dự phòng ≤ 440/352 (kVA/kW)";
  assert.deepEqual(prepCapOf("Mua sắm Máy phát điện 3 pha", an(g4, [{ item: "Động cơ: công suất", requirement: "Công suất động cơ tại tốc độ định mức: ≤ 414 KW/ ≤ 555 HP" }])), { value: 400, unit: "kVA" });
});

test("IB2400215103: gói một cỡ, số tên gói khác cỡ Phân tích quá 12 % → cap theo Phân tích", () => {
  const name = "Gói thầu số 12: Mua sắm, lắp đặt bếp từ và máy phát điện 15kVA", gc = "5 kVA (tên gói thầu ghi 15kVA ở phần tiêu đề, Chương V ghi 5kVA)";
  assert.equal(nameCapOff(name, an(gc)), true);
  assert.deepEqual(prepCapOf(name, an(gc)), { value: 5, unit: "kVA" });
  // IB2400191798: Chương V điều chỉnh 350 → 250 kVA.
  assert.deepEqual(prepCapOf("Cung cấp lắp đặt Máy phát điện dự phòng 350KVA vỏ cách âm", an("250 KVA (công suất định mức Prime ≥ 250 KVA; công suất dự phòng Standby ≥ 275 KVA)")), { value: 250, unit: "kVA" });
});

test("tên gói giữ khi trong 12 % cỡ Phân tích (liên tục ↔ dự phòng của cùng máy), khi Phân tích nhiều cỡ hoặc tên không có số", () => {
  const off = (name, gc) => nameCapOff(name, an(gc));
  assert.equal(off("Máy phát điện dự phòng công suất 750kVA", "750KVA dự phòng, 680KVA liên tục"), false);
  assert.equal(off("Mua máy phát điện 151 kVA", "≥ 151 kkVA liên tục; ≥ 165 kVA dự phòng (1 máy)"), false);
  assert.equal(off("Máy phát điện 100 kVA", "2 x 100 kVA, 1 x 200 kVA"), false);
  assert.equal(off("Mua máy phát điện", "125 kVA"), false);
  assert.equal(off("Máy phát điện 100kVA và 200kVA", "50 kVA"), false);
  assert.deepEqual(prepCapOf("Mua máy phát điện 151 kVA", an("≥ 151 kkVA liên tục; ≥ 165 kVA dự phòng (1 máy)")), { value: 151, unit: "kVA" });
});
