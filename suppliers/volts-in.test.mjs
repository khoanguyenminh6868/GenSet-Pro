// node --test suppliers/volts-in.test.mjs — điện áp đọc từ chữ HSMT (R289).
import test from "node:test";
import assert from "node:assert/strict";
import { voltsIn, confirmKindOf } from "./reqcodes.mjs";

test("voltsIn: số nghìn viết bằng dấu chấm / phẩy là vôn, kV giữ số lẻ", () => {
  for (const [t, v] of [
    ["Điện áp 6.300V- 3 pha", [6300]], ["10.500V", [10500]], ["điện áp 11,000V", [11000]], ["U=6.300 V±5%", [6300]],
    ["6,3 kV", [6300]], ["6.300 kV", [6300]], ["0,4kV", [400]], ["220/380V", [220, 380]], ["400VAC", [400]], ["ắc quy 12 hoặc 24 vôn", [24]],
    ["chịu điện áp ≥ 2,5kV/phút", [2500]],
  ]) assert.deepEqual(voltsIn(t), v, t);
});

test("voltsIn: tốc độ vòng/phút và chữ tiếng Việt bắt đầu bằng v không phải điện áp", () => {
  for (const t of ["1.500 vòng/phút", "tốc độ 1500 v/p", "1.500 V/Ph", "3000 v/phút", "ATS 3 vị trí", "ISO 9001:2015 về chất lượng", "cổng RS485 và RS232"]) assert.deepEqual(voltsIn(t), [], t);
  assert.deepEqual(voltsIn("380/220V; 1.500 vòng/phút"), [380, 220]);
});

test("điện áp trung thế viết 6.300V không được coi là tuỳ chọn đặt hàng", () => {
  assert.equal(confirmKindOf({ code: "voltage", requirement: "Điện áp 6.300V, 3 pha" }), null);
  assert.equal(confirmKindOf({ code: "voltage", requirement: "Điện áp 220/380V, 3 pha, 1.500 vòng/phút" }), "order");
});
