// Nhóm nước THEO TỪNG CỠ máy (Khoa 13/12/2026, qua điều phối): gói nhiều cỡ mà mỗi cỡ đòi nhóm khác (IB2500280002: máy 15 kVA
// động cơ "EU; G7", máy 11 kVA "EU; G7, G20") → lượt của mỗi cỡ lọc theo nhóm của chính cỡ đó (originOfHsmt `sizing`), kết hợp
// với luật theo từng bộ phận (#1534). Cỡ không có dòng / phần nào nêu nó giữ nhóm của cả gói. Dòng HSMT thật; đo trên mọi HSMT ở
// nghiem-thu/sua-brandsyncof.md.
import { test } from "node:test";
import assert from "node:assert/strict";
process.env.GENBID_STD_ENGINE = "0";
const { originOfHsmt, sizesOf } = await import("./config-bot.mjs");
const g = (t, sizing) => originOfHsmt(t, sizing)?.origin ?? null;
const sizes = (t, kvas, name) => { const s = sizesOf([kvas, name], name, t); return (k) => ({ size: s.find((x) => x.cap.value === k), sizes: s }); };

test("originOfHsmt sizing: rows 'Máy N kVA: …' of each size (lịch sử IB2500280002)", () => {
  const t = ["Máy 15 kVA: Công suất liên tục (100% tải): ≥ 15,0 kVA", "Máy 15 kVA: Động cơ - hãng, xuất xứ, năm sản xuất: Hãng sản xuất do nhà thầu cung cấp thông tin; xuất xứ thương hiệu thuộc nhóm nước EU; G7; năm sản xuất 2024 trở lại đây",
    "Máy 11 kVA: Công suất liên tục (100% tải): ≥ 11,0 kVA", "Máy 11 kVA: Động cơ - hãng, thương hiệu, xuất xứ, năm sản xuất: Hãng sản xuất do nhà thầu cung cấp thông tin; nhãn hiệu cùng nhãn hiệu tổ máy; xuất xứ thương hiệu thuộc nhóm nước EU; G7, G20; năm sản xuất 2024 trở về sau"].join("\n");
  const at = sizes(t, "15 kVA, 11 kVA", "Mua sắm máy phát điện 15 kVA và 11 kVA");
  assert.equal(g(t), "g20eu"); // the tender as a whole: the widest, as before
  assert.equal(g(t, at(15)), "g7eu");
  assert.equal(g(t, at(11)), "g20eu");
});

test("originOfHsmt sizing: a section under the heading of each size (HSMT IB2500280002)", () => {
  const t = ["STT        Nội dung                         Thông số kỹ thuật yêu cầu", " A     Yêu cầu kỹ thuật của “Máy phát điện Diesel 15KVA/3pha, vỏ cách âm”", " I     Yêu cầu chung đối với tổ máy phát điện",
    " 4     Xuất xứ             Hàng hóa có xuất xứ thuộc nhóm nước EU; G7", "      Công suất liên tục", " 10                        ≥ 15,0 kVA", "      (100% tải)",
    " B     Yêu cầu kỹ thuật của “Máy phát điện Diesel 11KVA/3pha, vỏ cách âm”", " I     Yêu cầu chung đối với tổ máy phát điện",
    " 4    Xuất xứ             Hàng hóa có xuất xứ thuộc nhóm nước EU; G7; G20", "      Công suất liên tục", " 10                        ≥ 11,0 kVA", "      (100% tải)"].join("\n");
  const at = sizes(t, "15 kVA, 11 kVA", "Mua sắm máy phát điện 15 kVA và 11 kVA");
  assert.equal(g(t, at(15)), "g7eu");
  assert.equal(g(t, at(11)), "g20eu");
});

test("originOfHsmt sizing: one group for every size, or a size of no line of its own → the tender's", () => {
  // the common line (no size named) is every size's group
  const t = ["Chung: Xuất xứ tổ máy: Xuất xứ thuộc nhóm nước G7 hoặc Việt Nam", "Máy 8.5 kVA: Công suất liên tục: ≥ 8.5 kVA (100% tải)", "Máy 12.5 kVA: Công suất liên tục: ≥ 12.5 kVA (100% tải)"].join("\n");
  const at = sizes(t, "8.5 kVA, 12.5 kVA", "Mua sắm máy phát điện");
  assert.equal(g(t, at(8.5)), g(t));
  assert.equal(g(t, at(12.5)), g(t));
  // per part AND per size: the 15 kVA alternator's G20 is not its engine's group (#1534)
  const u = ["Máy 15 kVA: Công suất liên tục: ≥ 15,0 kVA", "Máy 15 kVA: Động cơ - xuất xứ: Thương hiệu thuộc nhóm nước G7", "Máy 15 kVA: Đầu phát - xuất xứ: Thương hiệu thuộc nhóm nước G20",
    "Máy 11 kVA: Công suất liên tục: ≥ 11,0 kVA", "Máy 11 kVA: Động cơ - xuất xứ: Thương hiệu thuộc nhóm nước G20"].join("\n");
  const au = sizes(u, "15 kVA, 11 kVA", "Mua sắm máy phát điện");
  assert.equal(g(u, au(15)), "g7");
  assert.equal(g(u, au(11)), "g20");
});
