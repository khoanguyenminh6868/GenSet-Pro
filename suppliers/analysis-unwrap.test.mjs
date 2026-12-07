// Bản phân tích bọc lớp tài liệu web (IB2600601829, 30/11/2026): config-bot phải gỡ khi đọc, không thì gói nhiều cỡ
// thành một cỡ (Gợi ý cấu hình 01/12 chỉ làm máy 80 kVA, bỏ 3 máy 15 kVA; Khoa 07/12/2026).
import test from "node:test";
import assert from "node:assert/strict";
import { unwrapAnalysisDoc, sizesFor } from "./config-bot.mjs";

const inner = {
  summary: "Mua sắm 04 bộ máy phát điện",
  keyInfo: { bidName: "Mua sắm máy phát điện cho các Đài Thông tin duyên hải", generatorCapacity: "01 máy 80 kVA định mức / 85,6 kVA dự phòng, 3 pha; 03 máy 15 kVA định mức / 16,5 kVA dự phòng, 1 pha" },
  technicalSpecs: [],
};
// Dạng đang nằm trên web: analysis.result = { by, notes, result: <phân tích>, status, analyzedAt, highlights: [], generatorSets: [] }.
const wrapped = { status: "done", analyzedAt: "2026-11-30T20:54:09.509Z", by: "hsmt-worker", notes: [],
  result: { by: "hsmt-worker", notes: ["x"], result: inner, status: "done", analyzedAt: "2026-11-30T00:00:00Z", highlights: [], generatorSets: [] } };

test("unwrapAnalysisDoc gỡ lớp bọc, giữ phần ngoài", () => {
  const d = unwrapAnalysisDoc(wrapped);
  assert.equal(d.result, inner);
  assert.equal(d.analyzedAt, wrapped.analyzedAt);
});

test("unwrapAnalysisDoc để nguyên bản không bọc", () => {
  const plain = { status: "done", result: inner };
  assert.equal(unwrapAnalysisDoc(plain), plain);
  assert.equal(unwrapAnalysisDoc(undefined), undefined);
});

test("sizesFor: bản bọc lớp vẫn ra đủ hai cỡ", async () => {
  // read giả theo dạng doc() trả: doc() đã gỡ lớp; thử cả bản chưa gỡ để thấy lỗi cũ.
  const raw = await sizesFor("IB2600601829", "", async () => wrapped);
  assert.deepEqual(raw, [], "đọc thẳng bản bọc thì không thấy công suất (lỗi cũ)");
  const sizes = await sizesFor("IB2600601829", "", async () => unwrapAnalysisDoc(wrapped));
  assert.deepEqual(sizes.map((s) => [s.qty, s.label]), [[3, "15 kVA"], [1, "80 kVA"]]);
});
