// node --test suppliers/web-dot-6.test.mjs — web-dot-6 (đợt 6 khảo sát, trang web NCC nhỏ; báo cáo nghiem-thu/web-dot-6.md nhánh dieu-phoi):
// WEB_DOT6_DROPSPEC của web/catalog.js bỏ RIÊNG ô nén / dung tích / xi lanh mâu thuẫn mọi nguồn khác; dòng vẫn ra bản ghi, ô khác giữ.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const win = {};
for (const f of ["conversions.js", "catalog.js", "spec-norm.js"]) new Function("window", "module", fs.readFileSync(path.join(ROOT, "..", "web", f), "utf8"))(win, undefined);
const C = win.GenbidCatalog;
const cn = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, "cn", `${id}.json`), "utf8"));
const K = (s) => String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "");

// [NCC, n, động cơ, khoá bỏ, giá trị nguyên văn của nguồn, một khoá khác của bản ghi phải còn]
const CASES = [
  ["tecgen-fujian", 183, "YC6T600L-D22", "compr", "14:1"],
  ["tecgen-fujian", 183, "YC6T660L-D20", "compr", "14:1"],
  ["tecgen-fujian", 695, "YC6B180L-D20", "compr", "18:1"],
  ["tecgen-fujian", 159, "QSK19-G13", "compr", "15:1"],
  ["tecgen-fujian", 470, "YND490D", "disp", "2.156"],
  ["tecgen-fujian", 336, "QC480D", "disp", "1.357"],
  ["tecgen-fujian", 142, "WP10CD238E200", "cyl", "4"],
  ["tecgen-fujian", 272, "F4L912", "disp", "3.77L"],
  ["tecgen-fujian", 573, "SC7H250D2", "compr", "17.3:1"],
  ["tecgen-fujian", 695, "YC4A180L-D20", "compr", "17:1"],
  ["tecgen-fujian", 681, "YCD4V22D-55", "disp", "2"],
  ["tecgen-fujian", 721, "MN4100ZDS-42", "disp", "4.15L"],
  ["jinlongteng-fujian", 111, "4008-30TAG3", "compr", "13.6:1"],
  ["chenxing-weifang", 171, "SC4H160D2", "compr", "17:1"],
];

test("WEB_DOT6_DROPSPEC: ô mâu thuẫn bị bỏ, bản ghi và các ô khác của dòng giữ; giá trị có nguyên văn trong tệp nguồn", () => {
  for (const [id, n, eng, key, val] of CASES) {
    const s = cn(id), notes = [];
    const recs = C.fromSupplier(s, notes).filter((o) => o.n === n && o.kind === "engine" && K(o.model) === K(eng));
    assert.ok(recs.length > 0, `${id} n${n} ${eng}: không còn bản ghi`);
    for (const o of recs) {
      assert.ok(!(o.specs || []).some((x) => x.key === key), `${id} n${n} ${eng}: còn ${key}`);
      assert.ok((o.specs || []).length > 0, `${id} n${n} ${eng}: mất hết thông số`);
    }
    assert.ok(notes.some((x) => x.n === n && /web-dot-6/.test(JSON.stringify(x))), `${id} n${n}: không ghi lý do ngoại lệ`);
    const txt = fs.readFileSync(path.join(ROOT, "sources", id, `${n}.md`), "utf8");
    assert.ok(txt.includes(val), `${id} n${n}: tệp nguồn không có "${val}"`);
  }
});

test("WEB_DOT6_DROPSPEC chỉ đụng đúng bản ghi trong danh sách: bản ghi khác của hai NCC giữ ô cùng khoá", () => {
  for (const id of ["tecgen-fujian", "jinlongteng-fujian", "chenxing-weifang"]) {
    const listed = new Set(CASES.filter((c) => c[0] === id).map((c) => `${c[1]}|${K(c[2])}`));
    const others = C.fromSupplier(cn(id)).filter((o) => o.kind === "engine" && !listed.has(`${o.n}|${K(o.model)}`));
    assert.ok(others.some((o) => (o.specs || []).some((x) => ["compr", "disp", "cyl"].includes(x.key))), `${id}: bản ghi khác mất hết ô nén / dung tích / xi lanh`);
  }
});
