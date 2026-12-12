// node --test suppliers/codex-d-xuat-xu.test.mjs — Codex review nhóm D (09/12/2026), xuất xứ của Gợi ý cấu hình theo quyết
// định Khoa 09/12/2026: R230 (G7 tổ máy, G20 bộ phận), R240 (đọc cả chương webform), R244 (ca R244 ở config-accuracy:
// trang web phải của chính NCC Trung Quốc), R250 (dòng chào không kiểm được), R306 (Baudouin ghi Weichai).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { originOfHsmt, gensetOriginOf, originChecks, weichaiChecks } from "./config-bot.mjs";

test("R230: the genset's G7 and the engine's G20 are two scopes", () => {
  const t = "Yêu cầu kỹ thuật\nTổ máy phát điện: xuất xứ G7\nĐộng cơ: xuất xứ G20";
  const o = originOfHsmt(t);
  assert.equal(o.origin, "g20");
  assert.equal(o.gensetOrigin, "g7");
  assert.equal(gensetOriginOf("g20", t), "g7");
  // One line only: as before.
  const one = "Yêu cầu kỹ thuật\nTổ máy phát điện: xuất xứ G7";
  assert.equal(originOfHsmt(one).gensetOrigin, undefined);
  assert.equal(gensetOriginOf("g7", one), "g7");
  // A group chosen on the web (not the one read) keeps it.
  assert.equal(gensetOriginOf("g7", t), "g7");
});

test("R230 (Khoa 10/12/2026): a genset line naming the engine is the engine's rule; 'thương hiệu tổ máy' stays the set's", () => {
  // IB2500360458: the G7 line under the genset item is of the engine's brand.
  const a = "Tổ máy phát điện diesel: Thương hiệu động cơ: Động cơ diesel thương hiệu G7.\nĐộng cơ: Thương hiệu và xuất xứ: Thương hiệu các nước G7, xuất xứ G20.";
  const oa = originOfHsmt(a);
  assert.equal(oa.origin, "g20");
  assert.equal(oa.gensetOrigin, undefined);
  assert.equal(oa.scope, "parts");
  assert.equal(gensetOriginOf("g20", a), "g20");
  // IB2500405459: the set's brand is G7, the engine's origin G20.
  const b = "Tổ máy phát điện: Nhà sản xuất: Thương hiệu tổ máy thuộc nhóm các nước G7\nĐộng cơ Diesel: Nhà sản xuất, xuất xứ: Thương hiệu thuộc nhóm các nước G7; xuất xứ thuộc nhóm các nước G20";
  const ob = originOfHsmt(b);
  assert.equal(ob.origin, "g20");
  assert.equal(ob.gensetOrigin, "g7");
  assert.equal(gensetOriginOf("g20", b), "g7");
});

test("R240: prep reads the origin from the whole text (webform chapters too), as check does", () => {
  const src = fs.readFileSync(new URL("./config-bot.mjs", import.meta.url), "utf8");
  // (xuat-xu-theo-co 13/12/2026: the whole text, with the run's size when the tender has several)
  assert.match(src, /const auto = fromHsmt \? originOfHsmt\(text(, sizing)?\) : null;/);
  assert.doesNotMatch(src, /originOfHsmt\(parts\.join\(""\)\)|partsOnlyOf\(origin, parts\.join\(""\)\)/);
});

test("R250: a supplier whose offered row is unverified gives no 'met' for Xuất xứ tổ máy", () => {
  const sup = new Map([["g", { id: "g", country: "DE" }]]);
  const result = { originBasis: "origin", requirements: [{ code: "genset_origin", item: "Xuất xứ tổ máy", requirement: "G7" }] };
  const c = (unverified) => ({ checks: [{ item: "Xuất xứ tổ máy", status: "unclear" }], suppliers: [{ supplierId: "g", n: 101, line: "x", ...(unverified ? { unverified: true } : {}) }] });
  assert.equal(originChecks(c(false), result, "g7", sup).checks[0].status, "met");
  assert.equal(originChecks(c(true), result, "g7", sup).checks[0].status, "unclear");
});

test("R306: a Baudouin model its source writes as Weichai is 'cần xác nhận', not met G7; idempotent", () => {
  const reqs = [{ code: "engine_origin", item: "Xuất xứ động cơ", requirement: "G7" }];
  const c = { engine: { model: "6M33D670E200", weichaiAsk: true }, checks: [{ item: "Xuất xứ động cơ", status: "met", note: "Baudouin (Pháp)." }] };
  weichaiChecks(c, reqs);
  assert.equal(c.checks[0].status, "confirm");
  const note = c.checks[0].note;
  c.checks[0].status = "unclear"; // a later run's confirmChecks
  weichaiChecks(c, reqs);
  assert.equal(c.checks[0].status, "confirm");
  assert.equal(c.checks[0].note, note);
  const d = { engine: { model: "6M33D670E200" }, checks: [{ item: "Xuất xứ động cơ", status: "met" }] };
  assert.equal(weichaiChecks(d, reqs).checks[0].status, "met");
});
