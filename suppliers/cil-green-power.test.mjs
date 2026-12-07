// node --test suppliers/*.test.mjs — cột "CIL." của green-power-generators (Khoa 07/12/2026, dieu-tra-IB2600601829 mục 4).
// Bảng "MODELLO MODEL | … | MOTORE ENGINE" (tiêu đề ba tầng "CIL." / "N.") mà đường chung đã ra bản ghi động cơ nhưng không đọc số xi
// lanh: đọc qua COLUMN_SPECS (danh sách tường minh n + chữ tiêu đề). Mọi ca là dòng thật trong suppliers/cn.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import "../web/catalog.js";

const C = globalThis.GenbidCatalog;
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const gp = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "green-power-generators.json"), "utf8"));
const recs = C.fromSupplier(gp, []);
const cylOf = (r) => (r.specs || []).filter((x) => x.key === "cyl").map((x) => x.value);
const eng = (n, line) => recs.filter((r) => r.kind === "engine" && +r.n === n && String(r.line).startsWith(line));
const LISTED = [105, 106, 107, 108, 109, 110, 111, 112, 113, 114, 116, 118, 119, 120, 121];

test("GP88 A/C (n116): động cơ 6BTA5.9G5 có số xi lanh 6 đúng ô CIL. của dòng", () => {
  const r = eng(116, "| GP88 A/C |");
  assert.equal(r.length, 1);
  assert.equal(r[0].model, "6BTA5.9G5");
  assert.deepEqual(cylOf(r[0]), ["6"]);
  assert.equal(r[0].specs.find((x) => x.key === "cyl").label, "CIL. N.");
});

test("đọc theo vị trí ở mọi kiểu bảng trong danh sách (n105, n113, n120; n118 có thêm cột khí thải)", () => {
  assert.deepEqual(cylOf(eng(105, "| GP6 A/K-SV |")[0]), ["2"]);
  assert.deepEqual(cylOf(eng(113, "| GP11 A/P |")[0]), ["3"]);
  assert.deepEqual(cylOf(eng(120, "| GP280 A/S-SV |")[0]), ["5"]);
  assert.deepEqual(cylOf(eng(118, "| GP11 A/Y-SV |")[0]), ["3"]);
});

test("dòng thiếu ô REG (cột lệch): ô ở vị trí CIL. không là số xi lanh → để trống, không đoán", () => {
  // "| GP3300 A/B | S | 3000 | 3300 | 16M55G3300/5 | 16 | 454 | …": không có ô REG, vị trí CIL. là 454.
  const r = eng(110, "| GP3300 A/B |");
  assert.equal(r.length, 1);
  assert.deepEqual(cylOf(r[0]), []);
});

test("3 dòng ghi sai số xi lanh (Khoa 07/12/2026): bỏ riêng `cyl`, dòng vẫn còn; dòng bên cạnh giữ số", () => {
  for (const [n, line, model] of [[111, "| GP280 A/S |", "DC09 072A 02 11"], [111, "| GP560 A/S |", "DC13 072A 02 14"], [110, "| GP1000 A/B (*) |", "6M31G1000/5"], [110, "| GP610 A/B |", "8M21G660/5"]]) {
    const r = eng(n, line);
    assert.equal(r.length, 1, line);
    assert.equal(r[0].model, model);
    assert.deepEqual(cylOf(r[0]), [], line);
  }
  assert.deepEqual(cylOf(eng(111, "| GP505 A/S |")[0]), ["6"]);
  assert.deepEqual(cylOf(eng(110, "| GP1000 A/B |")[0]), ["12"]);
});

test("bảng ENGINE_CELL_TABLES (n115, n117, n126) không bị đọc hai lần", () => {
  for (const n of [115, 117, 126]) for (const r of recs.filter((r) => r.kind === "engine" && +r.n === n)) assert.ok(cylOf(r).length <= 1, `${n} ${r.model}`);
});

test("chỉ số xi lanh được thêm: thông số khác của các bảng trong danh sách vẫn trống như trước", () => {
  for (const r of recs.filter((r) => r.kind === "engine" && LISTED.includes(+r.n))) {
    assert.deepEqual((r.specs || []).filter((x) => x.key !== "cyl"), [], `${r.n} ${r.model}`);
  }
});
