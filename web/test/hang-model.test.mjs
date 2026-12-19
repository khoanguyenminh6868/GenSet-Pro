// Model trong tờ thông số của hãng (web/hang-model.js, Khoa 19/12/2026): hồ sơ thật của suppliers/cn.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, "..", "..");
for (const f of ["catalog.js", "hang-model.js"]) await import(pathToFileURL(path.join(ROOT, "web", f)).href);
const C = globalThis.GenbidCatalog, H = globalThis.GenbidHangModel;
const sup = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, "suppliers", "cn", id + ".json"), "utf8"));
const names = (id) => H.modelsOf(C, sup(id)).map((m) => m.model);

test("tờ một model 'Datasheet: …': mã đầu của tiêu đề", () => {
  assert.equal(H.titleModel(C, "Datasheet: UCI224F - Winding 14"), "UCI224F");
  assert.equal(H.titleModel(C, "Datasheet: S6L1D-G4 Wdg.26 - Technical Data Sheet"), "S6L1D-G4");
  assert.equal(H.titleModel(C, "Datasheet: ALTERNATOR PRO18L F/4"), "PRO18L");
  assert.equal(H.titleModel(C, "Datasheet: Brochure QES LRC market English"), null);
  assert.equal(H.titleModel(C, "QES generator - Atlas Copco Philippines"), null);
  assert.ok(names("stamford-avk-china").includes("UCI224F"));
});

test("bảng nhiều model của hãng (makerAcrossFacts), cột Model, dòng tiêu đề toàn mã", () => {
  assert.deepEqual(names("deutz-ag"), ["F3L 912", "F4L 912", "F6L 912"]);
  assert.ok(names("cummins-engines").includes("KTA50-G3"));
  assert.ok(names("faraday-wuxi").includes("FDH5-4Y5F1"));
  assert.ok(names("agco-power").includes("CORE80"));
});

test("chỉ hồ sơ hãng sản xuất; không lấy chữ tần số / công suất", () => {
  assert.deepEqual(H.modelsOf(C, sup("superwatt-swt")), []);
  for (const m of names("baudouin")) assert.ok(!/\d\s*hz\b/i.test(m), m);
  // Mỗi model ghi nguyên văn trong một bảng của hồ sơ.
  const s = sup("volvo-penta"), text = s.specTables.map((t) => [t.title, ...(t.header || []), ...t.rows].join("\n")).join("\n");
  for (const m of names("volvo-penta")) assert.ok(text.includes(m), m);
});
