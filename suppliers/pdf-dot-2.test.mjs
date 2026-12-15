// node --test suppliers/pdf-dot-2.test.mjs — PDF đợt 2 (13/12/2026): catalog nhiều model đọc từ chữ đã lưu (catalog-text.mjs:
// penlucky, long-gen "Product-catalogue") và ba mẫu tờ một tổ máy (catalog.js longgenLG / uleenGF / meccaTD). Đọc tệp nguồn thật.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
for (const f of ["conversions.js", "catalog.js", "spec-norm.js", "to-may.js"]) await import(pathToFileURL(path.join(ROOT, "..", "web", f)).href);
const C = globalThis.GenbidCatalog, TM = globalThis.GenbidToMay;
const { CATALOG_TEXT, readCatalog } = await import("./catalog-text.mjs");
const cn = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, "cn", `${id}.json`), "utf8"));
const IDS = ["penlucky", "long-gen", "uleengen", "mecca-power"];
const S = Object.fromEntries(IDS.map((id) => [id, cn(id)]));
// the PDF's whole text, as stored after the tables in sources/<id>/<n>.md
const pdfTextOf = (id, n) => fs.readFileSync(path.join(ROOT, "sources", id, `${n}.md`), "utf8").split("\n--- Toàn bộ chữ của PDF ---\n")[1];

test("catalog-text penlucky: bảng lưu = bộ đọc đọc lại chữ PDF đã lưu, chỉ dòng chưa có trên web; dòng lệch ô bị bỏ", () => {
  const n = S.penlucky.sources.find((s) => /PENLUCKY-POWER-CATALOG\.pdf$/.test(s.url)).n;
  const { tables, dropped, missing } = readCatalog(CATALOG_TEXT.penlucky[0], pdfTextOf("penlucky", n), "Catalog PENLUCKY-POWER-CATALOG");
  assert.deepEqual(missing, []);
  const stored = S.penlucky.specTables.filter((t) => t.n === n);
  for (const t of stored) {
    const r = tables.find((x) => x.title === t.title);
    assert.ok(r, t.title);
    assert.deepEqual(t.header, r.header);
    for (const row of t.rows) assert.ok(r.rows.includes(row), row);
  }
  assert.deepEqual(stored.map((t) => t.rows.length), [14]);
  const why = (start) => dropped.find((d) => d.line.startsWith(start))?.why;
  assert.equal(why("| PLW SERIES | PLW206/B8 |"), "8 ô, tiêu đề 7 cột"); // nhãn trang chen vào dòng
  assert.equal(why("| PLW125/B1 | 125"), "2 ô, tiêu đề 7 cột"); // dòng PDF tách hai dòng
  assert.match(why("| 440V | PLW2500B73 |"), /^ô không đúng dạng cột/); // 7 ô nhưng lệch một cột (thiếu ô vỏ)
  // dấu nhận: đổi một dòng tiêu đề thì không đọc mục đó
  const text = pdfTextOf("penlucky", n).replace("| SURIRELLA | Open Type", "| SURIRELA | Open Type");
  assert.deepEqual(readCatalog(CATALOG_TEXT.penlucky[0], text, "x").missing, ["trang 13 — PLR SERIES"]);
});

test("catalog-text penlucky: bản ghi theo đúng cột (Standby / Prime kVA, động cơ, đầu phát, tần số của tiêu đề)", () => {
  const recs = C.fromSupplier(S.penlucky).filter((o) => o.n === 5001);
  assert.equal(recs.filter((o) => o.kind === "engine").length, 14);
  assert.equal(recs.filter((o) => o.kind === "alternator").length, 14);
  const e = recs.find((o) => o.kind === "engine" && o.genset === "PLR20");
  assert.equal(e.model, "R485"); assert.equal(e.other, "SWT184ES"); assert.equal(e.freq, 50);
  assert.deepEqual(e.power, { standby: { kVA: 20 }, prime: { kVA: 18 } });
  assert.deepEqual(e.specs.map((s) => `${s.key}=${s.value}`), ["dims=1550*723*1058"]);
});

test("catalog-text long-gen Product-catalogue: mọi dòng đủ ô đã có trên web, dòng N/A / lệch ô bị bỏ, không thêm bảng", () => {
  assert.ok(!S["long-gen"].sources.some((s) => /Product-catalogue\.pdf$/.test(s.url) && s.n >= 5001));
  const lg = CATALOG_TEXT["long-gen"][0];
  assert.equal(lg.sections.length, 12);
  // N/A ở hai ô prime: không đọc (bộ đọc chung sẽ gọi standby là "rated")
  const t = ["| CUMMINS | 50Hz | 3P", ...lg.sections[0].head.slice(1), "| LGCS-1250 | N/A | N/A | 1000 | 1250 | KTA38-G9 | S6L1D-G4 | WHI6G | 4500*1800*2200 | 7500 | 20\" container | 10000",
    "| LGCS-24 | 17 | 21 | 19 | 24 | 4B3.9-G11 | S0L2-G1 | WHI184ES | 1750*800*1350 | 750 | 2280*950*1510 | 1100",
    "| GENERATOR | LGCS-30 | 22 | 28 | 24 | 30 | 4B3.9-G1 | S0L2-P1 | WHI184F | 1750*800*1350 | 750 | 2280*950*1510 | 1100"].join("\n");
  const r = readCatalog({ ...lg, sections: [lg.sections[0]] }, t, "x");
  assert.deepEqual(r.tables.map((x) => x.rows), [["| LGCS-24 | 17 | 21 | 19 | 24 | 4B3.9-G11 | S0L2-G1 | WHI184ES | 1750*800*1350 | 750 | 2280*950*1510 | 1100"]]);
  assert.deepEqual(r.dropped.map((d) => d.why), ["ô không đúng dạng cột: 2 \"N/A\", 3 \"N/A\"", "13 ô, tiêu đề 12 cột"]);
  // bảng đôi 50 | 60 Hz trên một dòng: mỗi nửa dưới tần số của nó
  const d = lg.sections.find((s) => s.twin === 60 && /DOOSAN/.test(s.label));
  const two = readCatalog({ ...lg, sections: [d] }, [...d.head, "| LGDO-69 | 50 | 63 | 55 | 69 | SP344CB | WHI224E | TAL-A42-H | 1850*800*1350 | 800 | 2280*950*1510 | 1150 | LGDO-80 | 58 | 73 | 64 | 80 | SP344CB | WHI224E | TAL-A44-C | 1850*800*1350 | 800 | 2280*950*1510 | 1150"].join("\n"), "x");
  assert.deepEqual(two.tables.map((x) => [x.title.slice(-6), x.rows[0].split(" | ")[0]]), [["(50Hz)", "| LGDO-69"], ["(60Hz)", "| LGDO-80"]]);
});

const sheets = (id) => S[id].specTables.filter((t) => C.isSheetNo(t.n));
const recsOf = (id) => C.fromSupplier(S[id]).filter((o) => C.isSheetNo(o.n));

test("tờ long-gen / uleengen / mecca: tên tổ máy = tên in trên tờ, số theo nhãn", () => {
  assert.deepEqual(sheets("long-gen").map((t) => t.title), ["Datasheet: LGXL-17", "Datasheet: LGFS-187"]);
  assert.deepEqual(sheets("mecca-power").map((t) => t.title), ["Datasheet: MC110YT"]);
  assert.equal(sheets("uleengen").length, 7); // tờ MTU "| GENERATOR | SPECIFICATION" không ghi tên tổ máy
  const lg = recsOf("long-gen").find((o) => o.kind === "engine" && o.genset === "LGFS-187");
  assert.equal(lg.model, "NEF67TM4.S500"); assert.equal(lg.other, "UCI274F"); assert.equal(lg.freq, 50);
  assert.deepEqual(lg.power, { prime: { kW: 120, kVA: 150 }, standby: { kW: 132, kVA: 165 } });
  const sp = Object.fromEntries(lg.specs.map((s) => [s.key, s.value]));
  assert.equal(sp.bore, "104 x 132"); assert.equal(sp.disp, "6.7"); assert.equal(sp.fuel, "36.6"); assert.equal(sp.dims, "2550*1000*1640");
  assert.deepEqual(lg.encSpecs.map((s) => `${s.key}=${s.value}`), ["dims=3220*1100*1845", "weight=1798"]);
  const mc = recsOf("mecca-power").find((o) => o.kind === "engine");
  assert.equal(mc.model, "LR4M3L-D"); assert.equal(mc.other, "MC80");
  assert.ok(!mc.specs.some((s) => s.key === "compr")); // "17:01" không đúng dạng tỉ số nén
  const uc = recsOf("uleengen").filter((o) => o.genset === "UC100GFS");
  // "Stamford technology alternator …" (một dòng, hay "| STAMFORD" + "| TECHNOLOGY ALTERNATOR/ | 274C" hai dòng như UC100GFS) không
  // phải hãng Stamford (soát #1626); mã khung trơn không hãng ("274C", "184G", "274K") KHÔNG dựng bản ghi đầu phát (sua-ncc-1512 mục 3,
  // Khoa duyệt 15/12/2026). Bản ghi động cơ giữ, `other` trống. Leroy Somer TAL-A42-G (n1006, có hãng) vẫn dựng.
  // sua-nho-1512-3 mục 1 (Khoa 15/12/2026 "tìm cách đọc cho đúng"): ô đầu phát của tờ (số pha, IP, kích từ, ổn áp) nằm ở bản ghi đầu phát
  // KHOÁ RIÊNG NCC (`keyScope: "supplier"`, khoá "uleengen|274C"), không ghép với "274C" của NCC khác.
  assert.deepEqual(uc.map((o) => `${o.kind} ${o.model} ${o.makes.map((m) => m.name).join("")}`), ["engine 6BT5.9-G2 Cummins", "alternator 274C "]);
  assert.equal(uc[0].other, null);
  const ua = recsOf("uleengen").filter((o) => o.kind === "alternator");
  assert.deepEqual(ua.map((o) => `${o.genset} ${o.model} ${o.makes.map((m) => m.name).join("")} ${o.keyScope || "-"}`),
    ["UC100GFS 274C  supplier", "UP100GFS 274C  supplier", "UY30GFS 184G  supplier", "UD50GFS TAL-A42-G Leroy-Somer -", "UY200GFS 274K  supplier"]);
  for (const g of ["UC100GFS", "UP100GFS", "UY30GFS", "UY200GFS"]) assert.ok(recsOf("uleengen").some((o) => o.genset === g && o.kind === "engine" && o.other === null), g);
  const cell = (g, k) => ua.find((o) => o.genset === g).specs.find((s) => s.key === k)?.value;
  // (UY30GFS n1004: tờ gãy dòng "| Exciter Type | Brush" + "less, self-exciting"; ô đã lưu ghép lại theo
  // sources/uleengen/1004.md, điều phối duyệt 15/12/2026, soát sua-nho-1512-3 C2)
  assert.deepEqual(["UC100GFS", "UP100GFS", "UY30GFS", "UY200GFS"].map((g) => ["altPhase", "ip", "excit", "vreg"].map((k) => cell(g, k)).join(" / ")),
    // (ô ổn áp in hai ký tự riêng PDF U+F0A3 U+F0B1 — "≤±" của phông Symbol — trước "1%": giữ như chữ tờ)
    ["three / IP23 / Brush less, self-exciting / \uf0a3\uf0b11%", "three / IP23 / Brush less, self-exciting / \uf0a3\uf0b11%", "three / IP23 / Brush less, self-exciting / \uf0a3\uf0b11%", "three / IP22 / Brush less, self-exciting / \uf0a3\uf0b11%"]);
  // khoá danh mục: riêng NCC, "274C" chung không có dòng tờ uleengen
  const built = C.build([S.uleengen]);
  assert.deepEqual(built.alternators.filter((e) => e.key.startsWith("uleengen|")).map((e) => `${e.key} ${e.uses.length}`).sort(), ["uleengen|184G 1", "uleengen|274C 2", "uleengen|274K 1"]);
  assert.ok(!built.alternators.some((e) => ["274C", "184G", "274K"].includes(e.key) && e.uses.some((u) => C.isSheetNo(u.n))), "khoá chung không có dòng tờ");
  // Ô nén "17.5:1" của n1007 (YC6MK350L-D20) trái 16.8:1 của 5 NCC khác: bỏ theo `drop`; dòng vẫn trong rows. JE493DB-03 18.2:1 giữ.
  const ye = recsOf("uleengen").find((o) => o.genset === "UY200GFS" && o.kind === "engine");
  assert.equal(ye.model, "YC6MK350L-D20"); assert.ok(!ye.specs.some((s) => s.key === "compr"));
  assert.ok(ye.lines.rows.includes("| Compression Ratio | 17.5:1"));
  const je = recsOf("uleengen").find((o) => o.genset === "UI25GF/S" && o.kind === "engine");
  assert.equal(je.specs.find((s) => s.key === "compr").value, "18.2:1");
});

test("tờ uleengen: công suất và hãng động cơ của tên tệp là của tờ", () => {
  for (const t of sheets("uleengen")) {
    const url = S.uleengen.sources.find((s) => s.n === t.n).url, m = decodeURIComponent(url.split("/").pop()).match(/^(\d+(?:\.\d+)?)(KVA|KW)-([A-Za-z]+)-/i);
    const e = recsOf("uleengen").find((o) => o.n === t.n && o.kind === "engine");
    assert.ok(m && e, url);
    const figs = Object.values(e.power || {}).map((p) => p[m[2].toUpperCase() === "KVA" ? "kVA" : "kW"]);
    assert.ok(figs.includes(+m[1]), `${url}: ${JSON.stringify(e.power)}`);
    assert.equal(C.keyOf(e.makes.map((x) => x.name).join("")), C.keyOf(m[3]), url);
  }
});

test("ba bộ đọc tờ mới không nhận tờ của NCC khác", () => {
  const fmts = C.SHEET_FORMATS.filter((f) => IDS.includes(f.supplierId)).map((f) => f.supplierId);
  assert.deepEqual(fmts.sort(), ["long-gen", "mecca-power", "uleengen"]);
  for (const f of fs.readdirSync(path.join(ROOT, "cn")).filter((x) => x.endsWith(".json") && !IDS.includes(x.slice(0, -5)))) {
    const s = cn(f.slice(0, -5));
    for (const t of (s.specTables || []).filter((x) => C.isSheetNo(x.n))) for (const id of ["long-gen", "uleengen", "mecca-power"]) {
      const o = C.sheetPick(id, t.rows || []);
      assert.ok(!o || !o.genset, `${s.id} n${t.n} đọc được bằng mẫu ${id}`);
    }
  }
});

test("câu 8: tờ động cơ khác web vào cấu hình riêng, model mới là model riêng", () => {
  const rows = TM.indexOf(C.build(IDS.map((id) => S[id])), C.gensetKeyOf);
  for (const [id, g, e] of [["uleengen", "UW50GF", "WP4.1D66E200"], ["uleengen", "UY30GFS", "Y4100D"], ["long-gen", "LGXL-17", "LG490BD"]]) {
    const n = sheets(id).find((t) => t.title === `Datasheet: ${g}`).n, rs = rows.filter((r) => r.sid === id && r.uses.some((u) => u.n === n));
    assert.equal(rs.length, 1, `${id} ${g}`);
    assert.equal(rs[0].key, `${C.gensetKeyOf(g)}@${C.keyOf(e)}`);
    assert.deepEqual([...new Set(rs[0].uses.map((u) => u.n))], [n]);
  }
  const n = sheets("mecca-power")[0].n, rs = rows.filter((r) => r.sid === "mecca-power" && r.uses.some((u) => u.n === n));
  assert.equal(rs.length, 1); assert.equal(rs[0].split, false);
});
