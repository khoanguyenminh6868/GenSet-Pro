// node --test suppliers/cao-lai-ban-moi-elitech.test.mjs — cào lại 15 NCC (cao-lai-15-ncc-2): Khoa 12/12/2026 "không giữ trang cũ, lấy bản cào lại", điều phối chuyển
// lời Khoa: nhận BẢN MỚI cả khi model / tổ máy cũ biến mất. Ca tường minh: elitech-power n162 (EPS8KBA-3S nay ghi động cơ D1105, không còn D722). Đọc dữ liệu thật ở suppliers/cn + sources.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import "../web/catalog.js";

const C = globalThis.GenbidCatalog;
const s = JSON.parse(fs.readFileSync(new URL("./cn/elitech-power.json", import.meta.url), "utf8"));
const src = fs.readFileSync(new URL("./sources/elitech-power/162.md", import.meta.url), "utf8");
const recs = C.fromSupplier(s).filter((o) => o.n === 162);
const has = (m, g) => recs.some((o) => o.kind === "engine" && o.model === m && (g == null || o.genset === g));

test("elitech-power n162: nguồn là bản chụp cào lại 12/12/2026", () => {
  assert.equal(s.sources.find((x) => x.n === 162).accessedAt, "2026-12-12");
  assert.match(src, /^Accessed: 2026-12-12$/m);
});

test("elitech-power n162: EPS8KBA-3S nay ghi động cơ D1105, không còn D722", () => {
  assert.ok(has("D1105", "EPS8KBA-3S"));
  assert.ok(!has("D722"));
});
