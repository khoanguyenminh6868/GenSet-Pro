// node --test suppliers/dung-tich-cot-nham.test.mjs — dung tích ghi nhầm ô (Khoa 30/11/2026 (9) "tìm cách đọc hết thông số",
// (10) QSL9-G2 / G3), DISP_EXCEPTIONS của web/catalog.js. Mọi ca là dòng thật trong suppliers/cn + suppliers/sources.
// Kèm hai việc cùng PR: kubota n125 J324 tần số (buoc-3-to-doc-tan-so.test.mjs) và jinlongteng UCI274C(80KW) (dưới đây).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import "../web/catalog.js";

const C = globalThis.GenbidCatalog;
const real = (id) => JSON.parse(fs.readFileSync(new URL(`./cn/${id}.json`, import.meta.url), "utf8"));
const src = (id, n) => fs.readFileSync(new URL(`./sources/${id}/${n}.md`, import.meta.url), "utf8");
const spec = (r, k) => (r.specs || []).find((x) => x.key === k)?.value;
const recs = (id, notes = []) => C.fromSupplier(real(id), notes);
const eng = (id, n, notes) => recs(id, notes).filter((r) => r.kind === "engine" && r.n === n);

const MITSU = [
  // [engine, disp sau, bỏ bore?]
  ["S6R-PTA", undefined], ["S6R2-PTA", "29.96"], ["S6R2-PTAA", "29.96"], ["S12A2-PTA", "33.93"], ["S12A2-PTA2", undefined],
  ["S12H-PTA", undefined, true], ["S12R-PTA", "49.03"], ["S12R-PTA2", "49.03"], ["S12R-PTAA2", "49.03"], ["S16R-PTA", "65.37"],
  ["S16R-PTA2", "65.37"], ["S16R-PTAA2", "65.37"], ["S16R2-PTAW", "79.9"], ["S16R2-PTAW-E", undefined],
];

for (const [id, n] of [["bdadl-shanghai", 129], ["fukangsi-yangzhou", 2009]]) {
  test(`${id} n${n}: trang ghi số xi lanh dưới 排量L, dung tích dưới 机油容积L → dầu bỏ, dung tích sửa / bỏ theo (a)+(b)`, () => {
    // Tiêu đề và dòng đều 12 ô, thẳng hàng: lỗi của trang, không phải bộ đọc lệch cột.
    const head = src(id, n).split("\n").find((l) => /缸数 \| 缸径mm \| 行程mm \| 排量L \| 机油容积L/.test(l));
    assert.ok(head, "tiêu đề còn y chữ");
    const notes = [], es = eng(id, n, notes);
    for (const [model, disp, noBore] of MITSU) {
      const e = es.find((r) => r.model === model);
      assert.ok(e, model);
      const line = e.line.split("|").map((x) => x.trim());
      assert.equal(line.length - 1, head.split("|").length - 1, `${model}: số ô`);
      assert.equal(line[8], line[5], `${model}: ô 排量L = số xi lanh`);
      assert.equal(spec(e, "oil"), undefined, `${model} oil`);
      assert.equal(spec(e, "disp"), disp, `${model} disp`);
      assert.equal(spec(e, "cyl"), line[5], `${model} cyl giữ`);
      // Hai cột "缸径mm | 行程mm": một số đường kính × hành trình từ duong-kinh-hanh-trinh (Khoa 01/12/2026); trước đó chỉ ô đường kính.
      assert.equal(spec(e, "bore"), noBore ? undefined : `${line[6]} × ${line[7]}`, `${model} bore`);
      if (disp) {
        assert.equal(disp, line[9], `${model}: số sửa là ô 机油容积L của chính dòng`);
        const [b, s, z] = [+line[6], +line[7], +line[5]], geo = (Math.PI / 4) * b * b * s * z / 1e6;
        assert.ok(Math.abs(geo - +disp) / +disp <= 0.02, `${model}: (a) hình học ${geo.toFixed(2)}`);
        assert.deepEqual(e.fixed.map((f) => [f.key, f.from, f.to]), [["disp", line[5], disp]]);
      } else assert.equal(e.fixed, undefined, model);
    }
    const ex = notes.filter((x) => x.n === n && /ngoại lệ theo dòng/.test(x.reason));
    assert.ok(ex.some((x) => /^fixspec: Khoa 30\/11\/2026/.test(x.detail)) && ex.some((x) => /^dropspec: Khoa 30\/11\/2026/.test(x.detail)));
  });
}

test("(b) của fixspec: ≥ 2 NCC khác (không tính bdadl / fukangsi) ghi đúng số; S12A2-PTA2 / S16R2-PTAW-E chỉ 1 NCC → bỏ", () => {
  const cat = C.build(fs.readdirSync(new URL("./cn/", import.meta.url)).filter((f) => f.endsWith(".json")).map((f) => real(f.slice(0, -5))).filter((s) => s.status !== "incomplete"));
  const others = (model, val) => {
    const e = cat.engines.find((x) => x.key === C.keyOf(model));
    const near = (v) => Math.abs(parseFloat(String(v).replace(",", ".")) - val) / val < 0.002;
    return new Set(e.uses.filter((u) => !["bdadl-shanghai", "fukangsi-yangzhou"].includes(u.supplierId) && (u.specs || []).some((s) => s.key === "disp" && near(s.value))).map((u) => u.supplierId));
  };
  for (const [model, v] of [["S6R2-PTA", 29.96], ["S6R2-PTAA", 29.96], ["S12A2-PTA", 33.93], ["S12R-PTA", 49.03], ["S12R-PTA2", 49.03], ["S12R-PTAA2", 49.03],
    ["S16R-PTA", 65.37], ["S16R-PTA2", 65.37], ["S16R-PTAA2", 65.37], ["S16R2-PTAW", 79.9]]) assert.ok(others(model, v).size >= 2, model);
  for (const [model, v] of [["S12A2-PTA2", 33.93], ["S16R2-PTAW-E", 79.9]]) assert.equal(others(model, v).size, 1, model);
});

test("dung tích = số xi lanh do trang ghi (aoke, wintpower, mingbang): dropspec; dòng kế bên giữ", () => {
  for (const n of [134, 136]) {
    const e = eng("aoke-yangzhou", n).find((r) => r.model === "1106A-70TAG3");
    assert.equal(spec(e, "disp"), undefined);
    assert.equal(spec(e, "cyl"), "6");
    assert.equal(spec(e, "oil"), n === 134 ? undefined : "19");
  }
  const w = eng("wintpower", 109);
  for (const g of ["WT-P138", "WT-P150", "WT-P165"]) assert.equal(spec(w.find((r) => r.genset === g && r.table === 13), "disp"), undefined, g);
  assert.equal(spec(w.find((r) => r.genset === "WT-P200" && r.table === 13), "disp"), "7");          // 1106A-70TAG3 cùng bảng ghi 7: giữ
  assert.equal(spec(w.find((r) => r.genset === "WT-P150" && r.table === 14), "disp"), "7.01");       // bảng kế bên giữ
  const m = eng("mingbang-mbkl", 126);
  const at = (model) => m.find((r) => r.model === model);
  // TAG2: dòng tự khớp hình học (100 × 127 × 6 = 5,98 L ≈ 6,0): đọc như main, không ngoại lệ (soát độc lập 01/12/2026)
  assert.equal(spec(at("1106C-E66TAG2"), "disp"), "6.0"); assert.equal(spec(at("1106C-E66TAG2"), "bore"), "100*127");
  for (const x of ["1106C-E66TAG3", "1106C-E66TAG4"]) { assert.equal(spec(at(x), "disp"), undefined); assert.equal(spec(at(x), "bore"), "105*127"); }
  assert.equal(spec(at("1006TAG2"), "disp"), "6.0");                                                  // 1006TAG2 thật là 6.0 L: giữ
});

test("F3L912D huachai n112 '2.282L' và QSL9-G2 / G3 8.8 (fdk-energy, yingtai): dropspec dung tích, thông số khác giữ", () => {
  const h = eng("huachai-deutz", 112).find((r) => r.model === "F3L912D");
  assert.equal(spec(h, "disp"), undefined); assert.equal(spec(h, "bore"), "100/120"); assert.equal(spec(h, "cyl"), "3");
  for (const [n, model] of [[1020, "QSL9-G2"], [1021, "QSL9-G3"]]) {
    const es = eng("fdk-energy", n).filter((r) => r.model === model);
    assert.ok(es.length >= 1);
    for (const e of es) { assert.equal(spec(e, "disp"), undefined); assert.equal(spec(e, "bore"), "114×145"); }
  }
  assert.equal(spec(eng("fdk-energy", 1022).find((r) => r.model === "QSL9-G5"), "bore"), "114×145");
  const y = eng("yingtai-jiangsu", 101);
  for (const m of ["QSL9G2", "QSL9G3"]) { const e = y.find((r) => r.model === m); assert.equal(spec(e, "disp"), undefined, m); assert.equal(spec(e, "bore"), "114X145"); assert.equal(spec(e, "compr"), undefined); }
  assert.equal(spec(y.find((r) => r.model === "QSL9G4"), "disp"), "8.8");                           // G4 không có trong quyết định (10): giữ
});

test("rise-power CAT C1.5 / C15 không đổi (hai động cơ khác nhau; khoá tách ở tach-khoa-caterpillar.test.mjs)", () => {
  const r = eng("rise-power", 108).filter((x) => /C1\.?5$/.test(x.model));
  assert.deepEqual(r.map((x) => [x.model, spec(x, "disp")]).sort(), [["CAT C1.5", "1.5"], ["CAT C15", "15.2"], ["CAT C15", "15.2"]].sort());
});

test("jinlongteng n101: 4 dòng 'UCI274C(80KW)' nối đầu phát UCI274C-80KW (Khoa 30/11/2026); mã '(nnKW)' khác giữ như ghi", () => {
  const r = recs("jinlongteng-fujian").filter((x) => x.kind === "engine" && x.n === 101);
  const got = r.filter((x) => x.other === "UCI274C-80KW").map((x) => x.genset).sort();
  assert.deepEqual(got, ["JDC103", "JDC105", "JDC110", "JDC94"]);
  assert.ok(!r.some((x) => x.other === "UCI274C(80KW)"));
  assert.ok(r.some((x) => x.other === "UCI274D(96KW)"));
  // NCC khác ghi cùng chữ ô: luật chung không đổi (không nối).
  const fake = { ...real("jinlongteng-fujian"), id: "khac" };
  assert.ok(C.fromSupplier(fake).some((x) => x.kind === "engine" && x.other === "UCI274C(80KW)"));
});
