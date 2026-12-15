// PDF đợt 3 phần A, PR a5 (Khoa đồng ý qua điều phối 14/12/2026): công suất 14 tờ lees-power có đủ kVA / kW nhưng lệch dòng.
// `LEES_POWER` của catalog.js liệt kê nguyên văn dòng từng tờ; mỗi mức chỉ nhận khi đủ hai dòng, kW = 0,8 × kVA, kVA standby = số
// trong tên máy, prime < standby. 10 tờ đọc được (5 đủ hai mức, 5 chỉ standby vì tờ không in prime), 4 tờ để trống.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(ROOT, "..", "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const S = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "lees-power.json"), "utf8"));
const recs = C.fromSupplier(S);
const at = (n) => { const r = recs.filter((o) => o.kind === "engine" && +o.n === n); assert.equal(r.length, 1, `n${n}`); return r[0]; };

test("lees a5: 10 tờ đọc công suất theo LEES_POWER (dòng nguyên văn)", () => {
  const sb = (kVA, kW) => ({ standby: { kVA, kW } });
  const both = (a, b, c, d) => ({ standby: { kVA: a, kW: b }, prime: { kVA: c, kW: d } });
  const want = {
    // n1456 LSSM2500S3: prime 2250 / 1800 nạp bằng ngoại lệ một tờ (sua-ncc-1512 mục 6, Khoa duyệt 15/12/2026; test sua-ncc-1512-a).
    1347: sb(275, 220), 1434: sb(680, 544), 1437: sb(825, 660), 1456: both(2500, 2000, 2250, 1800), 1511: sb(688, 550),
    1524: both(660, 528, 600, 480), 1549: both(200, 160, 180, 144), 1550: both(220, 176, 200, 160), 1551: both(250, 200, 225, 180), 1552: both(275, 220, 250, 200),
  };
  for (const [n, p] of Object.entries(want)) assert.deepEqual(at(+n).power, p, `n${n}`);
});

test("lees a5: 2 tờ không chắc để trống (LSP70S3-6 71 ↔ 70; LSIM650S3 hai mức bằng nhau); LSP88S3-E / LSP200S3-E chỉ kVA", () => {
  for (const n of [1403, 1530]) assert.equal(at(n).power, null, `n${n}`);
  // sua-ncc-1512 (Khoa duyệt 15/12/2026): hãng in đảo hai số kW → chỉ kVA hai mức (test sua-ncc-1512-a)
  assert.deepEqual(at(1467).power, { standby: { kVA: 88 }, prime: { kVA: 80 } });
  assert.deepEqual(at(1556).power, { standby: { kVA: 200 }, prime: { kVA: 180 } });
});

test("lees a5: dòng / số khác danh sách thì không nhận mức đó", () => {
  const t = S.specTables.find((x) => x.n === 1549);
  const o = C.sheetPick("lees-power", t.rows.map((l) => (l === "| Power | Prime | 144" ? "| Power | Prime | 145" : l)));
  assert.deepEqual(o.power, { standby: { kVA: 200, kW: 160 } });
});
