// node --test suppliers/sua-nho-1412-b.test.mjs — sua-nho-1412-b (Khoa duyệt 14/12/2026, brief điều phối; báo cáo
// nghiem-thu/sua-nho-1412-b.md nhánh dieu-phoi). Mỗi mục một ngoại lệ TƯỜNG MINH, có ca âm:
// (1) genlitec n1041 GSC20S6-II: ô "80 x100" sai → SHEET_BORE_ONLY chỉ bỏ ô nòng / hành trình, giữ 4 xi lanh và 2.3 L;
// (2) westinpower n1118 TP220TS (bảng tờ cũ, link 50 Hz mà chữ tờ 60 Hz 277/480 V): bỏ bảng + nguồn;
// (3) deman-power: 9 dòng PDF tách hai dòng chỉ có standby ghép lại (`joins` của catalog-text, đúng 9 cặp; luật chung không đổi);
// (4) / (5) deman: 6 mã WP4D / WP6D không hãng, 4 dòng sai đơn vị bỏ — đã có trên main, chỉ khoá lại;
// (6) koten-power: tờ khác tần số là cấu hình riêng (SHEET_VARIANT + FREQ_CONFIG của sheet-datasheets, chỉ koten).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(ROOT, "..", "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const { CATALOG_TEXT, readCatalog } = await import("./catalog-text.mjs");
const { SHEET_VARIANT, FREQ_CONFIG, sheetTake } = await import("./sheet-datasheets.mjs");
const cn = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, "cn", `${id}.json`), "utf8"));
const spec = (r, k) => (r.specs || []).filter((s) => s.key === k).map((s) => s.value);

test("(1) genlitec n1041 GSC20S6-II 4Z2.3-G21: bỏ riêng ô \"80 x100\", giữ 4 xi lanh + 2.3 L; ô đổi chữ thì luật bỏ cả ba như cũ", () => {
  const s = cn("genlitec");
  const e = C.fromSupplier(s).filter((r) => r.n === 1041 && r.kind === "engine");
  assert.equal(e.length, 1);
  assert.deepEqual([spec(e[0], "cyl"), spec(e[0], "disp"), spec(e[0], "bore")], [["4"], ["2.3"], []]);
  assert.ok(s.specTables.find((t) => t.n === 1041).rows.includes("| Bore x Stroke (mm) | 80 x100"), "dòng tờ giữ nguyên văn");
  const s2 = { ...s, specTables: s.specTables.map((t) => (t.n === 1041 ? { ...t, rows: t.rows.map((r) => (r === "| Bore x Stroke (mm) | 80 x100" ? "| Bore x Stroke (mm) | 80 x 100" : r)) } : t)) };
  const e2 = C.fromSupplier(s2).find((r) => r.n === 1041 && r.kind === "engine");
  assert.deepEqual([spec(e2, "cyl"), spec(e2, "disp"), spec(e2, "bore")], [[], [], []], "ca âm: ngoại lệ hết hiệu lực");
});

test("(2) westinpower: bảng tờ cũ n1118 TP220TS đã bỏ (bảng, nguồn, tệp, datasheets/); tờ TP220TS 60 Hz n1125 / n1128 còn", () => {
  const s = cn("westinpower");
  const url = "https://power-gensets.com/pdf/50Hz/TP/TP220/TP220TS.pdf";
  assert.ok(!s.specTables.some((t) => t.n === 1118) && !s.sources.some((x) => x.n === 1118 || x.url === url));
  assert.ok(!fs.existsSync(path.join(ROOT, "sources", "westinpower", "1118.md")));
  const ds = JSON.parse(fs.readFileSync(path.join(ROOT, "datasheets", "westinpower.json"), "utf8"));
  assert.ok(!ds.some((t) => t.n === 1118 || t.url === url));
  const recs = C.fromSupplier(s).filter((r) => r.genset === "TP220TS" && r.kind === "engine");
  assert.deepEqual(recs.map((r) => [r.n, r.freq]).sort(), [[1125, 60], [1128, 60]]);
});

const DM = CATALOG_TEXT["deman-power"];
const pdfText = (n) => fs.readFileSync(path.join(ROOT, "sources", "deman-power", `${n}.md`), "utf8").split("\n--- Toàn bộ chữ của PDF ---\n")[1];
const JOINED = [
  [5001, "| DM250C | 250kVA | 200kW | / | / | 6CTAA8.3-G9 | 6"],
  [5002, "| DM450C | 450kVA | 360kW | / | / | NTAA855-G7A | 6"], [5002, "| DM650C | 650kVA | 520kW | / | / | KTA19-G8 | 6"],
  [5002, "| DM688C | 688kVA | 550kW | / | / | KTAA19-G6A | 6"], [5002, "| DM275C | 275kVA | 220kW | / | / | 6CTAA8.3-G9 | 6"],
  [5002, "| DM275C | 275kVA | 220kW | / | / | NT855-GA | 6"], [5002, "| DM750C | 750kVA | 600kW | / | / | KTAA19-G6A | 6"],
  [5003, "| DM1250C | 1250kVA | 1000kW | / | / | KTA38-G9 | 12"], [5003, "| DM1375C | 1375kVA | 1100kW | / | / | KTA38-G9 | 12"],
];

test("(3) deman: đúng 9 cặp dòng tách ghép lại (chỉ standby, \"/\" giữ ở ô prime), bảng lưu = đọc lại chữ PDF", () => {
  const s = cn("deman-power");
  assert.equal(DM.flatMap((x) => x.joins || []).length, 9);
  const all = s.specTables.filter((t) => t.n >= 5001 && t.n <= 5003).flatMap((t) => t.rows.map((r) => [t.n, r]));
  const got = all.filter(([, r]) => r.includes("| / | / |"));
  assert.deepEqual(got.sort(), JOINED.slice().sort());
  // hai dòng nguồn có trong chữ PDF, dòng sau NGAY dưới dòng trước
  for (const j of DM.flatMap((x) => x.joins || [])) {
    const n = 5001 + DM.findIndex((x) => (x.joins || []).includes(j)), L = pdfText(n).split("\n").map((l) => l.trim());
    assert.ok(L.some((l, i) => l === j.first && L[i + 1] === j.second), `${j.first} + ${j.second}`);
  }
  const recs = C.fromSupplier(s).filter((r) => r.line && r.line.includes("| / | / |"));
  assert.equal(recs.length, 9);
  for (const r of recs) {
    const c = r.line.split("|").map((x) => x.trim());
    assert.deepEqual(r.power, { standby: { kVA: parseFloat(c[2]), kW: parseFloat(c[3]) } }, r.line);
    assert.equal(r.model, c[6]);
    assert.deepEqual(r.makes.map((m) => m.name), ["Cummins"]);
  }
  // câu trích nguồn có dòng ghép (verify đòi số của productLines trong câu trích)
  for (const [n, row] of JOINED) assert.ok(s.sources.find((x) => x.n === n).quote.includes(row), row);
});

test("(3) ca âm: dòng tách không có trong `joins`, hay hai dòng không liền nhau, vẫn bị bỏ như luật catalog-text", () => {
  const f = DM.find((x) => x.file === "30kW-200kW"), s0 = f.sections[0];
  const text = [s0.start, ...s0.head.slice(1), "| DM250C | 250kVA | 200kW", "| / | / | 6CTAA8.3-G9 | 6", "| Contact | us",
    "| DM999C | 999kVA | 799kW", "| / | / | 6CTAA8.3-G9 | 6", "| Contact | us",
    "| DM250C | 250kVA | 200kW", "| Contact | us", "| / | / | 6CTAA8.3-G9 | 6"].join("\n");
  const r = readCatalog({ ...f, sections: [s0] }, text, "x");
  assert.deepEqual(r.tables[0].rows, ["| DM250C | 250kVA | 200kW | / | / | 6CTAA8.3-G9 | 6"]);
  assert.ok(r.dropped.some((d) => d.line === "| DM999C | 999kVA | 799kW"), "cặp không có trong danh sách: bỏ");
  assert.equal(r.dropped.filter((d) => d.line === "| DM250C | 250kVA | 200kW").length, 1, "hai dòng không liền nhau: bỏ");
  // mục khác (60 Hz) của cùng PDF không ghép cặp của mục 50 Hz
  const s1 = f.sections[1], t2 = [s1.start, ...s1.head.slice(1), "| DM250C | 250kVA | 200kW", "| / | / | 6CTAA8.3-G9 | 6"].join("\n");
  assert.equal(readCatalog({ ...f, sections: [s1] }, t2, "x").tables.length, 0);
});

test("(4) / (5) deman (đã có trên main): 6 mã WP4D / WP6D mục Deutz không hãng; 4 dòng sai đơn vị không vào bảng", () => {
  const s = cn("deman-power"), recs = C.fromSupplier(s);
  const wp = recs.filter((r) => /^WP[46]D/.test(r.model || ""));
  assert.equal(wp.length, 6);
  for (const r of wp) assert.deepEqual(r.makes, [], r.genset);
  const rows = s.specTables.flatMap((t) => t.rows);
  for (const x of ["| DM388C | 388VA |", "| DM413C | 413VA |", "| DM358V | 358VA |", "| DM650V | 550kVA | 550kW |"]) assert.ok(!rows.some((r) => r.startsWith(x)), x);
});

test("(6) koten: tờ khác tần số là cấu hình riêng (KDY-100/S 50 + 60 Hz, KDY-70/S 50 Hz); chỉ koten", () => {
  const o = (genset, engine, freq) => ({ genset, engine, freq });
  assert.equal(SHEET_VARIANT["koten-power"](o("KDY-100/S", "LR4M3L-D", 50)), "50");
  assert.notEqual(SHEET_VARIANT["koten-power"](o("KDY-100/S", "LR4M3L-D", 50)), SHEET_VARIANT["koten-power"](o("KDY-100/S", "LR4M3L-D", 60)));
  // tờ tự mâu thuẫn tần số (n1009: đầu 50Hz, dòng 60/1800): bộ đọc không cho tần số → khoá không có tần số
  assert.equal(SHEET_VARIANT["koten-power"](o("KDY-70/S", "LR4B3Z-D", undefined)), "");
  assert.deepEqual([...FREQ_CONFIG], ["koten-power"]);
  const sets = new Map([[C.gensetKeyOf("KDY-70/S"), [{ kind: "engine", model: "LR4B3Z-D", freq: 60, n: 158 }]]]);
  assert.deepEqual(sheetTake(sets, o("KDY-70/S", "LR4B3Z-D", 50), "", "koten-power").take, true);
  assert.equal(sheetTake(sets, o("KDY-70/S", "LR4B3Z-D", 50), "", "koten-power").kind, "cau-hinh-rieng");
  // ca âm: NCC khác (hay không truyền id) vẫn không nạp tờ khác tần số web
  assert.equal(sheetTake(sets, o("KDY-70/S", "LR4B3Z-D", 50), "", "westinpower").take, false);
  assert.equal(sheetTake(sets, o("KDY-70/S", "LR4B3Z-D", 50), "").take, false);
  assert.equal(SHEET_VARIANT["kente-power"], undefined);
  // dữ liệu: 3 tờ nạp, cùng URL + cùng n với bảng tờ cũ (0 bản ghi) mà chúng thay
  const s = cn("koten-power"), recs = C.fromSupplier(s);
  const want = { 1008: ["KDY-70/S", "LR4B3Z-D", 50, "50HZ%20YTO%2065KVA"], 1023: ["KDY-100/S", "LR4M3L-D", 50, "50HZ%20YTO%20100KVA"], 1024: ["KDY-100/S", "LR4M3L-D", 60, "60HZ%20YTO%20100KVA"] };
  for (const [n, [g, e, f, u]] of Object.entries(want)) {
    const t = s.specTables.filter((x) => x.n === +n);
    assert.equal(t.length, 1);
    assert.equal(t[0].title, `Datasheet: ${g}`);
    assert.ok(s.sources.find((x) => x.n === +n).url.includes(u));
    const r = recs.filter((x) => x.n === +n && x.kind === "engine");
    assert.deepEqual(r.map((x) => [x.genset, x.model, x.freq]), [[g, e, f]], `n${n}`);
  }
  // tờ n1009 (KDY-70/S, tự mâu thuẫn tần số) vẫn không có công suất / tần số
  const r9 = recs.find((x) => x.n === 1009 && x.kind === "engine");
  assert.equal(r9.genset, "KDY-70/S"); assert.equal(r9.power, null); assert.equal(r9.freq ?? null, null);
});
