// sua-nho-1512-2 PR 1 (Khoa duyệt 15/12/2026, qua điều phối): huayuan-weifang n103 ("Cummins marine generator set") và n104 ("Marine
// generating set") là tổ máy TÀU → bỏ cả trang như trang máy tàu của #1666 / #1667 (power-hf n132, tecgen n142 / n838): mục nguồn,
// bảng cn/ + specs/, tệp nguồn. keypower p1113 (n10070): tên trang theo tiêu đề KPX-YC69P (`KP_TEN_TRANG_SAI`, test keypower-22).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(ROOT, "..", "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const load = (dir, id) => JSON.parse(fs.readFileSync(path.join(ROOT, dir, id + ".json"), "utf8"));

test("huayuan-weifang n103 / n104 (tổ máy tàu) bỏ cả trang; trang khác giữ", () => {
  const S = load("cn", "huayuan-weifang"), P = load("specs", "huayuan-weifang");
  for (const n of [103, 104]) {
    assert.ok(!S.sources.some((s) => s.n === n), `n${n}: còn mục nguồn`);
    assert.ok(!S.specTables.some((t) => t.n === n), `n${n}: còn bảng cn/`);
    assert.ok(!(Array.isArray(P) ? P : P.tables).some((t) => t.n === n), `n${n}: còn bảng specs/`);
    assert.ok(!fs.existsSync(path.join(ROOT, "sources", "huayuan-weifang", `${n}.md`)), `n${n}: còn tệp nguồn`);
  }
  const recs = C.fromSupplier(S, []);
  assert.ok(!recs.some((o) => /^HY\d+MC?$/.test(o.genset || "")), "còn tổ máy HY…M / HY…MC");
  assert.ok(!recs.some((o) => /G2M$/.test(o.model || "")), "còn động cơ tàu …-G2M");
  assert.ok(S.specTables.some((t) => t.n === 102) && S.specTables.some((t) => t.n === 116));
  // n120 (#1667): tiêu đề có "Marine Generator Set" chỉ vì menu site, thân trang "land power station" — Khoa giữ 15/12/2026
  // (câu C1, nghiem-thu/web-dot-6-lan-3.md nhánh dieu-phoi). Mọi bảng khác tên marine vẫn phải bỏ.
  assert.deepEqual(S.specTables.filter((t) => /marine/i.test(t.title)).map((t) => t.n), [120], "còn bảng tên marine ngoài n120");
});
