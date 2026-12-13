// node --test suppliers/*.test.mjs — buoc-3-cgm-fpt (Khoa 25/11/2026 "đọc các ô đó"): cgm-italia n101 ghi ô động cơ "hãng + mã có
// dấu cách" ("FPT N45 SM3", "KOHLER KDI 2504M", "REHLKO KSD 1403TCA"); từ #1244 ô vỏ máy (B100…) không còn là động cơ nên 28 dòng
// có model tổ máy không có bản ghi động cơ. Đọc theo danh sách TƯỜNG MINH SHELL_ENGINE_CELLS (NCC + n + dòng tiêu đề đầu + chữ ô),
// không nới isCode. Mọi ca lấy dòng thật trong suppliers/cn/cgm-italia.json.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import "../web/catalog.js";

const C = globalThis.GenbidCatalog;
const CGM = JSON.parse(fs.readFileSync(new URL("./cn/cgm-italia.json", import.meta.url), "utf8"));
const engines = (s, notes = []) => C.fromSupplier(s, notes).filter((r) => r.kind === "engine");

// genset → [ô nguyên văn, model, khoá, hãng]
const WANT = [
  ["80F", "FPT N45 SM3", "N45 SM3", "N45SM3", "FPT"], ["100F", "FPT N45 TM2A", "N45 TM2A", "N45TM2A", "FPT"], ["120F", "FPT N45T M3", "N45T M3", "N45TM3", "FPT"],
  ["e60F", "FPT N45 SM1F", "N45 SM1F", "N45SM1F", "FPT"], ["130F", "FPT N67 SM1", "N67 SM1", "N67SM1", "FPT"], ["150F", "FPT N67 TM4", "N67 TM4", "N67TM4", "FPT"],
  ["170F", "FPT NEF N67TM4", "N67TM4", "N67TM4", "FPT"], ["200F", "FPT NEF N67TM7", "N67TM7", "N67TM7", "FPT"], ["250F", "FPT NEF N67TE8P", "N67TE8P", "N67TE8P", "FPT"],
  ["e150F", "FPT NEF N67TE1PV", "N67TE1PV", "N67TE1PV", "FPT"], ["e200F", "FPT NEF N67TE3PV", "N67TE3PV", "N67TE3PV", "FPT"],
  ["v150F", "FPT NEF N67TEVP06.00", "N67TEVP06.00", "N67TEVP0600", "FPT"], ["v200F", "FPT NEF N67 TEVP05.00", "N67 TEVP05.00", "N67TEVP0500", "FPT"],
  ["300F", "FPT CURSOR87 TE4", "CURSOR87 TE4", "CURSOR87TE4", "FPT"], ["350F", "FPT CURSOR13 TE2A", "CURSOR13 TE2A", "CURSOR13TE2A", "FPT"],
  ["400F", "FPT CURSOR13 TE3A", "CURSOR13 TE3A", "CURSOR13TE3A", "FPT"], ["e250F", "FPT CURSOR87 TE3F", "CURSOR87 TE3F", "CURSOR87TE3F", "FPT"],
  ["e300F", "FPT CURSOR87 TE1PV", "CURSOR87 TE1PV", "CURSOR87TE1PV", "FPT"], ["450F", "FPT CURSOR13 TE6W", "CURSOR13 TE6W", "CURSOR13TE6W", "FPT"],
  ["500F", "FPT CURSOR13 TE7W", "CURSOR13 TE7W", "CURSOR13TE7W", "FPT"], ["e400F", "FPT CURSOR13 TE2F", "CURSOR13 TE2F", "CURSOR13TE2F", "FPT"],
  ["600F", "FPT CURSOR16 TE1W", "CURSOR16 TE1W", "CURSOR16TE1W", "FPT"],
  ["e25KH", "KOHLER KDI 2504M", "KDI 2504M", "KDI2504M", "Kohler"], ["v33KH", "KOHLER KDI 1903TCR", "KDI 1903TCR", "KDI1903TCR", "Kohler"],
  ["v45KH", "KOHLER KDI 2504TCR", "KDI 2504TCR", "KDI2504TCR", "Kohler"], ["v20R", "REHLKO KSD 1403TCA", "KSD 1403TCA", "KSD1403TCA", "Kohler"],
  ["410DS", "P158LE", "P158LE", "P158LE", null],
];

test("cgm-italia n101: 27 ô động cơ trong danh sách thành bản ghi động cơ của đúng dòng, model / khoá / hãng theo chữ ô", () => {
  const notes = [], e = engines(CGM, notes).filter((r) => r.n === 101);
  for (const [genset, cell, model, key, make] of WANT) {
    const r = e.filter((x) => x.genset === genset);
    assert.equal(r.length, 1, genset);
    assert.equal(r[0].line.split("|")[7].trim(), cell, genset); // ô động cơ nguyên văn của chính dòng
    assert.equal(r[0].model, model, genset);
    assert.equal(C.keyOf(r[0].model), key, genset);
    assert.deepEqual(r[0].makes, make ? [{ name: make, via: "dòng bảng" }] : [], genset);
    assert.equal(r[0].other, null);
    // không còn note "vỏ máy" cho dòng đã đọc
    assert.ok(!notes.some((x) => x.table === r[0].table && x.row === r[0].row && /vỏ máy/.test(x.reason)), genset);
  }
  // 200F: công suất PRP / STYB và số đọc từ ô động cơ như dòng thường của bảng ("403A-11G": weight + dB(A))
  const f200 = e.find((x) => x.genset === "200F");
  assert.deepEqual(f200.power, { prime: { kVA: 200, kW: 160 }, standby: { kVA: 220, kW: 176 } });
  assert.deepEqual(f200.specs.map((x) => [x.key, x.value]), [["weight", "1720"], ["noise", "69"]]);
  const p10 = e.find((x) => x.model === "403A-11G");
  assert.deepEqual(p10.specs.map((x) => x.key), ["weight", "noise"]);
});

test("cgm-italia n101: 1140CU (ô động cơ trống) vẫn không có bản ghi, giữ note vỏ máy", () => {
  const notes = [], e = engines(CGM, notes);
  // Chỉ dòng web n101: catalog 2026 (n5001, catalog-cgm.mjs) ghi động cơ KTA38-G9 cho 1140CU ở bản ghi riêng.
  assert.ok(!e.some((x) => x.genset === "1140CU" && x.n === 101));
  assert.ok(e.some((x) => x.genset === "1140CU" && x.n === 5001 && x.model === "KTA38-G9"));
  const t = CGM.specTables.findIndex((x) => x.n === 101 && x.rows.some((l) => l.startsWith("| 1140CU |")));
  const ri = CGM.specTables[t].rows.findIndex((l) => l.startsWith("| 1140CU |"));
  assert.ok(notes.some((x) => x.table === t && x.row === ri && /vỏ máy/.test(x.reason)));
});

test("không thành luật: ô khác danh sách, NCC khác, tiêu đề đổi, n khác thì không đọc", () => {
  const t = CGM.specTables.find((x) => x.n === 101 && x.rows.some((l) => l.includes("FPT N45 SM3")));
  const row = t.rows.find((l) => l.includes("FPT N45 SM3"));
  const one = (rows, extra = {}) => ({ ...CGM, specTables: [{ ...t, rows, ...extra }] });
  // ô viết khác một ký tự (không có trong danh sách): như main, không bản ghi động cơ, note vỏ máy
  const notes = [];
  assert.deepEqual(engines(one([row.replace("FPT N45 SM3", "FPT N45 SM9")]), notes), []);
  assert.ok(notes.some((x) => /vỏ máy/.test(x.reason)));
  // NCC khác ghi y chữ ô: không đọc theo danh sách (không có SHELL_CELLS → mã vỏ máy B100 đọc như trước, không phải N45 SM3)
  assert.ok(!engines({ ...one([row]), id: "green-power-generators" }).some((x) => x.model === "N45 SM3"));
  // tiêu đề đầu đổi chữ: không đọc
  assert.deepEqual(engines(one([row], { header: [t.header[0].replace("Engine", "Motor"), ...t.header.slice(1)] })), []);
  // nguồn n1001 (PDF) không trong danh sách
  assert.deepEqual(engines(one([row], { n: 1001 })), []);
});

test("mọi ô của danh sách có trong cn/ (nguồn cào lại đổi chữ thì test báo)", () => {
  const cells = new Set(CGM.specTables.filter((t) => t.n === 101).flatMap((t) => t.rows.map((l) => (l.split("|")[7] || "").trim())));
  for (const [, cell] of WANT) assert.ok(cells.has(cell), cell);
});

test("bí danh hãng Rehlko → Kohler (Khoa 30/11/2026): chữ nguồn giữ nguyên, hãng là Kohler; không gộp hãng khác", () => {
  const brands = (t) => C.ENGINE_BRANDS.filter(([re]) => re.test(t)).map(([, n]) => n);
  assert.deepEqual(brands("REHLKO KSD 1403TCA"), ["Kohler"]);
  assert.deepEqual(brands("Rehlko D440"), ["Kohler"]);
  assert.deepEqual(brands("KOHLER KDI 2504M"), ["Kohler"]);
  assert.deepEqual(brands("Rehlkos"), []); // cả từ
  const r = engines(CGM).find((x) => x.genset === "v20R");
  assert.ok(r.line.includes("REHLKO KSD 1403TCA")); // dòng nguồn nguyên văn
  assert.deepEqual(r.makes, [{ name: "Kohler", via: "dòng bảng" }]);
});
