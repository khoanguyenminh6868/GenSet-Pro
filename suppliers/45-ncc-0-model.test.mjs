// 45 NCC genset_oem có bảng gốc mà web chưa ra tổ máy nào (45-ncc-0-model, Khoa duyệt 13/12/2026 qua điều phối): bộ đọc sửa cho
// 11 NCC. Dòng thật trong suppliers/cn + tệp nguồn suppliers/sources (không dữ liệu giả).
//   (1) isCode: "GB" / "BS" + "-" + chữ là tiền tố model của hãng ("GB-P10" gb-power, "BS-YT94" tesla-fujian), không phải tiêu
//       chuẩn GB / BS; "GB/T 2820", "BS 5514" vẫn không là mã.
//   (2) honny-dongguan: ô đầu dưới tiêu đề "机组型号" là model tổ máy dù có dạng "HGM…" (tên bộ điều khiển SmartGen).
//   (3) TITLE_GENSET: tên tổ máy chỉ có ở tiêu đề trang (himoinsa, himoinsa-china, hipower, saudi-diesel, mase, geko, gillette):
//       mọi tên phải là MỘT DÒNG nguyên văn của tệp nguồn của chính bảng.
//   (4) taylor-power n101 / n102 qua ENGINE_CELL_TABLES (`comma`): tổ máy, kW, mã động cơ = ô của chính dòng.
//   (5) gillette: "GENERATOR MODEL" không còn là bản ghi đầu phát.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
for (const f of ["catalog.js", "to-may.js"]) await import(pathToFileURL(path.join(ROOT, "..", "web", f)).href);
const CAT = globalThis.GenbidCatalog, TM = globalThis.GenbidToMay;
const sup = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, "cn", `${id}.json`), "utf8"));
const recs = (id) => CAT.fromSupplier(sup(id), []);
const cells = (l) => String(l).split("|").slice(1).map((c) => c.trim());
const models = (ids) => TM.indexOf(CAT.build(ids.map(sup)), CAT.gensetKeyOf);

test("isCode: GB- / BS- + chữ là model, tiêu đề chuẩn thì không", () => {
  for (const c of ["GB-P10", "GB-P12.5", "GB-DA17.5", "BS-YT94", "BS-YC1000"]) assert.equal(CAT.isCode(c), true, c);
  for (const c of ["GB/T 2820", "GB 755", "BS 5514", "BS EN 60034", "IP23", "Tier 3", "EN-12601"]) assert.equal(CAT.isCode(c), false, c);
  // soat-1539 L1: tiêu chuẩn viết bằng "-" thay "/" vẫn là tiêu chuẩn.
  for (const c of ["GB-T 2820", "GB-T2820", "GB-T 2820.1", "GB-Z 25", "GB-J 16", "BS-EN 60034", "BS-EN60034", "BS-ISO 8528", "BS-EN 12601", "BS-IEC 60034", "gb-t 2820"]) assert.equal(CAT.isCode(c), false, c);
  for (const c of ["GB-D100", "GB-C500", "GB-I20", "GB-YM30", "BS-YD50", "BS-R2000", "BS-H2000iS", "GB-TA50"]) assert.equal(CAT.isCode(c), true, c);
  assert.equal(CAT.isCode("HGM550E"), false); // vẫn là dạng bộ điều khiển ở mọi chỗ khác
});

test("gb-power / tesla-fujian: model tổ máy ở ô đầu của dòng", () => {
  for (const id of ["gb-power", "tesla-fujian"]) {
    const rs = recs(id).filter((o) => o.line && o.genset);
    assert.ok(rs.length > 100, id);
    for (const o of rs) assert.equal(cells(o.line)[0], o.genset, `${id} ${o.line}`);
  }
  const gb = recs("gb-power").find((o) => o.n === 101 && o.row === 0 && o.kind === "engine");
  assert.equal(gb.genset, "GB-P10");
  assert.equal(gb.model, "403D-11G");
});

test("honny-dongguan: HGM550E dưới 机组型号 là tổ máy, động cơ / đầu phát giữ nguyên", () => {
  const rs = recs("honny-dongguan");
  const e = rs.find((o) => o.n === 101 && o.row === 0 && o.kind === "engine"), a = rs.find((o) => o.n === 101 && o.row === 0 && o.kind === "alternator");
  assert.equal(e.genset, "HGM550E");
  assert.equal(e.model, "PTAA6L-EG490");
  assert.equal(a.model, "GP500-4P");
  for (const o of rs) assert.equal(cells(o.line)[0], o.genset, o.line);
});

test("TITLE_GENSET: tên tổ máy là một dòng nguyên văn của tệp nguồn của bảng", () => {
  const ids = ["himoinsa", "himoinsa-china", "hipower", "saudi-diesel", "mase-generators", "geko-gemmingen", "gillette-generators"];
  let n = 0;
  for (const id of ids) {
    const s = sup(id);
    for (const o of CAT.fromSupplier(s, []).filter((x) => x.gensetFrom === "tiêu đề trang")) {
      const src = s.sources.find((x) => x.n === o.n), file = path.join(ROOT, src.file);
      const lines = fs.readFileSync(file, "utf8").split("\n").map((l) => l.trim());
      // mase: dòng đầu của tờ (header của bảng lưu) cũng là dòng của tệp nguồn; gillette: ô giá trị của "GENERATOR MODEL".
      const ok = lines.includes(o.genset) || lines.some((l) => /^\| GENERATOR MODEL \|/.test(l) && cells(l)[1] === o.genset);
      assert.ok(ok, `${id} n${o.n}: "${o.genset}" không là một dòng của ${src.file}`);
      assert.ok(s.specTables[o.table].title.includes(o.genset), `${id} n${o.n}`);
      n++;
    }
  }
  assert.ok(n >= 150, `${n}`);
});

test("TITLE_GENSET: trang dòng máy / nhiều sản phẩm không lấy tên", () => {
  const rs = recs("saudi-diesel");
  for (const n of [101, 102, 103, 104, 105]) assert.ok(rs.filter((o) => o.n === n).every((o) => !o.genset), `n${n}`);
  assert.equal(rs.find((o) => o.n === 127 && o.kind === "engine").genset, "MGS0600R-C");
  assert.equal(rs.find((o) => o.n === 109 && o.kind === "engine").genset, "PG220W");
  assert.ok(recs("hipower").filter((o) => o.n === 101).every((o) => !o.genset));
});

test("gillette: GENERATOR MODEL không là đầu phát; tiêu đề khác ô thì không tên", () => {
  const rs = recs("gillette-generators");
  assert.equal(rs.filter((o) => o.kind === "alternator").length, 0);
  assert.deepEqual(rs.filter((o) => o.genset).map((o) => `${o.n} ${o.genset} ${o.model}`).sort(), ["101 GPE-75EH GX390", "103 GPE-125EH GX630", "105 GPED-65EK-3 KD440"]);
});

test("taylor-power: n101 / n102 đọc theo ô, n103 / n104 (ba tab nhiên liệu) không đọc", () => {
  const s = sup("taylor-power"), rs = CAT.fromSupplier(s, []);
  assert.ok(rs.length >= 30);
  assert.ok(rs.every((o) => [101, 102].includes(o.n)));
  for (const o of rs) {
    const c = cells(o.line);
    assert.equal(c[1], o.genset);
    assert.equal(String(o.power.rated.kW), c[2]);
    assert.equal(c[3].split(/\s*,\s*/)[1], o.model);
  }
  const ta55 = rs.find((o) => o.genset === "TA55P");
  assert.equal(ta55.model, "1104D-44TG1");
  assert.equal(ta55.power.rated.kW, 55);
});

test("soat-1539 L5: chỉ bảng của CTL_GENSET_TABLES; bảng honny chép sang NCC khác thì HGM… vẫn là bộ điều khiển", () => {
  const s = sup("honny-dongguan"), other = { ...s, id: "honny-ban-sao" };
  assert.ok(recs("honny-dongguan").some((o) => /^HGM/.test(o.genset || "")));
  assert.ok(CAT.fromSupplier(other, []).every((o) => !/^HGM/.test(o.genset || "")));
});

test("soat-1539 L4: mã HGM… của honny (tên tổ máy) không vào danh mục Bộ điều khiển; HGM thật của SmartGen giữ", () => {
  const b = CAT.build([sup("honny-dongguan")]);
  assert.deepEqual(b.controllers.filter((c) => c.uses.some((u) => u.supplierId === "honny-dongguan")).map((c) => c.model), []);
  assert.ok(b.engines.length > 0);
  // Dòng của NCC khác ghi SmartGen vẫn ra bộ điều khiển (controllersIn không đổi).
  assert.deepEqual(CAT.controllersIn("| 50kVA | SmartGen HGM6120N").map((c) => c.model), ["HGM6120N"]);
});

test("soat-1539 L3: taylor TM704 / TM1000 / TM1250 giữ chữ nguồn, mang powerDoubt, không kéo dải kW của động cơ", () => {
  const s = sup("taylor-power"), rs = CAT.fromSupplier(s, []);
  const doubt = rs.filter((o) => o.powerDoubt).map((o) => `${o.genset} ${o.model} ${o.power.rated.kW}`).sort();
  // TM25 / TM50 / TM80: Khoa 13/12/2026 (quyet-13-12-ncc.test.mjs).
  assert.deepEqual(doubt, ["TM1000 TWD1672GE 1000", "TM1250 TWD1683GE 1250", "TM25 4LE2T 25", "TM50 KDI2504TCR 50", "TM704 TWD1683GE 704", "TM80 KDI3404TCR 80"]);
  for (const o of rs.filter((x) => x.powerDoubt)) assert.ok(o.line.includes(`| ${o.genset} | ${o.power.rated.kW} |`), o.line);
  const e = CAT.build([s]).engines.find((x) => x.key === "TWD1683GE");
  assert.ok(e.uses.some((u) => u.genset === "TM1250"), "dòng vẫn ở danh mục");
  assert.equal(e.kw, null, `chỉ dòng nghi sai: không có dải kW (${JSON.stringify(e.kw)})`);
});

test("tab Tổ máy: 11 NCC có tổ máy", () => {
  const ids = ["gb-power", "honny-dongguan", "tesla-fujian", "himoinsa", "himoinsa-china", "hipower", "saudi-diesel", "mase-generators", "geko-gemmingen", "gillette-generators", "taylor-power"];
  const rows = models(ids);
  for (const id of ids) assert.ok(rows.some((r) => r.sid === id), id);
});
