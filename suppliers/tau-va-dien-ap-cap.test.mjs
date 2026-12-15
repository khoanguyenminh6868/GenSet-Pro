// tau-va-dien-ap-cap PR A (Khoa duyệt 15/12/2026, cau-hoi/sua-nho-1512-3.md C2, qua điều phối): mecca-power n190 ("CCS/IMO Marine
// Cummins Diesel Engine Generator 20kw-1500kw", bảng "DCEC / CCEC Cummins Marine Diesel Generator Set", CCFJ-20…CCFJ-1500) và
// walter-yangzhou n116 ("Cummins Marine-MARINE DIESEL GENSETS", CCFJ30JW…CCFJ1100JW) là trang tổ máy TÀU → bỏ cả trang như
// huayuan-weifang n103 / n104 (#1730): mục nguồn, bảng cn/ + specs/, tệp nguồn, dòng TABLE_CAPTIONS của web/catalog.js.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(ROOT, "..", "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const load = (dir, id) => JSON.parse(fs.readFileSync(path.join(ROOT, dir, id + ".json"), "utf8"));

for (const [id, n, keep] of [["mecca-power", 190, [188, 1001]], ["walter-yangzhou", 116, [114, 115]]]) {
  test(`${id} n${n} (tổ máy tàu) bỏ cả trang; trang khác giữ`, () => {
    const S = load("cn", id), P = load("specs", id);
    assert.ok(!S.sources.some((s) => s.n === n), "còn mục nguồn");
    assert.ok(!S.specTables.some((t) => t.n === n), "còn bảng cn/");
    assert.ok(!P.some((t) => t.n === n), "còn bảng specs/");
    assert.ok(!fs.existsSync(path.join(ROOT, "sources", id, `${n}.md`)), "còn tệp nguồn");
    assert.ok(!C.TABLE_CAPTIONS.some(([s, m]) => s === id && m === n), "còn dòng TABLE_CAPTIONS");
    const recs = C.fromSupplier(S, []);
    assert.ok(!recs.some((o) => o.n === n), "còn bản ghi");
    for (const k of keep) assert.ok(S.specTables.some((t) => t.n === k), `mất bảng n${k}`);
  });
}
