// Nhóm nước của TỪNG bộ phận (Khoa 12/12/2026, qua điều phối: "nếu động cơ và đầu phát yêu cầu khác nhau thì phải tách ra
// thành 2 yêu cầu, ví dụ động cơ đòi G7, đầu phát đòi G20"). originOfHsmt là nhóm lọc ĐỘNG CƠ của candidates: dòng chỉ của
// đầu phát / bộ điều khiển không phải nhóm đó, kể cả khi dòng có chữ "thương hiệu" / "tổ máy" (trước 12/12 lọt qua).
// Dòng HSMT thật (chữ HSMT tóm tắt bidhist hoặc hsmttext), đo trên mọi HSMT ở nghiem-thu/xuat-xu-tung-bo-phan.md.
import { test } from "node:test";
import assert from "node:assert/strict";
process.env.GENBID_STD_ENGINE = "0";
const { originOfHsmt, partOfGroupLine, partOriginOfHsmt } = await import("./config-bot.mjs");
const o = (lines) => { const r = originOfHsmt(lines.join("\n")); return r && r.origin; };

test("partOfGroupLine: the part named nearest before the group", () => {
  assert.equal(partOfGroupLine("2.2 Thương hiệu động cơ: G7"), "engine");
  assert.equal(partOfGroupLine("4.2 Thương hiệu bộ điều khiển: EU/G7"), "other");
  assert.equal(partOfGroupLine("Máy phát điện 200kVA: Bảng điều khiển: Xuất xứ Châu Âu, G7"), "other");
  assert.equal(partOfGroupLine("Tổ máy 50 KVA - Đầu phát: Hãng: thuộc nhóm nước G7"), "other");
  // a list naming the engine is the engine's; the genset's line stays the genset's
  assert.equal(partOfGroupLine("Động cơ diesel, alternator, bộ điều khiển, máy cắt ACB có xuất xứ EU/G7"), "engine");
  assert.equal(partOfGroupLine("Tổ máy phát điện: Xuất xứ: G7"), "genset");
  assert.equal(partOfGroupLine("Xuất xứ: G7"), null);
});

test("originOfHsmt: engine G7, controller EU/G7 → the engine's G7 (IB2600309163)", () => {
  // thật: IB2600309163 (HSMT): before 12/12 the engine was filtered by the controller's G7 + EU
  assert.equal(o(["2.2 Thương hiệu động cơ: G7", "3.2 Thương hiệu đầu phát: EU/G7/ASEAN", "4.2 Thương hiệu bộ điều khiển: EU/G7", "4.3 Xuất xứ bộ điều khiển: EU/G7"]), "g7");
  // the same in a past lot's rows
  assert.equal(o(["Phần 1 - Động cơ: Thương hiệu: G7", "Phần 1 - Đầu phát: Thương hiệu: EU/G7/ASEAN",
    "Phần 1 - Bộ điều khiển: Model, thương hiệu, xuất xứ: Model do nhà thầu đề xuất; thương hiệu EU/G7; xuất xứ EU/G7"]), "g7");
});

test("originOfHsmt: only the alternator's / controller's group asks nothing of the engine", () => {
  // thật: IB2500084609, IB2600219527, IB2500553750, IB2600490077
  assert.equal(o(["Phần I - Máy 15kVA/16.5kVA 3 pha: Đầu phát - thương hiệu, chủng loại: Thương hiệu G7; tự kích từ, không chổi than, AVR điện tử; nhà thầu cung cấp thông tin đầu phát"]), null);
  assert.equal(o(["Hạng mục 1 - Đầu phát: Thương hiệu, xuất xứ: Thương hiệu thuộc nhóm nước G7; xuất xứ nhóm nước OECD/G20"]), null);
  assert.equal(o(["Máy phát điện 200 kVA: Bảng điều khiển: Bảng điều khiển xuất xứ G7"]), null);
  assert.equal(o(["Hệ thống điều khiển: Thương hiệu, xuất xứ: G7."]), null);
});

test("G7 / G20: two requirements, one per part; with the same-make rows: both", () => {
  // engine G7, alternator G20: the engine's group filters the engine; the alternator's line is its own (partOriginOfHsmt)
  const t = ["Tổ máy 100 kVA - Động cơ: Thương hiệu, xuất xứ: Thương hiệu thuộc nhóm nước G7", "Tổ máy 100 kVA - Đầu phát: Thương hiệu, xuất xứ: Thương hiệu thuộc nhóm nước G20"];
  assert.equal(o(t), "g7");
  const p = partOriginOfHsmt(t.join("\n"));
  assert.ok(/G7/.test(p.engine.quote) && /G20/.test(p.alternator.quote));
  // the genset's own group beside the engine's (R230 as before): two groups
  const r = originOfHsmt(["Tổ máy phát điện: Xuất xứ: G7", "Tổ máy phát điện: Động cơ - xuất xứ: G20"].join("\n"));
  assert.deepEqual([r.origin, r.gensetOrigin], ["g20", "g7"]);
  // thật: IB2500386455 — controller "G7 hoặc Châu Âu" no longer widens the engine's G7
  assert.equal(o(["Tổ máy 50 KVA - Động cơ: Hãng, nơi sản xuất, năm sản xuất: Hãng sản xuất động cơ thuộc nhóm nước G7; nơi sản xuất do nhà thầu cung cấp thông tin",
    "Tổ máy 50 KVA - Bộ điều khiển: Hãng, nơi sản xuất, năm sản xuất: Hãng sản xuất bảng điều khiển thuộc nhóm nước G7 hoặc Châu Âu; nơi sản xuất do nhà thầu cung cấp thông tin; năm sản xuất 2025"]), "g7");
});
