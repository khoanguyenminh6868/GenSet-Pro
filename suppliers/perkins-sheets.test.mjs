// Tờ perkins.com (87 PDF, Khoa duyệt 14/12/2026): bảng theo từng mã do perkins-sheets.mjs sinh từ chữ tờ, đúng cột / khối của mã.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { GROUP, SKIP, powerRows, constants, strayFigures, govRows } from "./perkins-sheets.mjs";
import { modelFacts, makerOneHz } from "./config-bot.mjs";

const CAT = globalThis.GenbidCatalog;
const cn = JSON.parse(fs.readFileSync(new URL("./cn/perkins.json", import.meta.url), "utf8"));
const src = (n) => fs.readFileSync(new URL(`./sources/perkins/${n}.md`, import.meta.url), "utf8");
const own = cn.specTables.filter((t) => / — Perkins$/.test(t.title));
const rowsOf = (m, n = null) => own.filter((t) => t.title === `Datasheet: ${m} — Perkins` && (n == null || t.n === n)).flatMap((t) => t.rows);
const compr = (m) => [...new Set(rowsOf(m).filter((r) => /^\| Compression/.test(r)).map((r) => r.split(" | ")[1]))];

test("tỉ số nén theo từng mã (soát mắt trên PDF 14/12/2026)", () => {
  const want = { "12.8:1": ["4012-46TAG0A", "4012-46TAG1A", "4012-46TAG2A", "4012-46TAG3A", "4012-46TWG2A", "4012-46TWG3A", "4012-46TWG4A", "4008-30TAG1", "4008-30TAG2", "4008-30TAG3", "5008C-E30TAG4"],
    "14.5:1": ["2806A-E18TAG1A", "2806A-E18TAG2", "2806A-E18TAG3", "2806C-E18TAG1A", "2806C-E18TAG3"], "14:1": ["2806A-E18TTAG4", "2806A-E18TTAG5", "2806A-E18TTAG6", "2806A-E18TTAG7"],
    "14.0:1": ["2806C-E18TTAG6", "2806C-E18TTAG7"], "18.2:1": ["1106A-70TG1", "1106A-70TAG2", "1104C-44TAG2"], "16:1": ["1106A-70TAG3", "1106A-70TAG4"], "19.25:1": ["1103A-33G"], "17.25:1": ["1103A-33TG1", "1103A-33TG2"] };
  for (const [v, ms] of Object.entries(want)) for (const m of ms) assert.deepEqual(compr(m), [v], m);
  for (const t of cn.specTables.filter((x) => x.n === 1046 && /— Perkins/.test(x.title))) assert.ok(t.rows.includes("| Compression ratio | 13:1"), t.title);
  assert.ok(cn.specTables.some((t) => t.n === 1069 && t.rows.some((r) => /^\| Compression ratio \| 16:1/.test(r))));
});

test("mỗi bảng: tiêu đề đúng một mã, mã đó in trong tờ, mọi dòng có trong mục 'Theo từng mã' của nguồn", () => {
  assert.equal(new Set(own.map((t) => t.n)).size, 87);
  for (const t of own) {
    const m = t.title.match(/^Datasheet: (\S+) — Perkins$/)[1], s = src(t.n);
    assert.ok(cn.sources.some((x) => x.n === t.n && /scene7\.com|emc\.perkins\.com/.test(x.url)), `${t.n}`);
    const at = s.indexOf(`### ${m}\n`);
    assert.ok(at > 0, `${t.n} ${m}`);
    const part = s.slice(at).split(/\n#{2,3} /)[0];
    // Câu lớp ổn tần ISO 8528-5 (govRows, lop-g-con-sot 16/12/2026) không viết lại nên không ở mục "Theo từng mã": đúng đoạn govRows của chữ tờ.
    const gov = govRows(s.replace(/\n## Theo từng mã [^\n]*\n[\s\S]*?(?=\n## Chữ đầy đủ|$)/, "")).map((g) => g.row);
    for (const r of t.rows) assert.ok(part.includes(r) || (gov.includes(r) && CAT.govClassOf(r)), `${t.n} ${m}: ${r}`);
  }
});

test("câu lớp ổn tần: chỉ tờ một mã, đúng đoạn nguyên văn của chữ tờ, lớp đúng chữ", () => {
  const got = own.flatMap((t) => t.rows.filter((r) => CAT.govClassOf(r)).map((r) => `${t.n} ${t.title.slice(11, -10)} ${CAT.govClassOf(r).value}`));
  assert.deepEqual(got, ["1014 2506C-E15TAG1 G3", "1015 2506C-E15TAG3 G3", "1087 2506C-E15TAG2 G3", "1088 2506C-E15TAG4 G3", "1093 4006-23TAG2A G2", "1094 4006-23TAG2A G2", "1095 4006-23TAG3A G2", "1096 4006-23TAG3A G2", "1097 4006-23TAG4 G2"]);
  for (const t of own.filter((x) => x.rows.some((r) => CAT.govClassOf(r)))) assert.equal(own.filter((x) => x.n === t.n).length, 1, `${t.n} tờ một mã`);
  // Tờ đã có câu ở bảng cũ cùng mã (n1045 2506A-E15TAG1…) không lặp ở bảng "— Perkins".
  assert.ok(!own.some((t) => t.n === 1045 && t.rows.some((r) => CAT.govClassOf(r))));
  const g = govRows("l\t\u0007Governing to ISO 8528-5 class G3 with isochronous capability\nl\tGoverning to ISO 8528-5 class G3 with isochronous capability\n| l Digital governing to ISO 8528-5 | Class G2 with\n| ISO 8528-5 G2 performance. The 2806J provides | size");
  assert.deepEqual(g.map((x) => [x.row, x.gov]), [["Governing to ISO 8528-5 class G3 with isochronous capability", "G3"], ["| l Digital governing to ISO 8528-5 | Class G2 with", "G2"]]);
});

test("biến thể không in trên tờ không có bảng", () => {
  for (const t of own) assert.ok(!/TRG3X|TRS|★|15G ?L/.test(t.title), t.title);
});

test("công suất net theo đúng khối mã + tốc độ", () => {
  const has = (m, r) => assert.ok(rowsOf(m).includes(r), `${m}: ${r}`);
  has("4012-46TAG3A", "| Net engine standby power, kWm, 1500 rpm | 1583 kWm / 1500 rpm");
  has("4012-46TWG3A", "| Net engine prime power, kWm, 1500 rpm | 1149 kWm / 1500 rpm");
  has("2806A-E18TTAG5", "| Net engine standby power, kWm, 1500 rpm | 716 kWm / 1500 rpm");
  has("5008A-E30TAG2", "| Net engine prime power, kW, 1500 rpm | 860 kW / 1500 rpm"); // nhãn mã bị dấu chìm đẩy dòng, soát mắt
  has("1106A-70TAG2", "| Net engine prime power, kW, 1800 rpm | 147 kW / 1800 rpm"); // bản Non-Switchable
  assert.ok(!rowsOf("1106A-70TAG2").some((r) => r.includes("145 kW")), "bản Switchable không vào");
  assert.ok(!own.some((t) => /5008C/.test(t.title) && t.rows.some((r) => /prime power, /.test(r))), "DCP không phải prime");
});

test("ô tờ in sai (SKIP) không vào bảng", () => {
  assert.equal(SKIP.length, 1);
  assert.ok(!rowsOf("4012-46TAG2A").some((r) => /standby power, kWm, 1500/.test(r)));
  assert.ok(src(1022).includes("1359 (1870)"), "chữ tờ vẫn giữ");
});

test("bộ đọc: ô tách cột không khai thì không gán; số lạ bị bắt", () => {
  const raw = "Specification\nCompression ratio            14.5:1            14:1\nDisplacement, litres (in3)        18.1 (1104)\n";
  assert.equal(constants(raw).compr[0].cells.length, 2);
  assert.deepEqual(strayFigures({ row: "| Compression ratio | 13:1", from: "Compression ratio 14.5:1 14:1" }), ["13"]);
  const [r] = powerRows("             1500     Prime/DCP     1339 (1796)   1267 (1700)   1505  1204   202  199  202  205");
  assert.deepEqual([r.gross, r.net, r.kVA, r.kWe], [1339, 1267, 1505, 1204]);
  for (const g of Object.values(GROUP)) for (const ms of Object.values(g.split || {}).flatMap((s) => Object.values(s))) for (const m of ms) assert.ok((g.models || g.blocks.map((b) => b[0])).includes(m), m);
});

test("modelFacts: tờ đúng một mã là tờ hãng (sheet) của mã đó", () => {
  const ncc = { id: "x", role: "genset_oem", sources: [{ n: 101, url: "https://x" }], specTables: [{ n: 101, title: "Perkins diesel generator", header: ["| Genset | Prime kVA | Prime kW | Engine Model | Compression ratio"],
    rows: ["| X1650 | 1500 | 1200 | 4012-46TAG2A | 13.6:1", "| X1250 | 1125 | 900 | 4008-30TAG3 | 13:1"] }] };
  const cat = CAT.build([ncc, cn]), f = modelFacts(cat, [ncc, cn]);
  for (const m of ["4012-46TAG2A", "4008-30TAG3"]) {
    const x = (f.get(`engine:${CAT.keyOf(m)}`) || []).filter((y) => y.key === "compr" && y.sheet);
    assert.deepEqual([...new Set(x.map((y) => y.value))], ["12.8:1"], m);
  }
});

test("modelFacts: dòng y hệt ở bảng chung cả họ không làm mất cờ tờ hãng của bảng riêng", () => {
  const C = globalThis.GenbidCatalog, sup = [cn, { id: "x", name: "X", role: "genset_oem", sources: [{ n: 101, url: "https://x" }], specTables: [{ n: 101, title: "Perkins diesel generator", header: ["| Genset | Prime kVA | Prime kW | Engine Model | Compression ratio"],
    rows: ["| X2250 | 2250 | 1800 | 4016-61TRG3 | 13.6:1", "| X150 | 150 | 120 | 1106D-E70TAG3 | 17:1"] }] }];
  const facts = modelFacts(C.build(sup), sup);
  for (const [k, v] of [["401661TRG3", "13:1"], ["1106DE70TAG3", "16.8:1"]]) {
    const own = (facts.get(`engine:${k}`) || []).filter((f) => f.supplierId === "perkins" && f.key === "compr");
    assert.deepEqual(own.map((f) => [f.value, !!f.sheet]), [[v, true]], k);
  }
});
test("2206D-E13TAG3 có tờ cả hai tốc độ: không còn 'chỉ một tần số'", () => {
  assert.equal(makerOneHz({ key: "2206DE13TAG3" }), null);
  assert.ok(rowsOf("2206D-E13TAG3").some((r) => /1500 rpm/.test(r)) && rowsOf("2206D-E13TAG3").some((r) => /1800 rpm/.test(r)));
});
