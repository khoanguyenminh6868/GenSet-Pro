// node --test suppliers/zero-emission.test.mjs — sua-nho-1512-3 mục 5 (Khoa duyệt 15/12/2026, "sửa bộ đọc ở PR riêng"): ô "Zero emission"
// (weichai-power, cột "Emission standard") không là tiêu chuẩn khí thải, đọc như ô trống. Trước đây ô không khớp dạng `emission` làm
// `rowSpecs0 / lined` bỏ cả hàng: 8 trang "Industrial Engine" (n143 / 146 / 154 / 159 / 174 / 214 / 220 / 222, 24 bản ghi) ra động cơ
// không số nào. Đọc dữ liệu thật của cn/.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import "../web/catalog.js";

const C = globalThis.GenbidCatalog;
const S = JSON.parse(fs.readFileSync(new URL("./cn/weichai-power.json", import.meta.url), "utf8"));
const recs = C.fromSupplier(S);
const spec = (r, k) => (r.specs || []).find((x) => x.key === k)?.value;
const PAGES = [143, 146, 154, 159, 174, 214, 220, 222];

test("8 trang Industrial Engine: mỗi bản ghi có dung tích, công suất / tốc độ, điều tốc của chính dòng; không đọc khí thải", () => {
  const rs = recs.filter((o) => PAGES.includes(o.n));
  assert.equal(rs.length, 24);
  for (const r of rs) {
    const cells = C.cellsOf(r.line).map((c) => c.trim());
    assert.equal(cells.at(-1), "Zero emission", r.model);
    assert.equal(spec(r, "disp"), cells[1], r.model);
    assert.equal(spec(r, "engPower"), cells[2], r.model);
    assert.equal(spec(r, "gov"), cells[4], r.model);
    assert.equal(spec(r, "emission"), undefined, r.model);
  }
  const a = rs.find((o) => o.n === 143 && o.model === "6M33V1D0");
  assert.deepEqual(a.specs.map((s) => `${s.key}=${s.value}`), ["disp=19.6", "engPower=565/1800", "gov=Mechanical governor"]);
});

test("bảng tổ máy n107–n110 ghi \"Zero emission\": cùng giá trị như trước (chỉ đổi thứ tự đọc), không có khí thải", () => {
  const rs = recs.filter((o) => [107, 108, 109, 110].includes(o.n) && / Zero emission$/.test(o.line));
  assert.equal(rs.length, 22);
  for (const r of rs) {
    assert.deepEqual(r.specs.map((s) => s.key).sort(), ["bore", "cyl", "gov", "speed"], r.genset);
    assert.equal(spec(r, "emission"), undefined);
  }
  // dòng cùng bảng ghi tiêu chuẩn thật vẫn đọc
  const t = recs.find((o) => o.n === 107 && o.model === "20M55G4D2/5");
  assert.equal(spec(t, "emission"), "Non-emission/EPA Tier II");
});
