// node --test suppliers/cao-lai-ban-moi-powerzoo.test.mjs — cào lại 15 NCC (cao-lai-15-ncc-2): Khoa 12/12/2026 "không giữ trang cũ, lấy bản cào lại", điều phối chuyển
// lời Khoa: nhận BẢN MỚI cả khi model / tổ máy cũ biến mất. Ca tường minh: powerzoo n169 (Yanmar series: Y10P5 nay ghi 3TNV82A-GGE, Y13P5 không còn). Đọc dữ liệu thật ở suppliers/cn + sources.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import "../web/catalog.js";

const C = globalThis.GenbidCatalog;
const s = JSON.parse(fs.readFileSync(new URL("./cn/powerzoo.json", import.meta.url), "utf8"));
const src = fs.readFileSync(new URL("./sources/powerzoo/169.md", import.meta.url), "utf8");
const recs = C.fromSupplier(s).filter((o) => o.n === 169);
const has = (m, g) => recs.some((o) => o.kind === "engine" && o.model === m && (g == null || o.genset === g));

test("powerzoo n169: nguồn là bản chụp cào lại 12/12/2026", () => {
  assert.equal(s.sources.find((x) => x.n === 169).accessedAt, "2026-12-12");
  assert.match(src, /^Accessed: 2026-12-12$/m);
});

test("powerzoo n169: Yanmar series: Y10P5 nay ghi 3TNV82A-GGE, Y13P5 không còn", () => {
  assert.ok(src.includes("| Y10P5 | 8/10 | 8.8/11 | 3TNV82A-GGE"));
  assert.ok(has("3TNV82A-GGE", "Y10P5"));
  assert.ok(!has("3TNV76-GGE", "Y10P5"));
  assert.ok(!recs.some((o) => o.genset === "Y13P5"));
});
