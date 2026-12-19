// Bảy NCC tổ máy chưa có model (doc-7-ncc, Khoa 19/12/2026 "Làm cả 7 cái"), đợt 2 = trang tải mới: generac (trang máy dân dụng cào lại
// + 5 tờ thông số máy công nghiệp n1001–1005), calsion-hefei (10 trang dòng máy n2001–2010, đọc bằng Firecrawl), molong-power (trang
// MLC250 cào lại). GENSET_SHEETS `list` / `rating` / `blocks` của web/catalog.js: chỉ mục Tổ máy, không bản ghi động cơ / đầu phát.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(ROOT, "..", "web", "catalog.js")).href);
const CAT = globalThis.GenbidCatalog;
const sup = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, "cn", `${id}.json`), "utf8"));

test("generac máy dân dụng: 'Standby Generator, NkW' ngay trên 'Model Number: …'; dòng model không có dòng công suất ngay trên thì bỏ", () => {
  const s = sup("generac"), notes = [], gs = CAT.gensetsOf(s, notes).filter((g) => g.n < 1000);
  assert.equal(gs.length, 73);
  const g = (m) => gs.find((x) => x.model === m);
  assert.deepEqual(g("G0072570").power, { standby: { kW: 10 } });
  assert.deepEqual([g("G0071450").power, g("G0071450").freq], [{ standby: { kVA: 10 } }, 50]);
  assert.equal(g("G0072570").freq, null);
  for (const x of gs) { const t = s.specTables[x.table]; assert.equal(t.rows[x.row], `Model Number: ${x.model}`); assert.match(t.rows[x.row - 1], /^Standby Generator, /); }
  assert.equal(notes.filter((x) => /không có dòng công suất ngay trên/.test(x.reason)).length, 5);
});

test("generac máy công nghiệp: số từ tờ thông số (trang ghi 'kW/kVA Prime: 750/938' mà tờ ghi đó là standby)", () => {
  const s = sup("generac"), gs = CAT.gensetsOf(s, []).filter((g) => g.n >= 1001);
  assert.deepEqual(gs.map((g) => g.model), ["SD750", "MD750", "SD900", "MD900", "SD1000", "MD1000", "SD500", "MD500", "MD600", "SD600"]);
  const g = (m) => gs.find((x) => x.model === m);
  assert.deepEqual(g("SD750").power, { standby: { kW: 750, kVA: 938 }, prime: { kW: 675, kVA: 844 } });
  assert.deepEqual(g("SD900").power, { standby: { kW: 900, kVA: 1125 } });
  for (const x of gs) { assert.equal(x.freq, 60); assert.equal(x.fuel, "diesel"); }
  const src = fs.readFileSync(path.join(ROOT, "sources", "generac", "1001.md"), "utf8");
  assert.ok(src.includes("750 kW, 938 kVA, 60 Hz") && src.includes("675 kW, 844 kVA, 60 Hz"));
  assert.equal(CAT.fromSupplier(s, []).length, 0);
});

test("calsion-hefei: 90 tổ máy (9 mỗi trang), tên theo mức prime (C9PS), cặp kVA kW; standby 1375 kVA / 1000 kW (không khớp) bỏ", () => {
  const s = sup("calsion-hefei"), notes = [], gs = CAT.gensetsOf(s, notes);
  assert.equal(gs.length, 90);
  assert.deepEqual(notes.map((x) => x.detail), ["1000 kW / 1375 kVA"]);
  const g = (m) => gs.find((x) => x.model === m);
  assert.deepEqual(g("C9PS").power, { prime: { kVA: 9, kW: 7 }, standby: { kVA: 10, kW: 8 } });
  assert.deepEqual(g("C1250MS").power, { prime: { kVA: 1250, kW: 1000 } });
  for (const x of gs) { assert.equal(x.freq, null); assert.equal(x.fuel, "diesel"); assert.equal(s.specTables[x.table].rows[x.row], x.model); }
  assert.equal(CAT.fromSupplier(s, []).length, 0);
});

test("molong-power: trang cào lại (dòng model là tiêu đề bảng); hai dòng nhãn đọc nhầm thành động cơ bị bỏ", () => {
  const s = sup("molong-power"), gs = CAT.gensetsOf(s, []);
  assert.deepEqual(gs.map((g) => [g.model, g.power, g.freq, g.fuel]), [["MLC250", { rated: { kW: 200, kVA: 250 }, standby: { kW: 220, kVA: 275 } }, null, "diesel"]]);
  assert.equal(CAT.fromSupplier(s, []).length, 0);
});
