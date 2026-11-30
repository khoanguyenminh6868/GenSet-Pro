// node --test suppliers/googol-7-o.test.mjs — googol-7-o (K4, Khoa chốt 30/11/2026): 7 tổ máy googol (`gensetsOf`) mang `weight`
// từ cột "Weight (kg)" của bảng động cơ (khối lượng động cơ) → `dropspec` weight theo dòng nguyên văn (ROW_EXCEPTIONS). Dòng thật
// của suppliers/cn; mọi thông số khác của các dòng đó và mọi tổ máy googol khác giữ nguyên.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import "../web/conversions.js";
import "../web/catalog.js";

const C = globalThis.GenbidCatalog;
const googol = JSON.parse(fs.readFileSync(new URL("./cn/googol.json", import.meta.url), "utf8"));
const LIST = [[109, "QTA20V-EG2950D"], [111, "QTA16V-EG2220C"], [111, "QTA16V-EG2440C"], [113, "QTA12V-EG1850C"],
  [113, "QTA12V-EG1990C"], [115, "QTA10V-EG1490C"], [115, "QTA10V-EG1670C"]];

test("7 tổ máy googol: không còn weight, thông số khác giữ, note ngoại lệ theo dòng", () => {
  const notes = [];
  const rs = C.gensetsOf(googol, notes);
  for (const [n, model] of LIST) {
    const r = rs.filter((x) => x.n === n && x.model === model);
    assert.ok(r.length, `${n} ${model}`);
    for (const x of r) {
      assert.ok(!(x.specs || []).some((s) => s.key === "weight"), `${n} ${model}`);
      assert.ok((x.specs || []).length, `${n} ${model} còn thông số khác`);
    }
  }
  assert.ok(notes.some((x) => x.supplierId === "googol" && /ngoại lệ theo dòng/.test(x.reason || "")));
});

test("mỗi dòng trong danh sách là dòng nguyên văn của tệp nguồn googol", () => {
  for (const [n] of LIST) {
    const src = fs.readFileSync(new URL(`./sources/googol/${n}.md`, import.meta.url), "utf8");
    const ex = LIST.filter((x) => x[0] === n);
    for (const [, model] of ex) assert.ok(src.split("\n").some((l) => l.trim().startsWith(`| ${model} |`)), `${n} ${model}`);
  }
});
