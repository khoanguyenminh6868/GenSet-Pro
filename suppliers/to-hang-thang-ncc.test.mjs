// node --test suppliers/to-hang-thang-ncc.test.mjs — Bước chọn ứng viên (candidates): tờ chính hãng ĐÚNG MÃ thắng số NCC khác ở tỉ số nén
// và dung tích (Khoa 14/12/2026 cho Perkins; luật chung "đúng một tờ hãng đúng mã thì theo tờ hãng, trừ khi nguồn khác là NCC của chính
// dòng"; soát #1696: 1104D-44TG2 tờ perkins.com 18,2 ↔ hai NCC 19,3 từng mở oan 33 dòng ở gói 16 / 17 / 17,3:1). Luật một bản ở
// web/spec-std.js `sheetKeep`; chênh chỉ do làm tròn (4,41 ↔ 4,4) so như cũ (roundCompat), không dung sai mới; nhiều tờ khác số: như cũ.
import test from "node:test";
import assert from "node:assert/strict";
import { candidates, hintsOf } from "./config-bot.mjs";
import * as SE from "./std-engine.mjs";

const C = globalThis.GenbidCatalog, STD = globalThis.GenbidSpecStd;
const ENG = "1104D-44TG2", KEY = C.keyOf(ENG);
const H = "| Model | Prime kVA | Prime kW | Engine | Alternator | Compression ratio | Displacement (L) |";
const sup = (id, rows) => ({ id, country: "CN", confidence: "high", specTables: [{ n: 101, title: "Gensets", header: [H], rows }] });
const row = (m, compr = "", disp = "") => `| ${m} | 75 | 60 | Perkins ${ENG} | S5L1D-H41 | ${compr} | ${disp} |`;
const maker = (lines, n = 1006) => ({ id: "perkins", role: "engine_maker", names: { en: "Perkins" }, country: "GB", confidence: "high",
  specTables: [{ n, title: `Datasheet: ${ENG}`, header: [], rows: lines }] });
const free = (text) => ({ ...hintsOf(`Chương V. Yêu cầu kỹ thuật\n${text}`), engineMakes: [], altMakes: [], ctrlMakes: [], ctrlModels: [] });
const run = (list, text, opts = {}) => candidates(C.build(list), { value: 75, unit: "kVA" }, free(text), { suppliers: list, ...opts });
const kept = (r) => r.all.map((x) => x.u.supplierId).sort();
const out = (r, k) => r.dropped.filter((d) => d.ruled.includes(k)).map((d) => d.u.supplierId).sort();

// Tờ hãng 18,2 / 4,41 L; hai NCC ghi 19,3 / 4,4 (khác tờ ở nén, chỉ khác làm tròn ở dung tích); một NCC không ghi số.
const sheet = maker(["| Compression ratio | 18.2:1", "| Displacement | 4.41 litres", "| Number of cylinders | 4"]);
const base = [sup("ncc-a", [row("a-1", "19.3:1", "4.4")]), sup("ncc-b", [row("b-1", "19.3:1", "4.4")]), sup("ncc-c", [row("c-1")])];

test("sheetKeep: bỏ phiếu NCC khác trái tờ (kể cả null), giữ phiếu khớp tờ đến độ làm tròn và phiếu của chính NCC", () => {
  const f = (s, sheet = false) => ({ supplierId: s, sheet });
  const all = [[f("perkins", true), 18.2], [f("a"), 19.3], [f("b"), null], [f("c"), 18.2], [f("own"), 19.3]];
  const r = STD.sheetKeep(all, ([g]) => g.sheet, (g) => g.supplierId === "own");
  assert.deepEqual(r.all.map(([g]) => g.supplierId), ["perkins", "c", "own"]);
  assert.equal(r.split, true);
  assert.equal(r.dropped, 2);
  assert.equal(STD.sheetKeep([[f("a"), 19.3]], ([g]) => g.sheet, () => false), null, "không tờ");
  assert.equal(STD.sheetKeep([[f("p", true), 18.2], [f("q", true), 19.3]], ([g]) => g.sheet, () => false), null, "hai tờ khác số");
  assert.equal(STD.sheetKeep([[f("p", true), null]], ([g]) => g.sheet, () => false), null, "tờ không đọc ra số");
  const d = STD.sheetKeep([[f("p", true), 4.41], [f("a"), 4.4]], ([g]) => g.sheet, () => false);
  assert.equal(d.all.length, 2, "4,4 ↔ 4,41 chỉ khác làm tròn: giữ");
  assert.equal(d.split, false);
  assert.equal(STD.comprOffOf([18.2, 19.3], 17, true), true, "split: không số nào khớp → loại");
  assert.equal(STD.comprOffOf([18.2, 19.3], 19.3, true), false);
  assert.equal(STD.comprOffOf([18.2, 19.3], 17), false, "không split: mâu thuẫn → giữ (luật 21/11 cũ)");
});

test("ca soát #1696: HSMT 16 / 17 / 17,3:1 — tờ 18,2 thắng 19,3 của NCC khác → loại mọi dòng (trước đó mở oan)", () => {
  for (const t of ["Tỷ số nén: 16.0:1", "Tỷ số nén: 17:1", "Tỷ số nén: 17,3:1"]) {
    const r = run([sheet, ...base], t);
    assert.deepEqual(kept(r), [], t);
    assert.deepEqual(out(r, "compr"), ["ncc-a", "ncc-b", "ncc-c"], t);
    assert.match(r.dropped.find((d) => d.u.supplierId === "ncc-c").why.join(" | "), /tỉ số nén 18\.2:1, HSMT ghi .*theo tờ hãng đúng mã/, t);
  }
  // Không có tờ: hai số NCC đều 19,3 → loại như cũ (main trước PR), lý do không nhắc tờ hãng.
  const r0 = run(base, "Tỷ số nén: 17:1");
  assert.deepEqual(kept(r0), []);
  assert.ok(!r0.dropped.some((d) => d.why.join(" ").includes("theo tờ hãng")));
});

test("HSMT 18,2:1 (IB2400562787#0): tờ khớp → giữ mọi dòng, kể cả dòng NCC ghi 19,3", () => {
  assert.deepEqual(kept(run([sheet, ...base], "Tỷ số nén: 18.2:1")), ["ncc-a", "ncc-b", "ncc-c"]);
});

test("HSMT 18,0:1 (IB2300089882#0): theo cách so có sẵn 18,2 ≠ 18 (roundCompat lệch 1,1 %) → loại; không dung sai mới", () => {
  assert.equal(STD.roundCompat(18.2, 18), false);
  assert.deepEqual(kept(run([sheet, ...base], "Tỷ số nén: 18.0:1")), []);
});

test("ca ngược: số của CHÍNH NCC của dòng trái tờ và khớp HSMT → dòng đó ở lại; dòng NCC khác (không tự ghi) theo tờ → loại", () => {
  const r = run([sheet, ...base], "Tỷ số nén: 19,3:1");
  assert.deepEqual(kept(r), ["ncc-a", "ncc-b"]);
  assert.deepEqual(out(r, "compr"), ["ncc-c"]);
  // Cả tờ lẫn số của chính dòng khác HSMT → loại (không còn "mâu thuẫn → giữ"); lý do nói rõ.
  const r17 = run([sheet, ...base], "Tỷ số nén: 17:1");
  assert.deepEqual(out(r17, "compr"), ["ncc-a", "ncc-b", "ncc-c"]);
  assert.match(r17.dropped.find((d) => d.u.supplierId === "ncc-a").why.join(" | "), /tỉ số nén 18\.2:1 \/ 19\.3:1, HSMT ghi 17:1 \(theo tờ hãng đúng mã, số NCC khác trái tờ không tính, ncc-a ghi khác tờ: tờ lẫn số của ncc-a đều khác HSMT\)/);
  // Chỉ chính NCC trái tờ (không NCC khác): lý do vẫn nói (lees-power TAD1344GE-B 18,5 ↔ tờ Volvo Penta 18,1, HSMT 16,5:1).
  const solo = run([sheet, sup("ncc-a", [row("a-1", "19.3:1")])], "Tỷ số nén: 17:1");
  assert.match(solo.dropped[0].why.join(" | "), /\(theo tờ hãng đúng mã, ncc-a ghi khác tờ: tờ lẫn số của ncc-a đều khác HSMT\)/);
});

test("không tờ hãng / nhiều tờ hãng khác số: giữ cách cũ (mâu thuẫn → giữ dòng)", () => {
  const mixed = [sup("ncc-a", [row("a-1", "19.3:1")]), sup("ncc-b", [row("b-1", "18.2:1")]), sup("ncc-c", [row("c-1")])];
  assert.deepEqual(kept(run(mixed, "Tỷ số nén: 17:1")), ["ncc-a", "ncc-b", "ncc-c"], "không tờ: hai NCC khác số → giữ");
  const two = { ...sheet, specTables: [...sheet.specTables, { n: 1007, title: `Datasheet: ${ENG}`, header: [], rows: ["| Compression ratio | 19.3:1"] }] };
  assert.deepEqual(kept(run([two, ...base], "Tỷ số nén: 17:1")), ["ncc-a", "ncc-b", "ncc-c"], "hai tờ 18,2 / 19,3 → giữ");
});

test("dung tích: chênh làm tròn (4,41 ↔ 4,4) so như cũ; NCC khác trái tờ không giữ dòng; chính NCC trái tờ giữ dòng của nó", () => {
  assert.deepEqual(kept(run([sheet, ...base], "Dung tích xi lanh ≥ 4,41 lít")), ["ncc-a", "ncc-b", "ncc-c"], "4,4 cùng nhóm làm tròn với 4,41");
  assert.deepEqual(out(run([sheet, ...base], "Dung tích xi lanh ≥ 4,5 lít"), "disp"), ["ncc-a", "ncc-b", "ncc-c"]);
  const big = [sup("ncc-a", [row("a-1", "", "4.8")]), sup("ncc-b", [row("b-1", "", "4.8")]), sup("ncc-c", [row("c-1")])];
  // Không tờ: mọi số 4,8 ≥ 4,5 → giữ cả; có tờ 4,41: ncc-c theo tờ → loại, ncc-a / ncc-b có số của chính mình 4,8 → giữ.
  assert.deepEqual(kept(run(big, "Dung tích xi lanh ≥ 4,5 lít")), ["ncc-a", "ncc-b", "ncc-c"]);
  const r = run([sheet, ...big], "Dung tích xi lanh ≥ 4,5 lít");
  assert.deepEqual(kept(r), ["ncc-a", "ncc-b"]);
  assert.match(r.dropped.find((d) => d.u.supplierId === "ncc-c").why.join(" | "), /dung tích 4\.41 L < 4\.5 L .*theo tờ hãng đúng mã/);
  // Số đông dung tích (Khoa 19/11/2026) vẫn quyết trước: tờ 4,41 + ba NCC 4,4 (một nhóm làm tròn, 4 phiếu) thắng số sai 12,6 của
  // chính NCC (liangzi-yangzhou "126" cho 1104C-44TAG2, đo 14/12/2026) → dòng đó vẫn loại ở "≥ 4,5 lít".
  const odd = [sheet, ...base, sup("ncc-d", [row("d-1", "", "4.4")]), sup("ncc-x", [row("x-1", "", "12.6")])];
  assert.deepEqual(out(run(odd, "Dung tích xi lanh ≥ 4,5 lít"), "disp"), ["ncc-a", "ncc-b", "ncc-c", "ncc-d", "ncc-x"]);
  // Trần dung tích: tờ 4,41 ≤ 4,42 khớp HSMT → mọi dòng ở lại (luật "tờ HOẶC số của chính dòng khớp"); không tờ thì 4,8 × 2 NCC
  // > 4,42 → loại cả (như cũ).
  assert.deepEqual(kept(run([sheet, ...big], "Dung tích xi lanh ≤ 4,42 lít")), ["ncc-a", "ncc-b", "ncc-c"]);
  assert.deepEqual(out(run(big, "Dung tích xi lanh ≤ 4,42 lít"), "maxDisp"), ["ncc-a", "ncc-b", "ncc-c"]);
  // Tờ 4,41 > trần 4,3 và chính NCC ghi 4,8: cả hai khác HSMT → loại mọi dòng.
  assert.deepEqual(out(run([sheet, ...big], "Dung tích xi lanh ≤ 4,3 lít"), "maxDisp"), ["ncc-a", "ncc-b", "ncc-c"]);
});

test("đường bản chuẩn (cờ BẬT): cùng luật, phiếu tờ = phiếu của NCC có tờ mà số khớp tờ", () => {
  const it = (value, ids, extra = {}) => ({ value, unit: null, cond: null, missing: [], suppliers: ids.length, ids, ...extra });
  const std = SE.indexOf([{ key: KEY, fields: { compression: [it(19.3, ["ncc-a", "ncc-b"]), it(18.2, ["perkins"], { maker: true })], displacement: [it(4.4, ["ncc-a", "ncc-b"], { unit: "L" }), it(4.41, ["perkins"], { unit: "L", maker: true })] } }]);
  const list = [sheet, ...base];
  const r = run(list, "Tỷ số nén: 17:1", { std });
  assert.deepEqual(kept(r), []);
  assert.match(r.dropped.find((d) => d.u.supplierId === "ncc-c").why.join(" | "), /tỉ số nén 18\.2 \(bản chuẩn\), HSMT ghi 17:1 \(theo tờ hãng đúng mã/);
  assert.deepEqual(kept(run(list, "Tỷ số nén: 18.2:1", { std })), ["ncc-a", "ncc-b", "ncc-c"]);
  assert.deepEqual(kept(run(list, "Tỷ số nén: 19,3:1", { std })), ["ncc-a", "ncc-b"]);
  assert.deepEqual(kept(run(list, "Dung tích xi lanh ≥ 4,41 lít", { std })), ["ncc-a", "ncc-b", "ncc-c"]);
  // NCC "perkins" ghi 18,2 ở bảng thường (không phải tờ hãng, không fact `sheet`): như cũ, mâu thuẫn → giữ.
  const plain = [sup("perkins", [row("p-1", "18.2:1")]), ...base];
  assert.deepEqual(kept(run(plain, "Tỷ số nén: 17:1", { std })), ["ncc-a", "ncc-b", "ncc-c", "perkins"]);
});
