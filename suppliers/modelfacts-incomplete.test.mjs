// node --test suppliers/modelfacts-incomplete.test.mjs — NCC `status: "incomplete"` = bot KHÔNG dùng (Khoa 07/12/2026 duyệt đề xuất A
// của soát #1323, nghiem-thu/soat-1323.md nhánh dieu-phoi). Ca 7 / 8 của soát: NCC X (engine_maker, tờ hãng của động cơ) đã nằm trong
// bản chuẩn (git đầy đủ) rồi bị ẩn trên web bằng cách đăng lại `status: "incomplete"`. Trước sửa: modelFacts lặp MỌI NCC nên số của X
// vẫn vào lá phiếu, cả đường cũ lẫn đường bản chuẩn (`inRun` = NCC của facts). Sau sửa: số của X không vào đường nào; NCC đầy đủ y cũ.
import test from "node:test";
import assert from "node:assert/strict";
import { candidates, catalogMd, hintsOf, modelFacts, usableSuppliers } from "./config-bot.mjs";
import * as SE from "./std-engine.mjs";

const C = globalThis.GenbidCatalog;
const HN = "| Model | Prime kVA | Prime kW | Engine | Alternator |";
const sup = (id, rows) => ({ id, country: "CN", confidence: "high", specTables: [{ n: 101, title: "Gensets", header: [HN], rows }] });
// Tờ hãng một model, không tiêu đề cột: modelFacts gắn số xi lanh cho QSK19-G4 (vòng bảng, NCC hãng `MAKER_PART`).
const maker = (status) => ({ id: "x-engine", country: "CN", confidence: "high", role: "engine_maker", ...(status ? { status } : {}),
  specTables: [{ n: 1001, title: "Datasheet: QSK19-G4", header: [], rows: ["| Cylinders | 6 |"] }] });
const gensets = [
  sup("a-power", ["| a-1 | 650 | 520 | QSK19-G4 | S5L1D-H41 |"]),
  sup("b-power", ["| b-1 | 650 | 520 | QSK19-G4 | S5L1D-H41 |"]),
  sup("c-power", ["| c-1 | 650 | 520 | QSK19-G4 | S5L1D-H41 |"]),
];
const free = (text) => ({ ...hintsOf(`Chương V. Yêu cầu kỹ thuật\n${text}`), engineMakes: [], altMakes: [], ctrlMakes: [], ctrlModels: [] });
const key = C.keyOf("QSK19-G4");
const it = (value, ids) => ({ value, unit: null, cond: null, missing: [], suppliers: ids.length, ids });
// Bản chuẩn (dựng từ git, nơi X còn đầy đủ): số xi lanh 6 của X.
const std = SE.indexOf([{ key, fields: { cylinders: [it(6, ["x-engine"])] } }]);
const h = free("Số xi lanh: ≥ 12\n50 Hz");
const run = (list, opts = {}) => candidates(C.build(list), { value: 650, unit: "kVA" }, h, { suppliers: list, ...opts });
const kept = (r) => r.all.map((x) => x.u.supplierId).sort();
const xFacts = (list) => [...modelFacts(C.build(list), list).values()].flat().filter((f) => f.supplierId === "x-engine");

test("usableSuppliers: chỉ bỏ status đúng 'incomplete'; verified / partial / không ghi giữ, cùng danh tính bản ghi", () => {
  const v = { id: "v", status: "verified" }, p = { id: "p", status: "partial" }, n = { id: "n" }, i = { id: "i", status: "incomplete" }, up = { id: "u", status: "Incomplete" };
  const out = usableSuppliers([v, p, n, i, up]);
  assert.deepEqual(out.map((s) => s.id), ["v", "p", "n", "u"]);
  assert.ok(out[0] === v && out[3] === up);
  assert.deepEqual(usableSuppliers(undefined), []);
  const all = [v, p, n];
  assert.equal(usableSuppliers(all), all, "không có incomplete: trả lại chính mảng (normRowsOf nhớ theo danh tính mảng)");
});

// ---------- Ca biên của soát #1330 (nghiem-thu/soat-1330.md) ----------
const y = (status, rows = ["| Cylinders | 6 |"]) => ({ id: "y-engine", country: "CN", confidence: "high", role: "engine_maker", ...(status ? { status } : {}),
  specTables: [{ n: 1001, title: "Datasheet: QSK19-G4", header: [], rows }] });

test("biên: X 'partial' vẫn dùng (đường cũ lẫn bản chuẩn), như 'verified'", () => {
  const list = [...gensets, maker("partial")];
  assert.ok(xFacts(list).some((f) => f.key === "cyl"));
  for (const opts of [{}, { std }]) assert.deepEqual(kept(run(list, opts)), [], JSON.stringify(opts));
});

test("biên: bản chuẩn `ids` lẫn [X incomplete, Y verified] → phiếu của Y vẫn loại dòng", () => {
  const list = [...gensets, maker("incomplete"), y("verified")];
  const both = SE.indexOf([{ key, fields: { cylinders: [it(6, ["x-engine", "y-engine"])] } }]);
  assert.deepEqual(kept(run(list)), [], "đường cũ: fact của Y");
  assert.deepEqual(kept(run(list, { std: both })), [], "bản chuẩn: phiếu của Y (stdVotes lọc theo từng id)");
});

test("biên: NCC tổ máy incomplete không vào candidates (CAT.build và lọc ở candidates)", () => {
  const list = [...gensets.slice(0, 2), { ...gensets[2], status: "incomplete" }];
  const r = candidates(C.build(list), { value: 650, unit: "kVA" }, free("50 Hz"), { suppliers: list });
  assert.ok(!r.all.some((x) => x.u.supplierId === "c-power") && r.all.length === 2);
});

test("S1 (soát #1330): bản chuẩn có dung tích CHỈ từ NCC incomplete → vẫn tính bore × stroke × xi lanh như cờ tắt", () => {
  // Y (verified) ghi 159 × 159 mm, 6 xi lanh → 18,9 L; X (incomplete trên web, còn trong bản chuẩn) ghi 25 L. HSMT "≥ 20 lít".
  const yRows = ["| Cylinders | 6 |", "| Bore x Stroke | 159 x 159 mm |"];
  const xDisp = { ...maker("incomplete"), specTables: [{ n: 1001, title: "Datasheet: QSK19-G4", header: [], rows: ["| Displacement | 25 L |"] }] };
  const hd = free("Dung tích xi lanh ≥ 20 lít\n50 Hz");
  const go = (list, o = {}) => candidates(C.build(list), { value: 650, unit: "kVA" }, hd, { suppliers: list, ...o });
  const stdD = SE.indexOf([{ key, fields: { displacement: [{ ...it(25, ["x-engine"]), unit: "L" }] } }]);
  const list = [...gensets, y("verified", yRows), xDisp];
  const off = go(list);
  assert.deepEqual(kept(off), [], "cờ tắt: 18,9 L < 20 → loại cả 3 dòng");
  assert.ok(off.dropped.filter((d) => d.ruled.includes("disp")).length === 3);
  assert.deepEqual(kept(go(list, { std: stdD })), [], "cờ bật: phiếu X ngoài lượt = không có số → tính bore × stroke như cờ tắt");
  // X verified: số 25 L của X thuộc lượt → giữ (25 ≥ 20), như trước.
  const xOk = { ...xDisp, status: "verified" };
  assert.deepEqual(kept(go([...gensets, y("verified", yRows), xOk], { std: stdD })), ["a-power", "b-power", "c-power"]);
});

test("X đầy đủ: số của tờ hãng vào facts và loại dòng (đường cũ lẫn bản chuẩn) — y như trước sửa", () => {
  const list = [...gensets, maker("verified")];
  assert.ok(xFacts(list).some((f) => f.key === "cyl"), "fact xi lanh của X");
  for (const opts of [{}, { std }]) {
    const r = run(list, opts);
    assert.deepEqual(kept(r), [], JSON.stringify(opts));
    assert.ok(r.dropped.filter((d) => d.ruled.includes("cyl")).length === 3);
  }
});

test("ca 7 / 8: X đã trong bản chuẩn rồi bị incomplete trên web → số của X không vào đường cũ lẫn bản chuẩn", () => {
  const list = [...gensets, maker("incomplete")];
  assert.deepEqual(xFacts(list), [], "modelFacts bỏ X");
  // Đường cũ (cờ tắt / std null): không còn số nào → giữ cả 3 dòng.
  assert.deepEqual(kept(run(list)), ["a-power", "b-power", "c-power"]);
  // Bản chuẩn còn số + ids của X (git đầy đủ): X không thuộc lượt (`inRun`) → không bỏ phiếu → giữ, y như khi không có X.
  assert.deepEqual(kept(run(list, { std })), ["a-power", "b-power", "c-power"]);
  const none = (r) => JSON.stringify({ all: r.all.map((x) => [x.u.supplierId, x.score, x.why]), dropped: r.dropped.map((d) => [d.u.supplierId, d.ruled]) });
  assert.equal(none(run(list, { std })), none(run(gensets, { std })), "X incomplete = không có X");
  assert.equal(none(run(list)), none(run(gensets)));
  // Truyền facts dựng sẵn (prep) cũng vậy: modelFacts lọc ở đầu vào.
  assert.equal(none(run(list, { std, facts: modelFacts(C.build(list), list) })), none(run(gensets, { std })));
});

test("catalogMd: NCC incomplete không vào fact / mục NCC của catalog.md", () => {
  const list = [...gensets, maker("incomplete")];
  const md = catalogMd(C.build(list), { value: 650, unit: "kVA" }, free("50 Hz"), { suppliers: list }).md;
  assert.ok(!md.includes("x-engine"), "catalog.md không nhắc X");
  const md2 = catalogMd(C.build([...gensets, maker("verified")]), { value: 650, unit: "kVA" }, free("50 Hz"), { suppliers: [...gensets, maker("verified")] }).md;
  assert.ok(md2.includes("x-engine"), "X đầy đủ thì có (ca đối chứng)");
});

