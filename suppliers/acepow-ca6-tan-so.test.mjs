// node --test suppliers/acepow-ca6-tan-so.test.mjs — acepow-fuan sau cào lại 15 NCC (cao-lai-15-ncc-2):
// (1) n181 / n231: cột động cơ 6 xi lanh CA6… chép số của cột 4DX23-65D (4 xi lanh): Khoa 13/12/2026 bỏ trống riêng dung tích, tỉ số nén,
//     đường kính × hành trình (`dropspec` từng dòng); cột 4DX23-65D giữ nguyên; tiêu hao / kích thước không phải số của cột 4 xi lanh nên giữ.
// (2) n250: tên trang "1800RPM 60KVA" ↔ bảng "Frequency / Phase | 50Hz": tần số theo dòng của bảng (`setfreq`, điều phối 12/12/2026).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import "../web/catalog.js";

const C = globalThis.GenbidCatalog;
const s = JSON.parse(fs.readFileSync(new URL("./cn/acepow-fuan.json", import.meta.url), "utf8"));
const recs = C.fromSupplier(s);
const eng = (n, model) => recs.filter((o) => o.n === n && o.kind === "engine" && o.model === model);
const spec = (o, k) => (o.specs || []).find((x) => x.key === k)?.value;

test("nguồn: n181 / n231 ghi 3.86 L, 17.0:1, 102*118 cho mọi cột, kể cả cột 4DX23-65D", () => {
  for (const n of [181, 231]) {
    const t = s.specTables.find((x) => x.n === n);
    assert.ok(t.rows.some((r) => r.startsWith("| DIESEL ENGINE MODEL | 4DX23-65D | CA6DF2-17D | CA6DF2-19D")), `n${n}`);
    assert.ok(t.rows.some((r) => r.startsWith("| Total displacement(L) | 3.86 | 3.86 | 3.86")), `n${n}`);
  }
});

test("CA6 (6 xi lanh) n181 / n231: không còn dung tích, tỉ số nén, đường kính × hành trình; tiêu hao, kích thước giữ", () => {
  for (const [n, model] of [[181, "CA6DF2-17D"], [181, "CA6DF2-19D"], [231, "CA6DF2-17D"], [231, "CA6DF2-19D"], [231, "CA6DL2-30"], [231, "CA6DM2J-39D"]]) {
    const r = eng(n, model);
    assert.ok(r.length, `${model} n${n}`);
    for (const o of r) for (const k of ["disp", "compr", "bore"]) assert.equal(spec(o, k), undefined, `${model} n${n} ${k}`);
    assert.ok(r.every((o) => spec(o, "fuel") != null && spec(o, "dims") != null), `${model} n${n} tiêu hao / kích thước`);
  }
});

test("cột 4DX23-65D (4 xi lanh) giữ 3.86 / 17.0:1 / 102*118", () => {
  for (const n of [181, 231]) {
    const [o] = eng(n, "4DX23-65D");
    assert.equal(spec(o, "disp"), "3.86"); assert.equal(spec(o, "compr"), "17.0:1"); assert.equal(spec(o, "bore"), "102*118");
  }
});

test("n250 API-60 / 4BG1-Z: tần số 50 theo dòng bảng (tên trang ghi 1800RPM)", () => {
  const t = s.specTables.find((x) => x.n === 250);
  assert.match(t.title, /1800RPM/);
  assert.ok(t.rows.includes("| Frequency / Phase | 50Hz/ Three phase"));
  const [o] = eng(250, "4BG1-Z");
  assert.equal(o.freq, 50);
});
