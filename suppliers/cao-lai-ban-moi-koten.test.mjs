// node --test suppliers/cao-lai-ban-moi-koten.test.mjs — cào lại 15 NCC (cao-lai-15-ncc-2): Khoa 12/12/2026 "không giữ trang cũ, lấy bản cào lại", điều phối chuyển
// lời Khoa: nhận BẢN MỚI cả khi model / tổ máy cũ biến mất. Ca tường minh: koten-power n106 (web nay ghi KW45D5 / KW50D6, bỏ KW50D5). Đọc dữ liệu thật ở suppliers/cn + sources.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import "../web/catalog.js";

const C = globalThis.GenbidCatalog;
const s = JSON.parse(fs.readFileSync(new URL("./cn/koten-power.json", import.meta.url), "utf8"));
const src = fs.readFileSync(new URL("./sources/koten-power/106.md", import.meta.url), "utf8");
const recs = C.fromSupplier(s).filter((o) => o.n === 106);
const has = (m, g) => recs.some((o) => o.kind === "engine" && o.model === m && (g == null || o.genset === g));

test("koten-power n106: nguồn là bản chụp cào lại 12/12/2026", () => {
  assert.equal(s.sources.find((x) => x.n === 106).accessedAt, "2026-12-12");
  assert.match(src, /^Accessed: 2026-12-12$/m);
});

test("koten-power n106: web nay ghi KW45D5 / KW50D6, bỏ KW50D5", () => {
  assert.ok(src.includes("| Model | KW45D5 | KW50D6"));
  assert.ok(!src.includes("KW50D5"));
  assert.ok(has("WP2.3D48E200", "KW45D5"));
  assert.ok(!recs.some((o) => o.genset === "KW50D5"));
});
