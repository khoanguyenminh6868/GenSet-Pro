// trung-ma-30-11 (Khoa 30/11/2026 "A. 2 B1. gộp B2. ok C1. ok" + "làm cả 3 như đề xuất"): ngoại lệ / gộp TƯỜNG MINH, dữ liệu thật cn/.
//   A  googol 11 dòng "Weight (kg)" là khối lượng ĐỘNG CƠ → bỏ khỏi khối lượng tổ máy (`dropspec`), hết "cần xác nhận".
//   B1 6 nhóm đầu phát Mecc Alte chỉ khác "/", "-", "." và dấu cách → một khoá (`ALT_CELL_LIST`).
//   B2 ettes "※TCG-1000N5" giữ riêng (như "#" của stone-power); rcg "/S" ↔ "-S" Khoa giữ riêng: bộ kiểm trùng mã không còn "khac".
//   D  genlitec n1016 tỉ số nén 18.3:1 của 1104C-44TAG2 bỏ riêng; comprOff của 1104C44TAG2 chạy như 1104C44TAG1.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { modelFacts, comprOff, altOf } from "./config-bot.mjs";
import { dupKind, dupCodes } from "./spec-value-check.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const C = globalThis.GenbidCatalog;
const sup = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, "cn", `${id}.json`), "utf8"));

test("A: googol 11 tổ máy không còn khối lượng (của động cơ, Khoa chốt 30/11/2026), thông số khác của dòng giữ", () => {
  const s = sup("googol"), notes = [];
  const sets = C.gensetsOf(s, notes);
  const names = ["PTAA10V-EG620C", "PTAA10V-EG690C", "PTAA12V-EG750C", "PTAA12V-EG815C", "PTAA20V-EG1120C", "PTAA20V-EG1225C",
    "QTA16V-EG2660C", "QTA20V-EG3100D", "QTA20V-EG3200D", "QTA20V-EG3330D", "QTA20V-EG3600C"];
  for (const m of names) {
    const rows = sets.filter((g) => g.model === m);
    assert.ok(rows.length, m);
    for (const g of rows) {
      assert.ok(!(g.specs || []).some((x) => x.key === "weight"), `${m} còn khối lượng`);
      assert.ok(!(g.specs || []).some((x) => x.unconfirmed), `${m} còn cờ cần xác nhận`);
    }
  }
  assert.equal(notes.filter((x) => x.reason === "ngoại lệ theo dòng" && /googol|Weight/.test(JSON.stringify(x))).length >= 11, true);
});

test("B1: 6 nhóm Mecc Alte về một khoá; ECO40-2L / ECO40-VL (gti, không ghi cực / loại) và ECP32-2SC vẫn riêng", () => {
  const ids = ["energy-gruppi", "jet-power", "welland-power", "endress-stromerzeuger", "himoinsa-china", "gti-power"];
  const b = C.build(ids.map(sup));
  const key = (k) => b.alternators.find((a) => a.key === k);
  const sups = (k) => [...new Set((key(k)?.uses || []).map((u) => u.supplierId))].sort();
  for (const k of ["ECO402L/4C", "ECO402S/4C", "ECO403S/4C", "ECO40VL/4C", "ECP282S/4C", "ECP322S/4C"]) assert.equal(key(k), undefined, k);
  assert.deepEqual(sups("ECO402L4C"), ["energy-gruppi", "jet-power"]);
  assert.deepEqual(sups("ECO402S4C"), ["energy-gruppi", "jet-power"]);
  assert.deepEqual(sups("ECO403S4C"), ["energy-gruppi", "jet-power"]);
  assert.deepEqual(sups("ECO40VL4C"), ["energy-gruppi", "jet-power", "welland-power"]);
  assert.deepEqual(sups("ECP282S4C"), ["endress-stromerzeuger", "himoinsa-china", "welland-power"]);
  assert.deepEqual(sups("ECP322S4C"), ["endress-stromerzeuger"]);
  for (const k of ["ECO402L", "ECO40VL", "ECP322SC"]) assert.ok(key(k), k);
});

test("B1: ô thô `other` của bản ghi động cơ đi qua cùng ALT_CELL_LIST, altOf của config-bot nối được đầu phát đã gộp", () => {
  const ids = ["energy-gruppi", "jet-power", "welland-power", "endress-stromerzeuger", "himoinsa-china", "jinlongteng-fujian", "yihua-fujian"];
  const b = C.build(ids.map(sup));
  const alts = new Map(b.alternators.map((a) => [a.key, a]));
  const uses = b.engines.flatMap((e) => e.uses.map((u) => ({ ...u, engine: e.key })));
  // energy-gruppi n2008–n2011: tờ dọc (labelAltLines) ghi ô "ECO40-2S/4 C" vào `other`; trước bản sửa altOf trả null.
  const want = { 2008: ["ECO40 2S4C", "ECO402S4C"], 2009: ["ECO40 3S4C", "ECO403S4C"], 2010: ["ECO40 2L4C", "ECO402L4C"], 2011: ["ECO40 VL4C", "ECO40VL4C"] };
  for (const [n, [other, key]] of Object.entries(want)) {
    const u = uses.filter((x) => x.supplierId === "energy-gruppi" && x.n === +n);
    assert.equal(u.length, 1, `n${n}`);
    assert.equal(u[0].other, other, `n${n} other`);
    assert.equal(altOf(alts, u[0].other)?.key, key, `n${n} altOf`);
  }
  // jinlongteng n101 "UCI274C(80KW)": Khoa 30/11/2026 22:20Z cho nối (ALT_OTHER_SUP_CELLS, PR dung-tich-cot-nham): `other` = mã gộp
  // UCI274C-80KW, altOf ra khoá UCI274C80KW (trước đó null).
  const jl = uses.filter((x) => x.supplierId === "jinlongteng-fujian" && x.n === 101 && /UCI274C/.test(x.other || ""));
  assert.equal(jl.length, 4);
  for (const u of jl) { assert.equal(u.other, "UCI274C-80KW", u.genset); assert.equal(altOf(alts, u.other)?.key, "UCI274C80KW", u.genset); }
  // Mọi dòng động cơ có `other` thuộc khoá B1 đã gộp (energy-gruppi, himoinsa, welland, jet-power) đều nối được.
  const merged = new Set(["ECO402L4C", "ECO402S4C", "ECO403S4C", "ECO40VL4C", "ECP282S4C", "ECP322S4C", "ECP28M4C", "UCI274C80KW"]);
  const hit = uses.filter((u) => u.other && merged.has(C.keyOf(u.other)));
  assert.ok(hit.length >= 10);
  for (const u of hit) assert.ok(altOf(alts, u.other), `${u.supplierId} n${u.n} ${u.other}`);
  // Hai ô endress của danh sách: bản ghi đầu phát về khoá gộp (dòng động cơ endress không mang `other`).
  const endress = b.alternators.filter((a) => a.uses.some((u) => u.supplierId === "endress-stromerzeuger" && [118, 120].includes(u.n))).map((a) => a.key).sort();
  assert.deepEqual(endress, ["ECP282S4C", "ECP322S4C"]);
});

test("B2 + nhóm Khoa giữ riêng: ※ / # là dấu cố ý, rcg /S ↔ -S theo danh sách", () => {
  assert.equal(dupKind(["TCG-1000N5", "※TCG-1000N5"]), "dau-co-nghia");
  assert.equal(dupKind(["SC250E5", "SC250E5#"]), "dau-co-nghia");
  assert.equal(dupKind(["R-C1375D5/S", "R-C1375D5-S"], "genset|rcg-power|RC1375D5S"), "khoa-tach");
  assert.equal(dupKind(["R-C1375D5/S", "R-C1375D5-S"], "genset|other|RC1375D5S"), "khac");
  assert.equal(dupKind(["4HTAA4.3*G34", "4HTAA4.3-G34"]), "khac");
  const docs = [{ part: "genset", supplierId: "rcg-power", models: { a: { model: "R-C1500D5/S" }, b: { model: "R-C1500D5-S" } } }];
  assert.equal(dupCodes(docs).list[0].kind, "khoa-tach");
});

test("D: tỉ số nén 1104C-44TAG2 bỏ ô 18.3:1 của genlitec n1016; comprOff như 1104C-44TAG1", () => {
  const ids = ["genlitec", "depco-power", "fdk-energy", "powerpack", "shanhua", "weiman-fujian", "westinpower"];
  const list = ids.map(sup), cat = C.build(list);
  const facts = modelFacts(cat, list);
  const tag2 = (facts.get("engine:1104C44TAG2") || []).filter((f) => f.key === "compr"), tag1 = (facts.get("engine:1104C44TAG1") || []).filter((f) => f.key === "compr");
  assert.ok(tag2.length >= 3 && tag1.length >= 1);
  // (PDF đợt 4b: hai tờ genlitec GPP113S6 / GPP100S5 ghi 18.2:1 / 18.23:1, như 6 NCC khác: chỉ số 18.3 của n1016 phải mất)
  assert.ok(!tag2.some((f) => f.supplierId === "genlitec" && !/^18\.23?:1$/.test(String(f.value))), "còn số 18.3 của genlitec");
  assert.ok(!tag2.some((f) => /18\.3/.test(String(f.value))));
  for (const [k, ff] of [["TAG2", tag2], ["TAG1", tag1]]) {
    assert.equal(comprOff(ff, 18.2), null, `${k} 18.2`);
    assert.equal(comprOff(ff, 18.23), null, `${k} 18.23`);
    assert.ok(comprOff(ff, 18.3), `${k} 18.3 phải loại`);
    assert.ok(comprOff(ff, 17), `${k} 17 phải loại`);
  }
});
