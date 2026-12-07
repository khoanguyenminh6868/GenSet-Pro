// node --test suppliers/chua-chuan-43.test.mjs — chua-chuan-43 (Khoa duyệt 03/12/2026 theo dieu-phoi nghiem-thu/chua-chuan-95.md):
// P1 xinhengxin-fujian n105 cột "Engine Power" là kW bằng NGOẠI LỆ TƯỜNG MINH bảng đó (UNIT_TABLE_EXCEPTIONS), A3 "Supercharged
// non-intercooled" → turbo (same.turbo, không thêm "Supercharged" trơn), I1 "H 级" → H (chu-class), tecgen n127 TG41YD / TG41YDS
// bỏ riêng standby kVA 34 (`droppowerunit`). Dòng nguồn thật của suppliers/cn; phần cuối chạy standardOf trên hồ sơ thật.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { enumOf, unitTableOf, standardOf, FIELDS, UNIT_TABLE_EXCEPTIONS } from "./spec-standard.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const SN = globalThis.GenbidSpecNorm, C = globalThis.GenbidCatalog;
const F = (part, id) => FIELDS.parts[part].find((f) => f.id === id);
const sup = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, "cn", `${id}.json`), "utf8"));

test("A3: đúng chuỗi 'Supercharged non-intercooled' → turbo; 'Supercharged' trơn / 'Supercharged Intercooler' không", () => {
  assert.equal(enumOf(F("engine", "aspiration"), "Supercharged non-intercooled")?.value, "turbo");
  for (const t of ["Supercharged", "Supercharged Intercooler", "Supercharged, intercooled"]) assert.notEqual(enumOf(F("engine", "aspiration"), t)?.value, "turbo", t);
});

test("I1: 'H 级' / 'H级' / 'F 级' → chữ cấp (chu-class); chữ khác trước 级 không", () => {
  const ins = F("alternator", "insulation");
  assert.deepEqual(enumOf(ins, "H 级"), { value: "H", rule: "chu-class" });
  assert.equal(enumOf(ins, "H级")?.value, "H");
  assert.equal(enumOf(ins, "F 级")?.value, "F");
  assert.equal(enumOf(ins, "Z 级"), null);
  assert.equal(enumOf(ins, "一级"), null);
});

test("P1: nguồn còn y các dòng tiêu đề; ngoại lệ chỉ cho đúng NCC + n + nhãn + tiêu đề", () => {
  const t = sup("xinhengxin-fujian").specTables.filter((x) => x.n === 105);
  assert.equal(t.length, 1);
  for (const h of UNIT_TABLE_EXCEPTIONS[0].header) assert.ok(t[0].header.includes(h), h);
  const u = { supplierId: "xinhengxin-fujian", n: 105, header: t[0].header };
  const sp = { key: "engPower", label: "Engine Power", value: "26" }, n = SN.normalize(sp, {});
  assert.equal(n.unit, null);
  assert.equal(unitTableOf(u, sp, n)?.unit, "kW");
  assert.equal(unitTableOf({ ...u, n: 104 }, sp, n), null);
  assert.equal(unitTableOf({ ...u, supplierId: "beidou-yangzhou" }, sp, n), null);
  assert.equal(unitTableOf(u, { ...sp, label: "Engine power (kW)" }, n), null);
  assert.equal(unitTableOf({ ...u, header: t[0].header.filter((h) => h !== "| (KW) | (mm/kg) | (mm/kg)") }, sp, n), null);
  assert.equal(unitTableOf(u, { ...sp, unitMissing: { why: "x" } }, n), null);
});

test("P1 trên hồ sơ thật: 41 số Engine Power của n105 thành kWm, cùng số nguồn, không còn thiếu đơn vị", () => {
  const docs = standardOf([sup("xinhengxin-fujian")], { oneSource: [] }).filter((d) => d.part === "engine");
  const items = docs.flatMap((d) => (d.fields.power_kwm || []).filter((x) => x.src?.supplierId === "xinhengxin-fujian" && x.src?.n === 105));
  assert.equal(items.length, 41);
  for (const x of items) {
    assert.equal(x.unit, "kW");
    assert.equal(String(x.value.kwm), String(x.raw).trim());
    assert.ok(!(x.missing || []).includes("unit"));
  }
});

test("tecgen n127: TG41YD / TG41YDS bỏ riêng standby kVA 34, giữ standby 33 kW + prime 30 / 38; TG34YD / TG34YDS không đổi", () => {
  const s = sup("tecgen-fujian");
  assert.ok(s.specTables.some((t) => t.n === 127 && (t.rows || []).includes("| Standby Power | 28kW / 34kVA | 33kW / 34kVA")));
  const rs = C.fromSupplier(s).filter((r) => r.n === 127 && r.genset);
  for (const g of ["TG41YD", "TG41YDS"]) for (const r of rs.filter((x) => x.genset === g)) assert.deepEqual(r.power, { prime: { kW: 30, kVA: 38 }, standby: { kW: 33 } }, `${g} ${r.kind}`);
  for (const g of ["TG34YD", "TG34YDS"]) for (const r of rs.filter((x) => x.genset === g)) assert.deepEqual(r.power, { prime: { kW: 25, kVA: 31 }, standby: { kW: 28, kVA: 34 } }, `${g} ${r.kind}`);
  assert.equal(rs.filter((x) => /^TG41/.test(x.genset)).length, 4);
});

test("tecgen ca âm: nguồn đổi số kVA → ngoại lệ không khớp, đọc như cũ", () => {
  const s = sup("tecgen-fujian");
  for (const t of s.specTables) if (t.n === 127) t.rows = t.rows.map((x) => x.replace("| 33kW / 34kVA", "| 33kW / 41kVA"));
  const r = C.fromSupplier(s).find((x) => x.n === 127 && x.genset === "TG41YD");
  assert.deepEqual(r.power.standby, { kW: 33, kVA: 41 });
});
