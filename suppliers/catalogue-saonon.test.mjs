// node --test suppliers/catalogue-saonon.test.mjs — saonon (catalogue-tiep, 16/12/2026): 8 tờ series 2019 tiếng Anh (n5001–5008) đọc từ
// chữ đã lưu bằng mục `sections` của catalog-text.mjs (`keep`, `side`, `drop`); bản tiếng Trung / Nga dùng để soát chéo, cột nước làm mát
// không ghi (các bản in khác số), bảng 2023 n2001–2078: xem catalogue-saonon-2023.test.mjs (75 bảng thay bằng n5009); catalogue-tiep-3 a: dòng tách ghép bằng `joins`.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
for (const f of ["conversions.js", "catalog.js"]) await import(pathToFileURL(path.join(ROOT, "..", "web", f)).href);
const C = globalThis.GenbidCatalog;
const { CATALOG_TEXT, readCatalog } = await import("./catalog-text.mjs");
const S = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "saonon.json"), "utf8"));
const N = [5001, 5002, 5003, 5004, 5005, 5006, 5007, 5008];
const FILES = Object.fromEntries(CATALOG_TEXT.saonon.map((x, i) => [N[i], x]));
const pdfText = (n) => fs.readFileSync(path.join(ROOT, "sources", "saonon", `${n}.md`), "utf8").split("\n--- Toàn bộ chữ của PDF ---\n")[1];
const read = (n) => readCatalog(FILES[n], pdfText(n), `Catalog ${FILES[n].file}`);
const recs = C.fromSupplier(S);

test("saonon: bảng lưu = bộ đọc đọc lại chữ PDF đã lưu; bảng 2023 còn nguyên", () => {
  for (const n of N) {
    const { tables, missing } = read(n);
    assert.deepEqual(missing, []);
    assert.deepEqual(S.specTables.filter((t) => t.n === n).map((t) => [t.title, t.header, t.rows]), tables.map((t) => [t.title, t.header, t.rows]));
    assert.ok(S.sources.find((s) => s.n === n).url.endsWith(`/${FILES[n].file}.pdf`));
  }
  // catalogue-tiep-3 a: +48 dòng tách ghép bằng `joins` (5001 +3, 5003 +17, 5004 +6, 5005 +1, 5007 +12, 5008 +9)
  assert.deepEqual(N.map((n) => S.specTables.filter((t) => t.n === n).reduce((a, t) => a + t.rows.length, 0)), [39, 57, 62, 29, 68, 21, 49, 46]);
  // bảng 2023 cũ: 75 bảng được catalogue 2023 đọc lại (n5009, catalogue-saonon-2023.test.mjs) thay; 3 bảng còn lại
  assert.equal(S.specTables.filter((t) => t.n >= 2001 && t.n <= 2078).length, 3);
});

test("saonon: dòng PDF tách 2–4 dòng ghép bằng `joins` tường minh (catalogue-tiep-3 a); ô \"/\" \"—\" như in, không đọc ra số", () => {
  const eng = (n, g) => recs.filter((o) => o.n === n && o.genset === g && o.kind === "engine");
  // "| S450CC | S450CCS | 450 | 360" + "| / | / | 87 | …": chỉ standby
  assert.deepEqual(eng(5003, "S450CC").map((o) => [o.model, o.other, o.power]), [["NTAA855-G7A", "HCI444F", { standby: { kVA: 450, kW: 360 } }]]);
  // dòng 29 ô (CCEC đủ 16 | DCEC 13) + "| — | 75.3 | HCI444FS": hai dòng; "—" ở ô dầu không thành số
  assert.deepEqual(eng(5003, "S800CC").map((o) => o.model), ["KT38-GA"]);
  const [h] = eng(5003, "S400HC");
  assert.deepEqual([h.model, h.other, h.power.prime], ["QSZ13-G6", "HCI444FS", { kVA: 360, kW: 288 }]);
  assert.equal(h.specs.some((x) => x.key === "oil"), false);
  // bốn dòng: S300HC chỉ có công suất, tiêu hao, động cơ, đầu phát
  assert.deepEqual(eng(5003, "S300HC").map((o) => [o.model, o.other, o.specs.map((x) => x.key)]), [["6LTAA9.5-G3", "HCI444D", ["fuel"]]]);
  // chỉ prime (ô standby "/")
  assert.deepEqual(eng(5005, "S480YC").map((o) => o.power), [{ prime: { kVA: 437.5, kW: 350 } }]);
  // mỗi mục là các dòng nguyên văn liền nhau trong chữ đã lưu
  for (const n of N) {
    const lines = pdfText(n).split(/\r?\n/).map((l) => l.trim());
    for (const j of FILES[n].joins || []) assert.ok(lines.some((l, i) => j.lines.every((x, k) => lines[i + k] === x)), j.lines[0]);
  }
  // dòng ghép mà bản Trung / Nga in khác số: bỏ, có lý do
  for (const [n, g] of [[5003, "S330HC"], [5003, "S350HC"], [5007, "S1875CC6"]]) {
    assert.equal(eng(n, g).length, 0, g);
    assert.match(read(n).dropped.find((x) => x.line.startsWith(`| ${g} |`)).why, /^dòng ghép \(PDF tách dòng\), các bản in khác số/);
  }
  assert.deepEqual(eng(5008, "S688EP6").map((o) => o.model).sort(), ["2806A-E18TAG1A", "2806C-E18TAG1A"]);
});

test("saonon: bản ghi theo đúng ô (model trần, công suất, động cơ, đầu phát, tiêu hao, kích thước / khối lượng hai bản, bồn, dầu)", () => {
  const [a] = recs.filter((o) => o.n === 5002 && o.genset === "S10JSP" && o.model === "403A-11G1");
  assert.deepEqual([a.freq, a.other, a.power], [50, "LSA40VS1", { standby: { kVA: 10, kW: 8 }, prime: { kVA: 9, kW: 7 } }]);
  assert.deepEqual(a.specs.map((x) => [x.key, x.value]), [["fuel", "2.6"], ["dims", "1500×650×1225"], ["weight", "425"], ["tank", "160"], ["oil", "4.9"]]);
  assert.deepEqual(a.encSpecs.map((x) => [x.key, x.value]).sort(), [["dims", "2200×1033×1304"], ["weight", "896"]]);
  // hai bảng cạnh nhau (CCEC | DCEC): nửa phải của dòng 32 ô là một dòng riêng
  const [b] = recs.filter((o) => o.n === 5003 && o.genset === "S45HC" && o.kind === "engine");
  assert.deepEqual([b.model, b.power], ["4BT3.9-G2", { standby: { kVA: 44, kW: 35 }, prime: { kVA: 40, kW: 32 } }]);
  assert.equal(recs.filter((o) => o.n === 5006 || o.n === 5007 || o.n === 5008).every((o) => o.freq === 60), true);
  // không ghi model bản vỏ, không ghi nước làm mát
  assert.equal(recs.some((o) => o.n >= 5001 && /^S\d+[A-Z]+\d?S$/.test(o.model || "")), false);
  assert.equal(recs.some((o) => o.n >= 5001 && (o.specs || []).some((x) => x.key === "coolant")), false);
  // mọi bản ghi mới có tổ máy
  assert.equal(recs.filter((o) => o.n >= 5001 && !o.genset).length, 0);
});

test("saonon: dòng bỏ có lý do (các bản in khác số, dòng \"/\", ô nhãn, dòng tách)", () => {
  const d = read(5003).dropped;
  assert.match(d.find((x) => x.line.startsWith("| S65HC | S65HCS | 63 |")).why, /^các bản in khác số: bản Nga/);
  assert.equal(d.some((x) => /S…CC/.test(x.why)), false);
  assert.equal(recs.some((o) => o.genset === "S65HC" && o.n >= 5001), false);
  assert.match(read(5004).dropped.find((x) => x.line.startsWith("| Shanghai | S1500SSM |")).why, /17 ô/);
  assert.match(read(5005).dropped.find((x) => x.line.startsWith("| S200YC |")).why, /41\.\.5/);
  assert.match(read(5001).dropped.find((x) => x.line.startsWith("| S90AC |")).why, /1500×830×1250/);
});

test("saonon: tên tổ máy \"S…CC\" (CCEC 50 Hz, catalogue-tiep-2 C3) là tổ máy, không là dung tích", () => {
  const cc = recs.filter((o) => o.n === 5003 && /^S\d+CC$/.test(o.genset || ""));
  // 23 dòng đủ ô + 10 dòng tách ghép (catalogue-tiep-3 a: S450CC, S650CC, S688CC ×2, S715CC, S800CC, S880CC, S1250CC, S1650CC ×2)
  assert.equal(cc.filter((o) => o.kind === "engine").length, 33);
  const [a] = cc.filter((o) => o.genset === "S250CC" && o.kind === "engine");
  assert.deepEqual([a.model, a.other, a.freq, a.power], ["NT855-GA", "UCDI274J", 50, { standby: { kVA: 250, kW: 200 }, prime: { kVA: 225, kW: 180 } }]);
  // bộ đọc chung (catalogue-tiep-3 c, Khoa duyệt 16/12/2026): chữ HOA liền số + "CC" cả ô là mã; số + cc (có dấu cách / chữ thường /
  // không chữ trước số) vẫn là dung tích
  for (const x of ["S250CC", "YCM200CC", "YCM1200CC", "SP344CC", "D8000CC", "D6CC", "DP222CC", "DP222 CC"]) assert.equal(C.isCode(x), true, x);
  for (const x of ["250CC", "250 cc", "2500cc", "OHV 208cc", "s250cc", "Ycm200cc", "S 250CC", "SP344cc"]) assert.equal(C.isCode(x), false, x);
});
