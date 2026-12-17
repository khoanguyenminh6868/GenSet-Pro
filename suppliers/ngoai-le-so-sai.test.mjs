// node --test suppliers/ngoai-le-so-sai.test.mjs — ngoai-le-so-sai (Khoa duyệt 17/12/2026): ô nguồn tự ghi sai bỏ bằng ngoại lệ TƯỜNG MINH
// (dropspec của DISP_EXCEPTIONS, dòng nguồn giữ, không ghi số thay): dung tích QSL9-G3 "8.8" (legapower n104, mecca n134), QSK60-G5 "50.3"
// (mecca n134), xi lanh mecca n102 MC94C QSB3.9-G3 "6L"; và dòng "| Weight | 130 kg" của LP322EVG1 bỏ khỏi bảng lister-petter n1018
// (tệp nguồn giữ; trùng y LP311EVG1 n1012). Mỗi ca là dòng thật trong suppliers/cn.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import "../web/catalog.js";

const C = globalThis.GenbidCatalog;
const real = (id) => JSON.parse(fs.readFileSync(new URL(`./cn/${id}.json`, import.meta.url), "utf8"));
const spec = (r, k) => (r.specs || []).find((x) => x.key === k)?.value;
const eng = (id, n) => C.fromSupplier(real(id), []).filter((r) => r.kind === "engine" && r.n === n);

test("legapower n104 C275 / C316 QSL9-G3: dung tích 8.8 bỏ (C316 ghi y chữ ở hai bảng 60 Hz: một bản ghi + `also`); xi lanh giữ", () => {
  const e = eng("legapower", 104).filter((r) => r.model === "QSL9-G3");
  assert.deepEqual(e.map((r) => r.genset).sort(), ["C275", "C316"]);
  assert.equal(e.find((r) => r.genset === "C316").also.length, 1);
  for (const r of e) { assert.equal(spec(r, "disp"), undefined, r.genset); assert.equal(spec(r, "cyl"), "6L", r.genset); }
  // dòng khác cùng bảng giữ dung tích
  assert.ok(eng("legapower", 104).some((r) => r.model !== "QSL9-G3" && spec(r, "disp") != null));
});

test("mecca n134: MC275C / MC316C (QSL9-G3 8.8) và MC2200C (QSK60-G5 50.3) bỏ dung tích; dòng khác giữ", () => {
  const e = eng("mecca-power", 134);
  for (const [g, m] of [["MC275C", "QSL9-G3"], ["MC316C", "QSL9-G3"], ["MC2200C", "QSK60-G5"]]) {
    const r = e.find((x) => x.genset === g && x.model === m);
    assert.ok(r, g);
    assert.equal(spec(r, "disp"), undefined, g);
    assert.ok(spec(r, "cyl"), g);
  }
  // MC2200C bản QSK60-G4 (dòng khác) giữ 60.2
  assert.equal(spec(e.find((r) => r.genset === "MC2200C" && r.model === "QSK60-G4"), "disp"), "60.2");
});

test("mecca n102 MC94C: dòng QSB3.9-G3 bỏ xi lanh 6L, giữ dung tích 3.9 và điều tốc ECM", () => {
  const e = eng("mecca-power", 102).filter((r) => r.genset === "MC94C");
  const q = e.find((r) => r.model === "QSB3.9-G3");
  assert.equal(spec(q, "cyl"), undefined);
  assert.equal(spec(q, "disp"), "3.9");
  assert.equal(spec(q, "gov"), "ECM");
});

test("lister-petter n1018: bảng không còn dòng Weight 130 kg (tệp nguồn giữ); n1012 LP311EVG1 giữ dòng của nó", () => {
  const s = real("lister-petter");
  const t18 = s.specTables.filter((t) => t.n === 1018), t12 = s.specTables.filter((t) => t.n === 1012);
  assert.equal(t18.length, 1);
  assert.ok(!t18[0].rows.some((l) => /^\| Weight \|/.test(l)));
  assert.ok(t12[0].rows.includes("| Weight | 130 kg"));
  assert.ok(fs.readFileSync(new URL("./sources/lister-petter/1018.md", import.meta.url), "utf8").split(/\r?\n/).includes("| Weight | 130 kg"));
  const ds = JSON.parse(fs.readFileSync(new URL("./datasheets/lister-petter.json", import.meta.url), "utf8"));
  assert.ok(!ds.find((t) => t.n === 1018).rows.some((l) => /^\| Weight \|/.test(l)));
});
