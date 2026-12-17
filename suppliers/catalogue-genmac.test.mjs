// node --test suppliers/catalogue-genmac.test.mjs — genmac (catalogue-5-ncc, 15/12/2026): hai catalogue "Industrial" (50 Hz 01-2026,
// 60 Hz 1-2024) đọc từ chữ đã lưu bằng `pairs` của catalog-text.mjs (mỗi model hai dòng cố định), n5001 / n5002; 97 bảng Tìm NCC
// n2003–2156 cùng URL 50 Hz mà bản mới chứa trọn (cùng tổ máy + động cơ + tần số, mọi số cũ giống) bị thay, 57 bảng còn lại giữ.
// genmac-tiep (Khoa 16/12/2026): dòng chấm hàng nghìn ≥ 1000 kVA đọc theo danh sách GM_THOUSANDS, thay nốt 17 bảng cũ (còn 40).
// genmac-tiep-2 (Khoa 16/12/2026): 39 dòng của 39 bảng cũ đó đọc theo GM_ROWS, 39 bảng bị thay (còn n2097 G11KS-M5); drop PYREX G141BS;
// ALPHA GU40IO bỏ ô xi lanh.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
for (const f of ["conversions.js", "catalog.js"]) await import(pathToFileURL(path.join(ROOT, "..", "web", f)).href);
const C = globalThis.GenbidCatalog;
const { CATALOG_TEXT, readCatalog } = await import("./catalog-text.mjs");
const S = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "genmac.json"), "utf8"));
const pdfText = (n) => fs.readFileSync(path.join(ROOT, "sources", "genmac", `${n}.md`), "utf8").split("\n--- Toàn bộ chữ của PDF ---\n")[1];
const FILES = { 5001: "GENMAC_CG50Hz-Industrial", 5002: "GENMAC_CG60Hz-Industrial" };
const recs = C.fromSupplier(S);
const read = (n) => readCatalog(CATALOG_TEXT.genmac.find((x) => x.file === FILES[n]), pdfText(n), `Catalog ${FILES[n]}`);

test("genmac: bảng lưu = bộ đọc đọc lại chữ PDF đã lưu; 97 bảng Tìm NCC cũ bị thay, 57 giữ", () => {
  for (const n of [5001, 5002]) {
    const { tables, missing } = read(n);
    assert.deepEqual(missing, []);
    for (const t of tables) t.rows = [...new Set(t.rows)];
    assert.deepEqual(S.specTables.filter((t) => t.n === n).map((t) => [t.title, t.header, t.rows]), tables.map((t) => [t.title, t.header, t.rows]));
    assert.ok(decodeURIComponent(S.sources.find((s) => s.n === n).url).endsWith(`/${FILES[n]}.pdf`));
  }
  assert.deepEqual([5001, 5002].map((n) => S.specTables.filter((t) => t.n === n).reduce((a, t) => a + t.rows.length, 0)), [300, 151]);
  // genmac-tiep: 17 bảng cũ của máy ≥ 1000 kVA (nay đọc nhờ GM_THOUSANDS) bị thay nốt (8 bản mới chứa trọn + 9 bảng không ra bản
  // ghi mà productLines trỏ, số prime của productLines = PRP của dòng catalogue); genmac-tiep-2: 39 bảng của dòng GM_ROWS bị thay
  // (bản mới chứa trọn, mọi số cũ giống); còn đúng n2097 (INFINITY G11KS-M5, "G11KS-M5 12" không đọc)
  assert.deepEqual(S.specTables.filter((t) => t.n >= 2003 && t.n < 5000).map((t) => t.n), [2097]);
  for (const n of [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2053, 2054, 2120, 2121, 2122, 2123, 2124, 2125, 2126, 2135]) assert.ok(!S.sources.some((s) => s.n === n), `n${n}`);
  for (const n of [2052, 2062, 2068, ...Array.from({ length: 19 }, (_, i) => 2074 + i).filter((n) => n <= 2091), 2129, 2130, 2131, 2132, 2133, 2134, 2136, 2137, 2138, 2139, 2140, 2141, 2142, 2152, 2153, 2154, 2155, 2156]) {
    assert.ok(!S.sources.some((s) => s.n === n) && !fs.existsSync(path.join(ROOT, "sources", "genmac", `${n}.md`)), `n${n}`);
  }
  // bảng cũ còn lại: không bản ghi nào trùng tổ máy + động cơ + tần số với bản ghi catalogue (bộ đọc mới bỏ dòng đó)
  const key = (o) => [C.keyOf(o.genset || ""), C.keyOf(o.model), o.freq].join("|");
  const neu = new Set(recs.filter((o) => o.n >= 5001).map(key));
  assert.deepEqual(recs.filter((o) => o.n >= 2003 && o.n < 5000 && neu.has(key(o))).map(key), []);
  for (const k of ["productLines", "controllers"]) assert.equal(S[k].filter((p) => (p.src || []).some((n) => n >= 2003 && n < 5000 && !S.sources.some((s) => s.n === n))).length, 0, k);
});

test("genmac: bản ghi theo đúng ô của đúng model (50 Hz LTP / PRP kVA; 60 Hz PRP kW kVA / LTP kW kVA), hãng theo chú thích mã của trang", () => {
  const r = (g) => recs.filter((o) => o.n >= 5001 && o.genset === g);
  const [a] = r("DUPLEX G10PO");
  assert.deepEqual([a.model, a.freq, a.power, a.makes.map((x) => x.name)], ["403A-11G1", 50, { standby: { kVA: 10 }, prime: { kVA: 9 } }, ["Perkins"]]);
  assert.deepEqual(Object.fromEntries(a.specs.map((x) => [x.key, x.value])), { speed: "1500", cyl: "3", weight: "358", disp: "1131" });
  const [b] = r("DUPLEX GU17PO");
  assert.deepEqual([b.model, b.freq, b.power], ["403A-15G1", 60, { prime: { kW: 12, kVA: 15 }, standby: { kW: 13, kVA: 17 } }]);
  assert.deepEqual(Object.fromEntries(b.specs.map((x) => [x.key, x.value])), { cyl: "3", weight: "380", disp: "1496" });
  // trang Doosan (mở + cách âm, một chú thích "| DS | Motore DOOSAN" dưới cả hai bảng): mã "DSS" ↔ chữ DS
  const t = S.specTables.find((x) => x.n === 5001 && x.rows.some((y) => y.startsWith("| DIAMOND G308DSS |")));
  assert.match(t.title, /: DS Motore DOOSAN \(50Hz\)$/);
});

test("genmac: dòng không đủ chắc bị bỏ, không ghép / không đổi số", () => {
  const a = read(5001), b = read(5002);
  const why = (d, start) => d.dropped.find((x) => x.line.startsWith(start))?.why;
  assert.match(why(b, "| ZEUS | GU13011CO |"), /số trong model ZEUS GU13011CO không khớp công suất/); // ngoại lệ chấm nghìn vẫn qua `fits`
  assert.match(why(b, "| STRONG | GU40IS |"), /dòng model 7 ô/); // model gãy hai ô, không trong GM_ROWS
  assert.match(why(a, "| PLATINUM G800DSS 860 |"), /dòng model 4 ô/); // model dính số
  assert.match(why(a, "| INFINITY G11KS-M5 12 |"), /dòng model 4 ô/); // model dính số: Khoa không đọc (genmac-tiep-2)
  assert.match(why(b, "| BETA-GAS GU40GO |"), /dòng model 10 ô/);
  assert.match(why(b, "| ALPHA-AIR GU50DO |"), /không có đủ tiêu đề cột \(\| PRP \| PRP\)/); // chữ tiêu đề "| RP | PRP"
  for (const g of ["ZEUS GU13011CO", "INFINITY G11KS-M5", "ALPHA-AIR GU50DO"]) assert.equal(recs.filter((o) => o.n >= 5001 && o.genset === g).length, 0, g);
  // chỉ ô có tiêu đề bộ đọc hiểu: không ô "l", "h", mã tủ "QFIA-G4500" (không thành bộ điều khiển); "cm3" chỉ theo danh sách (test dưới)
  assert.deepEqual([...new Set(recs.filter((o) => o.n >= 5001).flatMap((o) => o.specs.map((x) => x.key)))].sort(), ["cyl", "disp", "speed", "weight"]);
  assert.equal(recs.filter((o) => o.n >= 5001 && o.kind !== "engine").length, 0);
});

test("genmac GM_THOUSANDS (Khoa 16/12/2026): mỗi mục là dòng nguyên văn của chữ PDF; dòng ghi chỉ bỏ chấm nghìn / tách ô gộp / nối model / thêm n.a.", async () => {
  const { GM_THOUSANDS } = await import("./catalog-text.mjs");
  const TH = /^\d{1,3}\.\d{3}$/;
  let total = 0;
  for (const [n, file] of Object.entries(FILES)) {
    const lines = pdfText(n).split(/\r?\n/).map((l) => l.trim());
    for (const e of GM_THOUSANDS[file]) {
      total++;
      const src = e.slice(0, -1), at = lines.indexOf(src[0]);
      assert.ok(at >= 0 && src.every((l, j) => lines[at + j] === l), `nguyên văn: ${src[0]}`);
      // ô in theo thứ tự (n.a. trơn của dòng không "|"), rồi biến đổi cho phép, phải ra đúng dòng ghi
      let cells = src.flatMap((l) => (l.startsWith("|") ? l.replace(/^\|/, "").split("|").map((c) => c.trim()) : [l]));
      if (!/\d/.test(cells[0])) cells = [`${cells[0]} ${cells[1]}`, ...cells.slice(2)];
      const glued = cells[0].match(/^(.*\D) (\d{1,3}\.\d{3})$/); // (5) model dính ô chấm nghìn: "PLATINUM G900DSS 1.000"
      if (glued) cells = [glued[1], glued[2], ...cells.slice(1)];
      cells = cells.flatMap((c) => (/^(\d{1,3}(\.\d{3})?|\d{4}) (\d{1,3}(\.\d{3})?|[Dd]iesel)$/.test(c) ? c.split(" ") : [c])).map((c) => (TH.test(c) ? c.replace(".", "") : c));
      assert.equal(`| ${cells.join(" | ")}`, e[e.length - 1]);
      assert.ok(src.some((l) => /\b\d{1,3}\.\d{3}\b/.test(l)), "mục phải có ô chấm nghìn");
    }
  }
  assert.equal(total, 41);
  // soát #1798 C1: model dính ô LTP "1.000" → tách, đọc LTP 1000 / PRP 910 kVA, DP222CC 12 xi lanh 21927 cm3
  const [g9] = recs.filter((o) => o.n >= 5001 && o.genset === "PLATINUM G900DSS");
  assert.deepEqual([g9.model, g9.freq, g9.power, g9.makes.map((x) => x.name)], ["DP222CC", 50, { standby: { kVA: 1000 }, prime: { kVA: 910 } }, ["Doosan"]]);
  assert.deepEqual(Object.fromEntries(g9.specs.map((x) => [x.key, x.value])), { speed: "1500", cyl: "12", weight: "6900", disp: "21927" });
  assert.equal(recs.filter((o) => o.genset === "PLATINUM G900DSS").length, 1);
  // số đọc: ZEUS G1000PO LTP 1125 / PRP 1035 kVA; ZEUS RGU1101PO LTP 878 kW / 1098 kVA; ZEUS G2500BO không kg (n.a.)
  const one = (g) => recs.filter((o) => o.n >= 5001 && o.genset === g);
  assert.deepEqual(one("ZEUS G1000PO").map((o) => [o.model, o.power]), [["4008-TAG2A", { standby: { kVA: 1125 }, prime: { kVA: 1035 } }]]);
  assert.deepEqual(one("ZEUS RGU1101PO").map((o) => [o.model, o.power]), [["4008-TAG2", { prime: { kW: 796, kVA: 995 }, standby: { kW: 878, kVA: 1098 } }]]);
  assert.deepEqual(one("ZEUS GU1001CO").map((o) => [o.model, o.freq]), [["QSK23G3", 60]]);
  assert.deepEqual(one("ZEUS G2500BO").map((o) => o.specs.map((x) => x.key)), [["speed", "cyl"]]);
});

test("genmac GM_ROWS (genmac-tiep-2, Khoa 16/12/2026): mỗi mục là dòng nguyên văn; dòng ghi chỉ tách ô gộp / nối model; ô h phẩy chỉ ở GM_H_COMMA", async () => {
  const { GM_ROWS, GM_H_COMMA, GM_THOUSANDS } = await import("./catalog-text.mjs");
  assert.deepEqual(Object.keys(GM_ROWS), ["GENMAC_CG50Hz-Industrial"]);
  const lines = pdfText(5001).split(/\r?\n/).map((l) => l.trim());
  const rows = GM_ROWS["GENMAC_CG50Hz-Industrial"];
  assert.equal(rows.length, 39);
  for (const e of rows) {
    const src = e.slice(0, -1), at = lines.indexOf(src[0]);
    assert.ok(at >= 0 && src.every((l, j) => lines[at + j] === l), `nguyên văn: ${src[0]}`);
    assert.equal(lines.filter((l) => l === src[0]).length, 1, `một chỗ: ${src[0]}`);
    let cells = src.flatMap((l) => l.replace(/^\|/, "").split("|").map((c) => c.trim()));
    if (!/\d/.test(cells[0])) cells = [`${cells[0]} ${cells[1]}`, ...cells.slice(2)]; // (3) nối model gãy hai ô
    cells = cells.flatMap((c) => { const m = c.match(/^(?:(\S+) )?(1500) (diesel)$/); return m ? [m[1], m[2], m[3]].filter(Boolean) : [c]; }); // (2) tách ô gộp
    assert.equal(`| ${cells.join(" | ")}`, e[e.length - 1]);
    assert.equal(cells.length, 15);
    assert.ok(!src.some((l) => /\b\d{1,3}\.\d{3}\b/.test(l)), "không có ô chấm nghìn (đó là GM_THOUSANDS)");
    assert.ok(!GM_THOUSANDS["GENMAC_CG50Hz-Industrial"].some((x) => x[0] === src[0]));
  }
  // ô h phẩy: đúng 2 dòng, chữ y in; dòng ghi giữ nguyên ô đó (không ghi vào bảng: cột h không thuộc `keep`)
  assert.deepEqual(Object.entries(GM_H_COMMA).map(([g, c]) => rows.filter((e) => e[e.length - 1].startsWith(`| ${g} |`) && e[e.length - 1].split(" | ")[9] === c).length), [1, 1]);
  // G11KS-M5 không có mục
  assert.ok(!rows.some((e) => e[0].includes("G11KS-M5")));
  // số đọc như in
  const one = (g) => recs.filter((o) => o.n >= 5001 && o.genset === g).map((o) => [o.model, o.power, Object.fromEntries(o.specs.map((x) => [x.key, x.value])), o.makes.map((x) => x.name)]);
  assert.deepEqual(one("EXPERT G250VO"), [["TAD841GE", { standby: { kVA: 275 }, prime: { kVA: 250 } }, { speed: "1500", cyl: "6", weight: "2640" }, ["Volvo Penta"]]]);
  assert.deepEqual(one("ZEUS G800CO"), [["QSK23G3", { standby: { kVA: 860 }, prime: { kVA: 810 } }, { speed: "1500", cyl: "6", weight: "6710" }, ["Cummins"]]]);
  assert.deepEqual(one("ALPHA G40YO").map((x) => x[0]), ["4TNV98T-GECS"]);
  assert.deepEqual(one("GAMMA G180JO").map((x) => [x[0], x[2]]), [["6068HFU20", { speed: "1500", cyl: "6", weight: "1600", disp: "6800" }]]);
  assert.deepEqual(recs.filter((o) => o.genset === "DUPLEX G20YO-E3").map((o) => o.model).sort(), ["4TNV88-BGMF", "4TNV88-BIECS"]);
});

test("genmac cột cm3 (Khoa 16/12/2026): chỉ cặp động cơ + ô nguyên văn đã soát với tờ hãng / NCC khác; đọc là cc qua nhãn, không đổi số", async () => {
  await import(pathToFileURL(path.join(ROOT, "..", "web", "spec-norm.js")).href);
  const SN = globalThis.GenbidSpecNorm;
  const cm = (o) => { const c = String(o.line).replace(/^\|\s*/, "").split(" | "); return o.n === 5001 ? [c[3], c[6]] : [c[5], c[7]]; };
  const got = recs.filter((o) => o.n >= 5001 && o.specs.some((x) => x.key === "disp"));
  assert.equal(got.length, 295); // genmac-tiep-2: +14 dòng GM_ROWS có cặp đã trong danh sách
  assert.equal(new Set(got.map((o) => `${o.n}|${cm(o).join(":")}`)).size, 139);
  for (const o of got) {
    const sp = o.specs.find((x) => x.key === "disp"), [eng, cell] = cm(o);
    assert.deepEqual([sp.label, sp.value, eng], ["cm3", cell, o.model]); // số y ô in
    const nm = SN.normalizeRecord(o).find((x) => x.key === "disp");
    assert.deepEqual([nm.unit, nm.num, nm.missing], ["L", +cell / 1000, []], `${o.genset}`); // cc → L do spec-norm (l_from_cc)
  }
  // ô in sai số máy / mất chữ số / làm tròn khác tờ hãng: không đọc
  const none = (n, eng, cell) => assert.equal(recs.filter((o) => o.n === n && o.model === eng && cm(o)[1] === cell && o.specs.some((x) => x.key === "disp")).length, 0, `${eng} ${cell}`);
  none(5001, "6M21G440/5", "1254"); none(5001, "6M33G660/5", "1960"); none(5001, "6M16G275/5", "9000"); none(5001, "12M26G1100/5", "3180");
  none(5001, "TAD842GE", "12780"); none(5001, "TAD841GE", "7150"); none(5001, "CURSOR13TE2F", "1288"); none(5001, "KDI1903M", "1649");
  none(5001, "KDI2504M", "1861"); none(5001, "2506A-E15TAG1", "15000"); none(5001, "3029HFU20", "4500"); none(5002, "4045HFU20", "6800");
  none(5002, "4012-46TWG2A", "45480"); none(5002, "S8000 AM1", "3200"); none(5001, "DP086CE", "11051");
  // cặp đúng thì đọc ở mọi dòng của nó
  assert.ok(recs.some((o) => o.n === 5001 && o.model === "6M16G220/5" && o.specs.some((x) => x.key === "disp" && x.value === "9730")));
});

test("genmac xi lanh lệch trong catalogue (Khoa 16/12/2026): bỏ ô trái tờ hãng đúng mã, mỗi động cơ còn MỘT số xi lanh = tờ hãng", () => {
  const cyls = (m) => [...new Set(recs.filter((o) => o.n >= 5001 && o.model === m).flatMap((o) => o.specs.filter((x) => x.key === "cyl").map((x) => x.value)))];
  assert.deepEqual(cyls("3029HFU20"), ["3"]); // john-deere-power 2001 "M 2.9L 3 cyl."
  assert.deepEqual(cyls("4045HFU20"), ["4"]); // "M 4.5L 4cyl."
  assert.deepEqual(cyls("KDI2504M"), ["4"]); // rehlko 1001 "| Cylinders | n. | 3 | 4"
  assert.deepEqual(cyls("4M10G4D0/S"), ["4"]); // baudouin 1008 "| N° of Cylinders | 4"
  assert.deepEqual(cyls("S8000 AM1"), []); // genmac-tiep-2 C3: fpt-industrial 1001 "| S8000AM1 | 3L/NA |" (dòng duy nhất in "4")
  // căn cứ có trong tệp nguồn đã lưu
  const src = (id, n) => fs.readFileSync(path.join(ROOT, "sources", id, `${n}.md`), "utf8");
  assert.match(src("john-deere-power", 2001), /M 2\.9L {7}3 cyl\. {2}3029HFG20 {2}3029HFU20/);
  assert.match(src("john-deere-power", 2001), /M 4\.5L {7}4cyl\. 4045HFG20 4045HFU20/);
  assert.match(src("rehlko", 1001), /\| Cylinders \| n\. \| 3 \| 4\n[^]*\| Displacement \| cm 3 \| 1861 \| 2482/);
  assert.match(src("baudouin", 1008), /\| N° of Cylinders \| 4/);
  assert.match(src("fpt-industrial", 1001), /\| S8000AM1 \| 3L\/NA \| M \| 2,9 \|/);
  // genmac-tiep-2 C2: PYREX G141BS bỏ cả dòng (nghi in nhầm động cơ); dòng vẫn trong bảng lưu
  assert.equal(recs.filter((o) => o.genset === "PYREX G141BS").length, 0);
  assert.ok(S.specTables.some((t) => t.n === 5001 && t.rows.includes("| PYREX G141BS | 150 | 140 | 4M10G4D0/S | 1500 | 6 | 6750 | 2190")));
  // ALPHA GU40IO bỏ ô xi lanh, còn bản ghi
  assert.deepEqual(recs.filter((o) => o.genset === "ALPHA GU40IO").map((o) => [o.model, o.specs.map((x) => x.key)]), [["S8000 AM1", ["weight"]]]);
});
