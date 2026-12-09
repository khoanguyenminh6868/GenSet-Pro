// node --test suppliers/crawl-keep.test.mjs — cào lại không làm mất bằng chứng của trang không đọc được (R109, R150).
import test from "node:test";
import assert from "node:assert/strict";
import { carryOver } from "./crawl-specs.mjs";
import { numberPages } from "./controllers.mjs";

const body = (u) => `URL: ${u}\nAccessed: 2026-11-01\n\n| A | 1\n`;

test("trang lỗi giữ bảng và tệp cũ, đánh số tiếp sau trang vừa cào", () => {
  const old = [{ n: 101, url: "https://a.test/x/", rows: ["| A | 1"] }, { n: 101, url: "https://a.test/x/", rows: ["| B | 2"] }, { n: 102, url: "https://a.test/y", rows: ["| C | 3"] }];
  const files = { 101: body("https://a.test/x/"), 102: body("https://a.test/y") };
  const r = carryOver(old, ["https://a.test/x"], [{ n: 101, url: "https://a.test/z", rows: [] }], 102, (n) => files[n]);
  assert.deepEqual(r.found.map((t) => [t.n, t.rows[0]]), [[102, "| A | 1"], [102, "| B | 2"]]);
  assert.deepEqual(r.pages, [{ n: 102, body: files[101] }]);
});

test("không giữ trang đã cào lại được, trang không còn tệp, hay tệp của trang khác", () => {
  const old = [{ n: 101, url: "https://a.test/x", rows: ["| A"] }];
  assert.equal(carryOver(old, ["https://a.test/x"], [{ n: 101, url: "https://a.test/x" }], 102, () => body("https://a.test/x")).found.length, 0);
  assert.equal(carryOver(old, ["https://a.test/x"], [], 101, () => null).found.length, 0);
  assert.equal(carryOver(old, ["https://a.test/x"], [], 101, () => body("https://a.test/khac")).found.length, 0);
  assert.equal(carryOver(old, [], [], 101, () => body("https://a.test/x")).found.length, 0);
});

test("trang bộ điều khiển đã lưu giữ số cũ, trang mới lấy số kế tiếp", () => {
  const sources = [{ n: 1, url: "https://a.test" }, { n: 3001, url: "https://a.test/p1" }, { n: 3003, url: "https://a.test/p3/" }];
  const r = numberPages(sources, [{ url: "https://a.test/p3" }, { url: "https://a.test/p4" }]);
  assert.deepEqual(r.map((p) => [p.n, p.isNew]), [[3003, false], [3004, true]]);
});
