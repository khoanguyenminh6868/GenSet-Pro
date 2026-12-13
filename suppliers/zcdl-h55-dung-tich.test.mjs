// node --test suppliers/zcdl-h55-dung-tich.test.mjs — ZCDL-H55 (zhengchi-power n171, cào lại 12/12/2026): dòng ghi động cơ WP4D66E200
// "4 | 105*130 | 6.23L" mà 4 × π/4 × 105² × 130 = 4,50 L (trang n151 ghi WP4D66E200 4.5). Khoa duyệt 12/12/2026: đưa dòng vào danh
// mục, ngoại lệ `dropspec` bỏ RIÊNG dung tích (không ghi số thay); xi lanh, đường kính × hành trình, công suất giữ.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import "../web/catalog.js";

const C = globalThis.GenbidCatalog;
const s = JSON.parse(fs.readFileSync(new URL("./cn/zhengchi-power.json", import.meta.url), "utf8"));
const LINE = "| ZCDL-H55 | 50 | 55 | 90A | WP4D66E200 | 4 | 105*130 | 6.23L | 198g/kw.h | 1900*800*1400 | 1000kg | 220/380 | 50Hz | 三相四线 | 详细参数";
const spec = (r, k) => (r.specs || []).find((x) => x.key === k)?.value;

test("nguồn: dòng 6.23L nằm nguyên văn ở bảng n171 và tệp nguồn", () => {
  assert.ok(s.specTables.some((t) => t.n === 171 && t.rows.includes(LINE)));
  assert.ok(fs.readFileSync(new URL("./sources/zhengchi-power/171.md", import.meta.url), "utf8").includes(LINE));
});

test("ZCDL-H55 / WP4D66E200 (dòng 6.23L): có bản ghi, dung tích bỏ, phần còn lại của dòng giữ", () => {
  const notes = [];
  const r = C.fromSupplier(s, notes).filter((o) => o.kind === "engine" && o.model === "WP4D66E200" && o.line === LINE);
  assert.equal(r.length, 1);
  assert.equal(r[0].n, 171);
  assert.equal(spec(r[0], "disp"), undefined);
  assert.equal(spec(r[0], "cyl"), "4");
  assert.equal(spec(r[0], "bore"), "105*130");
  assert.deepEqual(r[0].power, { prime: { kW: 50 }, standby: { kW: 55 } });
  assert.ok(notes.some((x) => x.reason === "ngoại lệ theo dòng" && /Khoa 12\/12\/2026/.test(x.detail) && x.n === 171));
});

test("dòng kế bên không đổi: ZCDL-H55 ở trang n151 (bảng 整机编号, cột 缸数 / 排量 đã bỏ theo Khoa 20/11/2026) và n152 giữ như cũ", () => {
  const r = C.fromSupplier(s).filter((o) => o.kind === "engine" && o.genset === "ZCDL-H55");
  const a = r.find((o) => o.n === 151 && o.model === "WP4D66E200"), b = r.find((o) => o.model === "TD226B-3D");
  assert.equal(spec(a, "weight"), "1000");
  assert.equal(spec(a, "disp"), undefined);
  assert.equal(spec(b, "weight"), "900");
});
