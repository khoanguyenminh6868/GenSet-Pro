// node --test suppliers/cao-lai-ban-moi-acepow.test.mjs — cào lại 15 NCC (cao-lai-15-ncc-2): Khoa 12/12/2026 "không giữ trang cũ, lấy bản cào lại", điều phối chuyển
// lời Khoa: nhận BẢN MỚI cả khi model / tổ máy cũ biến mất. Ca tường minh: acepow-fuan n112 (APN-25: không còn động cơ JE493ZDB-04 lấy từ khối Related products). Đọc dữ liệu thật ở suppliers/cn + sources.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import "../web/catalog.js";

const C = globalThis.GenbidCatalog;
const s = JSON.parse(fs.readFileSync(new URL("./cn/acepow-fuan.json", import.meta.url), "utf8"));
const src = fs.readFileSync(new URL("./sources/acepow-fuan/112.md", import.meta.url), "utf8");
const recs = C.fromSupplier(s).filter((o) => o.n === 112);
const has = (m, g) => recs.some((o) => o.kind === "engine" && o.model === m && (g == null || o.genset === g));

test("acepow-fuan n112: nguồn là bản chụp cào lại 12/12/2026", () => {
  assert.equal(s.sources.find((x) => x.n === 112).accessedAt, "2026-12-12");
  assert.match(src, /^Accessed: 2026-12-12$/m);
});

test("acepow-fuan n112: APN-25: không còn động cơ JE493ZDB-04 lấy từ khối Related products", () => {
  assert.ok(src.includes("| Model Number: | APN-25"));
  assert.ok(!has("JE493ZDB-04"));
  assert.ok(!s.specTables.filter((t) => t.n === 112).some((t) => t.rows.some((r) => r.includes("JE493ZDB-04"))));
});
