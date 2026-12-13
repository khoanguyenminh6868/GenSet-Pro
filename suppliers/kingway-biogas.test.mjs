// kingway-power: trang máy khí biogas n118 / n119 (kingway-biogas, điều phối 12/12/2026). Ba dòng đầu trang ("Model: YC6C935N-D30",
// "Rated /Standby Power(KW): 500/628", "Cylinder Number: 6") là tóm tắt ĐỘNG CƠ; tổ máy là "| Model | KGD625BS" / "| Model |
// KGD2500BS" của khối dưới. Danh sách tường minh LEAD_SKIP (catalog.js). Dòng thật trong suppliers/cn + tệp nguồn (không dữ liệu giả).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(ROOT, "..", "web", "catalog.js")).href);
const CAT = globalThis.GenbidCatalog;
const sup = () => JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "kingway-power.json"), "utf8"));
const recs = (s = sup()) => CAT.fromSupplier(s, []);
const srcLines = (n) => fs.readFileSync(path.join(ROOT, "sources", "kingway-power", `${n}.md`), "utf8").split("\n").map((l) => l.trim());

test("n118: tổ máy KGD625BS, prime 625 kVA / 500 kW, standby 688 kVA / 550 kW, nhiên liệu khí", () => {
  const rs = recs().filter((o) => o.n === 118);
  assert.ok(rs.length > 0);
  for (const o of rs) {
    assert.equal(o.genset, "KGD625BS");
    assert.deepEqual(o.power, { prime: { kVA: 625, kW: 500 }, standby: { kVA: 688, kW: 550 } });
    assert.equal(o.fuel, "gas");
  }
  const L = srcLines(118);
  for (const l of ["| Model | KGD625BS", "| Prime Power: | 625KVA/500KW", "| Standby Power | 688KVA/550KW", "| Fuel | Biogas"]) assert.ok(L.includes(l), l);
});

test("n119: tổ máy KGD2500BS, prime 2500 / 2000, standby 2750 / 2200 (số của khối tổ máy, không lấy 500/628 của động cơ)", () => {
  const rs = recs().filter((o) => o.n === 119);
  assert.ok(rs.length > 0);
  for (const o of rs) {
    assert.equal(o.genset, "KGD2500BS");
    assert.deepEqual(o.power, { prime: { kVA: 2500, kW: 2000 }, standby: { kVA: 2750, kW: 2200 } });
    assert.equal(o.fuel, "gas");
  }
  const L = srcLines(119);
  for (const l of ["| Model | KGD2500BS", "| Prime Power | 2500KVA/2000KW", "| Standby Power | 2750KVA/2200KW"]) assert.ok(L.includes(l), l);
});

test("không bản ghi kingway nào lấy mã động cơ YC6C935N-D30 làm tên tổ máy", () => {
  assert.deepEqual(recs().filter((o) => o.genset && CAT.keyOf(o.genset) === CAT.keyOf("YC6C935N-D30")).map((o) => o.n), []);
});

test("trang cùng bố cục mà dòng đầu là của tổ máy (n102 KGY250L, n117 KGD250B): đọc như cũ", () => {
  const rs = recs();
  assert.ok(rs.filter((o) => o.n === 102).every((o) => o.genset === "KGY250L"));
  assert.ok(rs.filter((o) => o.n === 117).every((o) => o.genset === "KGD250B"));
});

test("trang đổi chữ (dòng đầu khác danh sách) thì đọc như trước: danh sách không thành luật", () => {
  const s = sup(), t = s.specTables.find((x) => x.n === 118);
  t.rows = ["Model: YC6C935N-D30X", ...t.rows.slice(1)];
  assert.ok(recs(s).filter((o) => o.n === 118).every((o) => o.genset !== "KGD625BS"));
});
