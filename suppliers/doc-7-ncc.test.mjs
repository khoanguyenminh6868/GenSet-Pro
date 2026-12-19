// Bảy NCC tổ máy chưa có model (doc-7-ncc, Khoa 19/12/2026 "Làm cả 7 cái"), đợt 1 = dữ liệu đã lưu trong repo:
// itc-power, kerui-gas, molong-power (GENSET_SHEETS `grid` / `pairs` của web/catalog.js: chỉ mục Tổ máy), genpower-turkey
// (LOOSE_TABLES `columns`: bản ghi đầu phát), honda-power (web/hang-model.js ROLE_OF: tờ động cơ của hãng, chỉ hiển thị).
// Dòng thật trong suppliers/cn + tệp nguồn suppliers/sources.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(ROOT, "..", "web", "catalog.js")).href);
await import(pathToFileURL(path.join(ROOT, "..", "web", "hang-model.js")).href);
const CAT = globalThis.GenbidCatalog, HM = globalThis.GenbidHangModel;
const sup = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, "cn", `${id}.json`), "utf8"));
const srcLines = (id, n) => fs.readFileSync(path.join(ROOT, "sources", id, `${n}.md`), "utf8").split("\n").map((l) => l.trim());

test("itc-power: 29 tổ máy theo cột, dải công suất: số nhỏ = prime, số lớn = standby (Khoa 19/12/2026)", () => {
  const s = sup("itc-power"), notes = [], gs = CAT.gensetsOf(s, notes);
  assert.equal(gs.length, 29);
  assert.deepEqual(notes, []);
  const g = (m) => gs.find((x) => x.model === m);
  assert.deepEqual(g("DS9000SEi").power, { prime: { kW: 6, kVA: 7.5 }, standby: { kW: 6.5, kVA: 8.1 } });
  assert.equal(g("DS9000SEi").freq, 50);
  // n102–104 ghi "50 / 60": không tần số; chỉ kW.
  assert.deepEqual(g("DP6000SE").power, { prime: { kW: 5 }, standby: { kW: 5.3 } });
  assert.equal(g("DP6000SE").freq, null);
  for (const x of gs) assert.equal(x.fuel, "diesel");
  // Dòng "Engine" (D500Ei…) không thành bản ghi động cơ.
  assert.equal(CAT.fromSupplier(s, []).length, 0);
});

test("kerui-gas: 4 tổ máy khí sinh học, 600GF-N và 1500GF-Z từ dòng nguyên văn của tệp nguồn", () => {
  const s = sup("kerui-gas"), notes = [], gs = CAT.gensetsOf(s, notes);
  assert.deepEqual(gs.map((x) => [x.model, x.power, x.freq, x.fuel]), [
    ["1000GF-Z", { rated: { kW: 1000 } }, 50, "gas"], ["1000GF9-Z", { rated: { kW: 1000 } }, 50, "gas"],
    ["600GF-N", { rated: { kW: 500 } }, 50, "gas"], ["1500GF-Z", { rated: { kW: 1500 } }, 50, "gas"]]);
  assert.deepEqual(notes, []);
  const src = srcLines(s.id, 101);
  for (const l of ["| 机组型号 | 600GF-N", "| 额定功率（ kW ） | 500", "| 机组型号 | 1500GF-Z", "| 额定功率（ kW ） | 1500", "| 额定电压（ V ） | 10500V", "| 外形尺寸（ mm×mm×mm ） | 9100×3000×2786", "| 外形尺寸（ mm×mm×mm ） | 4760×2040×2752"]) assert.ok(src.includes(l), l);
  assert.equal(CAT.fromSupplier(s, []).length, 0);
});

test("molong-power: MLC250, dòng model là dòng nguyên văn của tệp nguồn; standby thứ hai (254KW) là của động cơ", () => {
  const s = sup("molong-power"), notes = [], gs = CAT.gensetsOf(s, notes);
  assert.equal(gs.length, 1);
  assert.deepEqual(notes, []);
  assert.deepEqual([gs[0].model, gs[0].power, gs[0].freq, gs[0].fuel], ["MLC250", { rated: { kW: 200, kVA: 250 }, standby: { kW: 220, kVA: 275 } }, null, "diesel"]);
  assert.ok(srcLines(s.id, 101).includes("| Cummins diesel generator Set Model: | MLC250 Diesel Generator"));
  assert.equal(CAT.fromSupplier(s, []).length, 0);
});

test("genpower-turkey: đầu phát GNP theo cột, 50 và 60 Hz; ô '10/8 -' và 543/344 (không khớp hệ số công suất) bỏ", () => {
  const s = sup("genpower-turkey"), notes = [], r = CAT.fromSupplier(s, notes);
  assert.equal(r.length, 100);
  assert.deepEqual(notes.map((x) => x.detail), ["GNP 160 S (50Hz): 10/8 -", "GNP 315 MX (60 Hz): 543/344"]);
  const a = (m, f) => r.find((x) => x.model === m && x.freq === f);
  assert.deepEqual(a("GNP 160 L", 50).power, { rated: { kW: 12.8, kVA: 16 } });
  assert.deepEqual(a("GNP 500 SX", 60).power, { rated: { kW: 2640, kVA: 3300 } });
  for (const x of r) { assert.equal(x.kind, "alternator"); assert.equal(x.keyScope, "supplier"); assert.equal(x.line, s.specTables[0].rows[x.row]); }
});

test("honda-power: GX630, GX390 ở mục Model trong tờ thông số của hãng (động cơ), không bản ghi danh mục", () => {
  const s = sup("honda-power");
  assert.deepEqual(HM.modelsOf(CAT, s).map((m) => [m.model, m.kind]), [["GX630", "engine"], ["GX390", "engine"]]);
  assert.equal(CAT.fromSupplier(s, []).length, 0);
});
