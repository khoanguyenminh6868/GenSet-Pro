// node --test web/test/spec-norm-a.test.mjs — sửa nhóm A spec-norm (kiểm lại review Codex, Khoa 09/12/2026 làm cả Low).
// Ô giả (cả suppliers/cn hôm nay 0 ô dạng này); mỗi ca khoá một cách đọc sai đã chạy ra trên main.
import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const WEB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
await import(pathToFileURL(path.join(WEB, "conversions.js")).href);
await import(pathToFileURL(path.join(WEB, "spec-norm.js")).href);
const SN = globalThis.GenbidSpecNorm;
const N = (key, label, value) => SN.normalize({ key, label, value }, {});

test("R308: góc khối xi lanh không phải số xi lanh", () => {
  const r = N("cyl", "Cylinder", "90° V12");
  assert.equal(r.count, 12);
  assert.equal(r.cond.layout, "V");
  assert.equal(r.cond.angle, 90);
  assert.equal(N("cyl", "Cylinder", "V12 90°").count, 12);
  assert.equal(N("cyl", "Cylinder", "12V").count, 12);
});

test("R310: bồn \"100-150 L\" là khoảng, không phải 150 L chắc chắn", () => {
  const r = N("tank", "Fuel tank", "100-150 L");
  assert.deepEqual(r.range, [100, 150]);
  assert.equal(r.num, undefined);
  assert.equal(r.unit, "L");
  assert.equal(N("tank", "Fuel tank", "150 L").num, 150);
});

test("R311: \"100 hp / 1500 rpm\" giữ đơn vị hp của ô, không thành kW", () => {
  const r = N("engPower", "Engine power", "100 hp / 1500 rpm");
  // hp đi qua quy đổi hp → kW sẵn có (main: 100 kW, không quy đổi).
  assert.ok(Math.abs(r.num - 74.57) < 0.01, String(r.num));
  assert.equal(r.cond.rpm, 1500);
  assert.equal(N("engPower", "Engine power", "100 kW / 1500 rpm").unit, "kW");
});

test("R312: \"EPA Stage III\" không thành EPA Tier 3; thiếu thang", () => {
  const r = N("emission", "Emission", "EPA Stage III");
  assert.ok(r.enum.every((x) => x.scale === null), JSON.stringify(r.enum));
  assert.ok(r.missing.includes("scale"));
  assert.equal(N("emission", "Emission", "EPA Tier 3").enum[0].scale, "EPA Tier");
  assert.equal(N("emission", "Emission", "EU Stage V").enum[0].scale, "EU Stage");
  assert.equal(N("emission", "Emission", "EU Tier 3").enum[0].scale, null);
});
