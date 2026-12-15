// node --test suppliers/sua-ncc-1512-d.test.mjs — sua-ncc-1512 PR D (Khoa duyệt 15/12/2026; cau-hoi/man-dong-co-2.md C2 / C3 nhánh dieu-phoi):
// (1) tỉ số nén "16.8±1:1" (voltgent n1560–1563) đọc 16,8, ±1 giữ ở cond (trước: 1); quét mọi NCC: chỉ 4 ô voltgent có dạng "a±b:1".
// (2) phẩy thập phân theo TRANG (catalog.js DEC_COMMA_PAGES): 26 trang powerpack viết MỌI số thập phân bằng dấu phẩy → "| Displacement |
//     lt | 30,561" là 30,561 L. Trang lẫn (có số chấm thập phân ở bảng hoặc chữ trang, kể cả tên trang) không vào danh sách; himoinsa /
//     himoinsa-china mọi trang lẫn ("12.5 kVA" cạnh "1.500 r.p.m.") → giữ "chưa đọc được" như trước.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
for (const f of ["conversions.js", "catalog.js", "spec-norm.js"]) await import(pathToFileURL(path.join(ROOT, "..", "web", f)).href);
const C = globalThis.GenbidCatalog, SN = globalThis.GenbidSpecNorm;
const sup = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, "cn", `${id}.json`), "utf8"));
const body = (id, n) => fs.readFileSync(path.join(ROOT, "sources", id, `${n}.md`), "utf8").split("\n").slice(3).join("\n");
// một số chấm thập phân đứng riêng (không phải phần của mã "ECP28.1S4C", không phải số phẩy)
const DOT = /(?<![\w.,])\d+\.\d+(?![\w.])/;
const C3 = /(?<![\d.,])\d{1,3},\d{3}(?![\d,])/;

test("compr 'a±b:1': số trước ± là tỉ số nén, ±b giữ ở cond; dạng thường không đổi", () => {
  const n = (value) => SN.normalize({ key: "compr", label: "Compression Ratio", value });
  assert.deepEqual([n("16.8±1:1").num, n("16.8±1:1").cond], [16.8, { pm: true, tol: 1 }]);
  assert.deepEqual([n("16.6±1:1").num, n("16.6 ± 0.5 : 1").num, n("16.6 ± 0.5 : 1").cond.tol], [16.6, 16.6, 0.5]);
  assert.equal(n("16.8:1").num, 16.8); assert.equal(n("16.8:1").cond, undefined);
  assert.equal(n("17").num, 17);
});

test("voltgent n1560–1563: tỉ số nén 16,6 / 16,8 (±1), không còn 1", () => {
  const s = sup("voltgent"), want = { 1560: 16.6, 1561: 16.8, 1562: 16.8, 1563: 16.8 };
  for (const o of C.fromSupplier(s).filter((x) => x.kind === "engine" && want[x.n])) {
    const r = SN.normalizeRecord(o, s.specTables[o.table].rows).find((x) => x.key === "compr");
    assert.equal(r.num, want[o.n], `n${o.n}`); assert.equal(r.cond.tol, 1);
  }
});

test("quét mọi NCC: ô tỉ số nén có '±' chỉ là 4 ô voltgent", () => {
  const hit = [];
  for (const f of fs.readdirSync(path.join(ROOT, "cn")).filter((x) => x.endsWith(".json"))) {
    const s = sup(f.replace(/\.json$/, ""));
    for (const o of C.fromSupplier(s)) for (const sp of o.specs || []) if (sp.key === "compr" && /±|\+\/-/.test(String(sp.value))) hit.push(`${s.id} ${o.n} ${sp.value}`);
  }
  assert.deepEqual(hit.sort(), ["voltgent 1560 16.6±1:1", "voltgent 1561 16.8±1:1", "voltgent 1562 16.8±1:1", "voltgent 1563 16.8±1:1"]);
});

test("powerpack: 26 trang phẩy thập phân đọc dung tích; trang lẫn và himoinsa giữ 'chưa đọc được'", () => {
  const s = sup("powerpack"), recs = C.fromSupplier(s);
  const listed = [...new Set(recs.filter((o) => (o.specs || []).some((sp) => sp.decimalComma)).map((o) => o.n))].sort((a, b) => a - b);
  assert.equal(listed.length, 26);
  for (const n of listed) {
    const t = s.specTables.find((x) => x.n === n);
    assert.ok(!t.rows.some((l) => DOT.test(l)), `n${n}: bảng có số chấm thập phân`);
    assert.ok(!DOT.test(body("powerpack", n)), `n${n}: chữ trang có số chấm thập phân`);
  }
  // mọi trang powerpack có ô dung tích "d,ddd" mà KHÔNG trong danh sách đều có số chấm thập phân (trang lẫn)
  const c3 = s.specTables.filter((t) => t.rows.some((l) => /Displacement/.test(l) && C3.test(l))).map((t) => t.n);
  const mixed = c3.filter((n) => !listed.includes(n));
  assert.deepEqual(mixed, [182, 189, 190, 192, 194, 212, 213, 220, 222, 223, 224]);
  for (const n of mixed) assert.ok(s.specTables.find((x) => x.n === n).rows.some((l) => DOT.test(l)) || DOT.test(body("powerpack", n)), `n${n}`);
  const disp = (n) => { const o = recs.find((x) => x.n === n && x.kind === "engine"); return SN.normalizeRecord(o, s.specTables[o.table].rows).find((x) => x.key === "disp"); };
  assert.deepEqual([disp(177).num, disp(177).unit], [30.561, "L"]);
  assert.equal(disp(102).num, 4.087);
  assert.deepEqual([disp(189).num, disp(189).missing], [undefined, ["number"]]); // "61,123" của trang lẫn: như trước
  for (const id of ["himoinsa", "himoinsa-china"]) {
    const h = sup(id), hr = C.fromSupplier(h);
    assert.ok(!hr.some((o) => (o.specs || []).some((sp) => sp.decimalComma)), id);
    const o = hr.find((x) => x.kind === "engine" && (x.specs || []).some((sp) => sp.key === "disp" && sp.value === "1,642 L"));
    assert.deepEqual(SN.normalizeRecord(o, h.specTables[o.table].rows).find((x) => x.key === "disp").missing, ["number"], id);
  }
});
