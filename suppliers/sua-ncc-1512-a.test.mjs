// node --test suppliers/sua-ncc-1512-a.test.mjs — sửa dữ liệu NCC (Khoa duyệt 15/12/2026; brief sua-ncc-1512 PR A, căn cứ
// cau-hoi/cau-cu-loc.md C10 / C6a nhánh dieu-phoi). Đọc dữ liệu thật của cn/.
// (1) genesal-energy: trang web "PRP/STP (kVA) a/b" — STP là PRP + 10 % quá tải, không phải standby: 13 dòng sản phẩm (n2003–2015)
//     ghi prime = a (số PRP của chính dòng), không còn standby = b.
// (2) aoke-yangzhou: bỏ RIÊNG ô dung tích của 6135AD-3 "4" (n164 AOKE-S110) và C7.1 "6" (n161 DE150E0 / DE165E0): hình học của chính
//     dòng chứng minh sai; dòng, xi lanh, đường kính × hành trình giữ; DE200E0 / DE220E0 (C7.1 "7" / "7.0") không đổi.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import "../web/catalog.js";

const C = globalThis.GenbidCatalog;
const sup = (id) => JSON.parse(fs.readFileSync(new URL(`./cn/${id}.json`, import.meta.url), "utf8"));
const spec = (r, k) => (r.specs || []).find((x) => x.key === k)?.value;

test("genesal: mọi dòng 'PRP/STP (kVA) a/b' của trang web cho prime a kVA, không standby", () => {
  const s = sup("genesal-energy"), recs = C.fromSupplier(s);
  let n = 0;
  for (const t of s.specTables) {
    const row = t.rows.find((r) => /^PRP\/STP \(kVA\) \d+\/\d+$/.test(r));
    if (!row) continue;
    const [, a] = row.match(/(\d+)\/(\d+)$/);
    const pl = s.productLines.find((p) => (p.src || []).includes(t.n));
    assert.deepEqual([pl.power.min, pl.power.max, pl.power.rating], [+a, +a, "prime"], `n${t.n}`);
    assert.ok(s.sources.find((x) => x.n === t.n).quote.includes(row), `n${t.n}: câu trích`);
    const r = recs.filter((o) => o.n === t.n && o.kind === "engine");
    assert.equal(r.length, 1, `n${t.n}`);
    assert.deepEqual(r[0].power, { prime: { kVA: +a } }, `n${t.n}`);
    assert.equal(r[0].line, row);
    n++;
  }
  assert.equal(n, 13);
  assert.ok(!recs.some((o) => o.n >= 2003 && o.n <= 2015 && o.power?.standby));
});

test("aoke: ô dung tích 6135AD-3 (4 L) và C7.1 (6 L) bỏ riêng, phần còn lại của dòng giữ", () => {
  const s = sup("aoke-yangzhou"), notes = [], recs = C.fromSupplier(s, notes).filter((o) => o.kind === "engine");
  const one = (n, genset, model) => { const r = recs.filter((o) => o.n === n && o.genset === genset && o.model === model); assert.equal(r.length, 1, `${genset}`); return r[0]; };
  const s110 = one(164, "AOKE-S110", "6135AD-3");
  assert.equal(spec(s110, "disp"), undefined); assert.equal(spec(s110, "cyl"), "6"); assert.equal(spec(s110, "bore"), "105 x 124");
  for (const g of ["DE150E0", "DE165E0"]) {
    const r = one(161, g, "C7.1");
    assert.equal(spec(r, "disp"), undefined, g); assert.equal(spec(r, "cyl"), "L6", g); assert.equal(spec(r, "bore"), "105×135", g);
  }
  assert.equal(spec(one(161, "DE200E0", "C7.1"), "disp"), "7");
  assert.equal(spec(one(161, "DE220E0", "C7.1"), "disp"), "7.0");
  assert.equal(notes.filter((x) => x.reason === "ngoại lệ theo dòng" && /Khoa 15\/12\/2026/.test(x.detail) && (x.n === 161 || x.n === 164)).length, 3);
});

// (6) lees-power n1456 LSSM2500S3: prime 2250 kVA / 1800 kW, ngoại lệ một tờ (Khoa duyệt 15/12/2026, câu C1 của cau-hoi/lees-a5.md).
test("lees LSSM2500S3: prime 2250 / 1800 từ hai dòng nguyên văn của tệp nguồn, câu trích bản -layout ghi trong ngoại lệ", () => {
  const s = sup("lees-power"), t = s.specTables.filter((x) => x.n === 1456);
  assert.equal(t.length, 1);
  const src = fs.readFileSync(new URL("./sources/lees-power/1456.md", import.meta.url), "utf8").split("\n");
  for (const l of ["| 2250 | ØThe generator set and its components are prototype-tested, factory-", "| Power | kW | 1800 | ØThe 50Hz generator set offers a AUS 2012 listing and CE 2015"]) {
    assert.ok(t[0].rows.includes(l), l); assert.ok(src.includes(l), `nguồn: ${l}`);
  }
  // rows là đúng sheetPick của chữ tệp nguồn (đọc lại ra y)
  const lines = src.slice(src.findIndex((l) => l.startsWith("From:")) + 1).filter((l) => l.trim());
  assert.deepEqual(C.sheetPick("lees-power", lines).rows, t[0].rows);
  const r = C.fromSupplier(s).filter((o) => o.n === 1456 && o.kind === "engine");
  assert.equal(r.length, 1);
  assert.deepEqual(r[0].power, { standby: { kVA: 2500, kW: 2000 }, prime: { kVA: 2250, kW: 1800 } });
  // tờ khác: không có ngoại lệ prime (dòng "| 2250" của tờ khác không nhận)
  assert.equal(C.sheetPick("lees-power", t[0].rows.map((l) => (l.startsWith("| MODEL |") ? "| MODEL | LSSM2000S3" : l))).power?.prime, undefined);
});

test("lees LSP88S3-E / LSP200S3-E: chỉ kVA hai mức (hãng in đảo hai số kW), kW để trống; ngoại lệ hai tờ", () => {
  const s = sup("lees-power"), recs = C.fromSupplier(s);
  const want = { 1467: ["LSP88S3-E", 88, 80, ["| kVA | 88", "| kVA | 80"]], 1556: ["LSP200S3-E", 200, 180, ["| kVA | 200", "| kVA | 180"]] };
  for (const [n, [name, sb, pr, lines]] of Object.entries(want)) {
    const t = s.specTables.filter((x) => x.n === +n);
    assert.equal(t.length, 1);
    const src = fs.readFileSync(new URL(`./sources/lees-power/${n}.md`, import.meta.url), "utf8").split("\n");
    for (const l of lines) { assert.ok(t[0].rows.includes(l), l); assert.equal(src.filter((x) => x === l).length, 1, `nguồn: ${l}`); }
    const body = src.slice(src.findIndex((l) => l.startsWith("From:")) + 1).filter((l) => l.trim());
    assert.deepEqual(C.sheetPick("lees-power", body).rows, t[0].rows, `n${n}: rows = sheetPick chữ nguồn`);
    const r = recs.filter((o) => o.n === +n && o.kind === "engine");
    assert.equal(r.length, 1);
    assert.equal(r[0].genset, name);
    assert.deepEqual(r[0].power, { standby: { kVA: sb }, prime: { kVA: pr } }, `n${n}`);
  }
  // tờ khác cùng chữ: không nhận (ngoại lệ theo tên máy)
  const t = s.specTables.find((x) => x.n === 1467);
  assert.equal(C.sheetPick("lees-power", t.rows.map((l) => (l.startsWith("| MODEL |") ? "| MODEL | LSP90S3-E" : l))).power, undefined);
});

test("lees: bảng / nguồn của 10 tờ a5 (n1347 …) về đúng thứ tự n như trước #1705", () => {
  const s = sup("lees-power");
  for (const k of ["specTables", "sources"]) {
    // (n1157 sau n1199 có từ trước, không thuộc việc này)
    const a = s[k].map((x) => x.n).filter((n) => n >= 1200 && n < 5000);
    assert.deepEqual(a, [...a].sort((x, y) => x - y), k);
  }
});
