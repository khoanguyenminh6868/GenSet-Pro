// node --test suppliers/aoke-h55-dung-tich.test.mjs — AOKE-H55 (aoke-yangzhou n162 / n203, cào lại 12/12/2026): dòng ghi động cơ
// WP4D66E200 "4 | 105×130 | 6.23" mà 4 × π/4 × 105² × 130 = 4,50 L (trang n146 ghi WP4D66E200 4.5 L). Khoa duyệt 12/12/2026: đưa
// dòng vào danh mục, ngoại lệ `dropspec` bỏ RIÊNG dung tích (không ghi số thay); xi lanh, đường kính × hành trình, công suất giữ.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import "../web/catalog.js";

const C = globalThis.GenbidCatalog;
const s = JSON.parse(fs.readFileSync(new URL("./cn/aoke-yangzhou.json", import.meta.url), "utf8"));
const LINE = "| AOKE-H55 | 50 | 55 | 90 | WP4D66E200 | 4 | 105×130 | 6.23 | 198 | 1900×800×1400 | 1000 | | 详细参数";
const spec = (r, k) => (r.specs || []).find((x) => x.key === k)?.value;

test("nguồn: dòng 6.23 nằm nguyên văn ở bảng n162 và n203, tệp nguồn có dòng đó", () => {
  for (const n of [162, 203]) {
    assert.ok(s.specTables.some((t) => t.n === n && t.rows.includes(LINE)), `n${n}`);
    assert.ok(fs.readFileSync(new URL(`./sources/aoke-yangzhou/${n}.md`, import.meta.url), "utf8").includes(LINE), `tệp n${n}`);
  }
});

test("AOKE-H55 / WP4D66E200 (dòng 6.23): có bản ghi, dung tích bỏ, phần còn lại của dòng giữ", () => {
  const notes = [];
  const r = C.fromSupplier(s, notes).filter((o) => o.kind === "engine" && o.model === "WP4D66E200" && o.line === LINE);
  assert.equal(r.length, 1);
  assert.equal(spec(r[0], "disp"), undefined);
  assert.equal(spec(r[0], "cyl"), "4");
  assert.equal(spec(r[0], "bore"), "105×130");
  assert.deepEqual(r[0].power, { prime: { kW: 50 }, standby: { kW: 55 } });
  assert.ok(notes.some((x) => x.reason === "ngoại lệ theo dòng" && /Khoa 12\/12\/2026/.test(x.detail) && x.n === r[0].n));
});

test("dòng kế bên không đổi: AOKE-H55 / WP4D66E200 ở trang n146 giữ 4.5, TD226B-3D giữ 3.114", () => {
  const r = C.fromSupplier(s).filter((o) => o.kind === "engine" && o.genset === "AOKE-H55");
  assert.equal(spec(r.find((o) => o.n === 146 && o.model === "WP4D66E200"), "disp"), "4.5");
  assert.equal(spec(r.find((o) => o.model === "TD226B-3D"), "disp"), "3.114");
});
