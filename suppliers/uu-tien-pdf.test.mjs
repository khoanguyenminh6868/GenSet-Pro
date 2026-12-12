// node --test suppliers/uu-tien-pdf.test.mjs — tờ PDF trước trang web (uu-tien-pdf, Khoa 12/12/2026: "mọi NCC có datasheet PDF thì
// lấy số từ PDF thay số trên trang web, web chỉ bù chỗ PDF không có"). `preferSheet` của web/catalog.js, chạy cuối `fromSupplier`.
import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(ROOT, "..", "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;

const HEAD = ["| Genset Model | Prime Power | Prime Power | Standby Power | Standby Power | Engine Model | Displacement | Weight", "| | kVA | kW | kVA | kW | | L | kg"];
const t = (n, title, rows) => ({ n, title, header: HEAD, rows });
const sup = (tables) => ({ id: "x", role: "genset_maker", names: { en: "X" }, sources: [], specTables: tables });
const run = (tables) => { const notes = []; const recs = C.fromSupplier(sup(tables), notes); return { recs, pdf: notes.filter((x) => /^ưu tiên tờ PDF/.test(x.reason)) }; };
const spec = (o, k) => (o.specs || []).find((x) => x.key === k)?.value;

const WEB = t(101, "X 50Hz gensets", ["| XG500 | 250 | 200 | 275 | 220 | 6LTAA9.5-G3 | 9.5 | 2100", "| XG600 | 400 | 320 | 440 | 352 | QSZ13-G2 | 13 | 3000"]);

test("cùng tổ máy + động cơ + tần số: số khác thì bỏ số trang web, giữ số tờ; chỗ chỉ web có vẫn giữ", () => {
  const { recs, pdf } = run([WEB, t(1001, "Datasheet XG500 50Hz", ["| XG500 | 250 | 200 | 280 | 224 | 6LTAA9.5-G3 | 9.46 | 2100"])]);
  const web = recs.find((o) => o.n === 101 && o.genset === "XG500"), sheet = recs.find((o) => o.n === 1001);
  assert.deepEqual(web.power, { prime: { kVA: 250, kW: 200 } }, "standby của web (275 / 220) khác tờ (280 / 224): bỏ; prime trùng: giữ");
  assert.equal(spec(web, "disp"), undefined, "9.5 ≠ 9.46: bỏ ở web");
  assert.equal(spec(web, "weight"), "2100", "trùng số: giữ");
  assert.deepEqual(sheet.power, { prime: { kVA: 250, kW: 200 }, standby: { kVA: 280, kW: 224 } });
  assert.equal(spec(sheet, "disp"), "9.46");
  // XG600 không có tờ: nguyên như trang web.
  const other = recs.find((o) => o.genset === "XG600");
  assert.deepEqual(other.power, { prime: { kVA: 400, kW: 320 }, standby: { kVA: 440, kW: 352 } });
  assert.equal(spec(other, "disp"), "13");
  // Mỗi số bỏ một dòng ghi chú: đủ để liệt kê chỗ hai nguồn khác số.
  assert.deepEqual(pdf.map((x) => x.detail), [
    'engine 6LTAA9.5-G3 50 Hz disp: web "9.5" ↔ tờ n1001 "9.46"',
    'engine 6LTAA9.5-G3 50 Hz standby kVA: web "275" ↔ tờ n1001 "280"',
    'engine 6LTAA9.5-G3 50 Hz standby kW: web "220" ↔ tờ n1001 "224"',
  ]);
});

test("tờ của tổ máy KHÁC cùng động cơ: chỉ số của chính động cơ (dung tích) theo tờ; công suất, khối lượng tổ máy giữ", () => {
  const { recs, pdf } = run([WEB, t(1001, "Datasheet XG520 50Hz", ["| XG520 | 260 | 208 | 286 | 229 | 6LTAA9.5-G3 | 9.46 | 2200"])]);
  const web = recs.find((o) => o.n === 101 && o.genset === "XG500");
  assert.deepEqual(web.power, { prime: { kVA: 250, kW: 200 }, standby: { kVA: 275, kW: 220 } });
  assert.equal(spec(web, "weight"), "2100");
  assert.equal(spec(web, "disp"), undefined);
  assert.equal(pdf.length, 1);
});

test("khác tần số, hoặc một bên không ghi tần số: không đụng", () => {
  const a = run([WEB, t(1001, "Datasheet XG500 60Hz", ["| XG500 | 250 | 200 | 280 | 224 | 6LTAA9.5-G3 | 9.46 | 2100"])]);
  assert.equal(a.pdf.length, 0);
  assert.equal(spec(a.recs.find((o) => o.n === 101 && o.genset === "XG500"), "disp"), "9.5");
  const b = run([WEB, t(1001, "Datasheet XG500", ["| XG500 | 250 | 200 | 280 | 224 | 6LTAA9.5-G3 | 9.46 | 2100"])]);
  assert.equal(b.pdf.length, 0);
});

test("cùng số viết khác chữ không là khác; tờ đánh số tràn 20001+ cũng là tờ, trang 10001+ cũng là trang", () => {
  const same = run([WEB, t(1001, "Datasheet XG500 50Hz", ["| XG500 | 250 | 200 | 275 | 220 | 6LTAA9.5-G3 | 9.5L | 2,100"])]);
  // "9.5L" = "9.5"; "2,100" = 2100 (phẩy + đúng ba chữ số là hàng nghìn, Khoa 14/11), "2,1" thì khác.
  assert.equal(same.pdf.length, 0);
  const dec = run([WEB, t(1001, "Datasheet XG500 50Hz", ["| XG500 | 250 | 200 | 275 | 220 | 6LTAA9.5-G3 | 9,46 | 2100"])]);
  assert.deepEqual(dec.pdf.map((x) => x.detail), ['engine 6LTAA9.5-G3 50 Hz disp: web "9.5" ↔ tờ n1001 "9,46"']);
  const big = run([{ ...WEB, n: 10001 }, t(20001, "Datasheet XG500 50Hz", ["| XG500 | 250 | 200 | 280 | 224 | 6LTAA9.5-G3 | 9.46 | 2100"])]);
  assert.equal(big.pdf.length, 3);
  // Tờ 2001+ (Tìm NCC), 3001+ (BĐK)… không phải tờ datasheet cào được: không thắng trang web.
  const find = run([WEB, t(2001, "Datasheet XG500 50Hz", ["| XG500 | 250 | 200 | 280 | 224 | 6LTAA9.5-G3 | 9.46 | 2100"])]);
  assert.equal(find.pdf.length, 0);
});
