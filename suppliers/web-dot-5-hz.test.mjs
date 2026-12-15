// node --test suppliers/web-dot-5-hz.test.mjs — web-dot-5 PR 1 (điều phối 13/12/2026, đợt 5 khảo sát datasheet).
// walter-yangzhou "| 50HZ" / "| 60 HZ" và ettes-power "| … (50Hz, 1500rpm)" đứng liền trên tiêu đề bảng (TABLE_CAPTIONS); bảng đã lưu
// không có dòng đó nên mọi bản ghi của hai NCC có freq null. Kiểm: tần số theo chú thích, ca trang tự mâu thuẫn để trống.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import "../web/catalog.js";

const C = globalThis.GenbidCatalog;
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const load = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, "cn", id + ".json"), "utf8"));
const recs = (id) => C.fromSupplier(load(id));
// Tần số của bản ghi động cơ đúng trang + tổ máy + động cơ (một bản ghi).
const hz = (rs, n, genset, engine) => {
  const xs = rs.filter((r) => r.kind === "engine" && r.n === n && r.genset === genset && r.model === engine);
  assert.equal(xs.length, 1, `${n} ${genset} ${engine}: ${xs.length} bản ghi`);
  return xs[0].freq;
};

test("walter-yangzhou: bảng dưới '| 50HZ' là 50 Hz, dưới '| 60 HZ' là 60 Hz", () => {
  const rs = recs("walter-yangzhou");
  assert.equal(hz(rs, 101, "WET-C2090", "KTA50-G16B"), 50);
  assert.equal(hz(rs, 101, "WET-YC2063", "YC16VTD2510-D32"), 60);
  assert.equal(hz(rs, 106, "WET-24", "4B3.9-G2"), 50);
  // n115: bảng nối tiếp ("| Weichai Baudouin") vẫn dưới "| 50HZ", ô "50/400" của dòng cùng tần số.
  assert.equal(hz(rs, 115, "CCFJ350JW", "6M26CD447E200"), 50);
  assert.equal(hz(rs, 114, "CCFJ40YW", "4BTA3.9-GM47"), 50);
  // n116 (MARINE DIESEL GENSETS / Cummins Marine): #1764 từng bỏ, lấy lại (may-tau-phan-loai, Khoa 15/12/2026), loại tàu.
  assert.equal(hz(rs, 116, "CCFJ50JW", "4BTA3.9-GM65"), 60);
  assert.equal(hz(rs, 116, "CCFJ50JW", "6BT5.9-GM83"), 50);
});

test("dòng ghi nguyên văn ở cả bảng 50 Hz và bảng 60 Hz của cùng trang: không nhận tần số, không tách thành hai bản ghi", () => {
  const w = recs("walter-yangzhou"), e = recs("ettes-power");
  for (const [n, g, m] of [[102, "WET-P1375", "4012-46TWG2A"], [102, "WET-P1500", "4012-46TWG3A"], [102, "WET-P1650", "4012-46TAG2A"], [106, "WET-140", "6BTAA5.9-G12"],
    [106, "WET-350", "QSNT-G3"], [107, "WET-1100", "4012-46TWG2A"], [107, "WET-1200", "4012-46TWG3A"], [107, "WET-1320", "4012-46TAG2A"]]) assert.equal(hz(w, n, g, m), null, `${n} ${g}`);
  for (const [g, m] of [["ET-2250", "16V4000G23"], ["ET-2500", "16V4000G63"], ["ET-2750", "20V4000G23"]]) assert.equal(hz(e, 143, g, m), null, g);
  // Dòng khác của cùng bảng vẫn theo chú thích.
  assert.equal(hz(w, 106, "WET-350", "NTA855-G3"), 60);
  assert.equal(hz(e, 143, "ET-880", "12V2000G65"), 50);
  assert.equal(hz(e, 143, "ET-880", "12V2000G45"), 60);
});

test("ettes-power: chú thích trái câu dưới bảng (n171 EC-30B6 '(50Hz…)' ↔ '60Hz, 1800rpm'; n158 không có trong danh sách) để trống", () => {
  const e = recs("ettes-power");
  assert.equal(hz(e, 171, "EC-30B5", "4BTA3.9-G"), 50);
  assert.equal(hz(e, 171, "EC-30B6", "4BTA3.9-G"), null);
  assert.equal(hz(e, 178, "EC-30B6", "4BTA3.9-G"), 60);
  assert.equal(hz(e, 144, "EC-22", "4B3.9-G11"), 50);
  assert.ok(!C.TABLE_CAPTIONS.some((x) => x[0] === "ettes-power" && (x[1] === 158 || x[1] === 196)));
  assert.ok(!C.TABLE_CAPTIONS.some((x) => x[0] === "ettes-power" && x[1] === 171 && x[2].startsWith("| EC-30B6")));
});

test("mecca-power n151 (Dual Frequency Engine, cùng dòng ở hai bảng) giữ tần số theo chú thích như trước", () => {
  const rs = recs("mecca-power");
  const f = rs.filter((r) => r.n === 151 && r.genset === "MC138SC" && r.model === "4HTAA4.3-G22").map((r) => r.freq).sort();
  assert.deepEqual(f, [50, 60]);
});
