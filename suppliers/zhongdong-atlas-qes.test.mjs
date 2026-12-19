// Bộ đọc tổ máy mới (hang-model việc 2, Khoa 19/12/2026 "Cả hai"): zhongdong-jiangsu n101–109 và atlas-copco-power n101 qua
// GENSET_SHEETS của web/catalog.js (gensetsOf: chỉ mục Tổ máy, không bản ghi động cơ / đầu phát, Gợi ý cấu hình không đọc).
// Dòng thật trong suppliers/cn + tệp nguồn suppliers/sources.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(ROOT, "..", "web", "catalog.js")).href);
const CAT = globalThis.GenbidCatalog;
const sup = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, "cn", `${id}.json`), "utf8"));
const srcLines = (id, n) => fs.readFileSync(path.join(ROOT, "sources", id, `${n}.md`), "utf8").split("\n").map((l) => l.trim());

test("zhongdong: 9 tổ máy, tên là dòng '型号：…' của tệp nguồn, công suất từ dòng 常用 / 备用 (không từ tiêu đề)", () => {
  const s = sup("zhongdong-jiangsu"), notes = [], gs = CAT.gensetsOf(s, notes);
  assert.equal(gs.length, 9);
  assert.deepEqual(notes, []);
  for (const g of gs) {
    assert.ok(srcLines(s.id, g.n).includes(`型号：${g.model}`), g.model);
    const t = s.specTables[g.table];
    assert.ok(t.rows.includes(`常用功率（KW）：${g.power.prime.kW}`), g.model);
    assert.ok(t.rows.includes(`备用功率（KW）：${g.power.standby.kW}`), g.model);
    assert.equal(g.freq, 50);
  }
  // Tiêu đề ghi 1500KW, dòng ghi 1600: số của dòng.
  assert.equal(gs.find((g) => g.model === "S16R-PTAA2-C").power.prime.kW, 1600);
});

test("atlas-copco QES 50 Hz: 15 tổ máy theo cột, dòng model là dòng nguyên văn của tệp nguồn", () => {
  const s = sup("atlas-copco-power"), notes = [], gs = CAT.gensetsOf(s, notes);
  assert.equal(gs.length, 15);
  assert.deepEqual(notes, []);
  assert.ok(srcLines(s.id, 101).includes("| | | QES9 | QES14 | QES20 | QES 30 | QES 40 | QES 60 | QES 80 | QES 100 | QES 125 | QES 180 | QES 250 | QES 380 | QES 450 | QES 500 | QES 640"));
  const q = (m) => gs.find((g) => g.model === m);
  assert.deepEqual(q("QES9").power, { prime: { kVA: 8.8, kW: 7 }, standby: { kVA: 10, kW: 8 } });
  assert.deepEqual(q("QES 640").power, { prime: { kVA: 637, kW: 509 }, standby: { kVA: 705, kW: 564 } });
  for (const g of gs) assert.equal(g.freq, 50);
  // Không bản ghi động cơ / đầu phát mới.
  assert.equal(CAT.fromSupplier(s, []).length, 0);
  assert.equal(CAT.fromSupplier(sup("zhongdong-jiangsu"), []).length, 0);
});
