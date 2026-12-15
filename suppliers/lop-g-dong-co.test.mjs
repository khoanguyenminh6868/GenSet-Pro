// node --test suppliers/lop-g-dong-co.test.mjs — lớp ổn tần ISO 8528-5 của ĐỘNG CƠ (lop-g-dong-co, Khoa duyệt 15/12/2026 cau-hoi
// on-ap-on-tan-sua C2; chồng #1771): trường engine.governing_class (khoá `govClass`), bộ đọc câu CAT.govClassOf, fact modelFacts, vế
// "lớp G tờ động cơ" của luật ổn tần (spec-wants fregNoteOf). Ca soát: FG Wilson tờ tổ máy G3 ↔ tờ Perkins động cơ G2.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import * as SW from "./spec-wants.mjs";
import { specRowCells, modelFacts, GOV_CLASS_KEY } from "./config-bot.mjs";
import { makerSheet } from "./maker-datasheets.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
for (const f of ["conversions.js", "catalog.js", "spec-norm.js"]) await import(pathToFileURL(path.join(ROOT, "..", "web", f)).href);
const C = globalThis.GenbidCatalog;
const J = (id, dir = "cn") => JSON.parse(fs.readFileSync(path.join(ROOT, dir, `${id}.json`), "utf8"));
const src = (id, n) => fs.readFileSync(path.join(ROOT, "sources", id, `${n}.md`), "utf8");
const FIELDS = JSON.parse(fs.readFileSync(path.join(ROOT, "spec-fields.json"), "utf8"));

test("govClassOf: chỉ câu nêu rõ ISO 8528-5 + lớp G của bộ điều tốc", () => {
  const g = (l) => C.govClassOf(l)?.value ?? null;
  assert.equal(g("Governing to ISO 8528-5 class G2 with isochronous capability"), "G2");
  assert.equal(g("l\tGoverning to ISO 8528-5 class G3 with isochronous capability"), "G3"); // dấu đầu dòng của PDF
  assert.equal(C.govClassOf("l\tGoverning to ISO 8528-5 class G3 with isochronous capability").quote, "Governing to ISO 8528-5 class G3 with isochronous capability");
  assert.equal(g("Electronic governing (conforms to Class G3 ISO 8528-5)"), "G3");
  assert.equal(g("| Governor steady state speed stability at constant load (ISO 8528-5 Class G3)2 | ≤ +/- 0.5 %"), "G3");
  // Không đọc: hai lớp, năng lực nhận tải, câu của tổ máy, không nói điều tốc, câu PDF hai cột bị cắt, kiểu điều tốc trơn, thiếu "-5".
  for (const l of [
    "| NFPA110 Type 10 and ISO 8528-5 G2 and G3 | no matter the demands of the application or the",
    "Maximised productivity by achieving key power nodes with ISO 8528-5 Class G3 load acceptance.",
    "| • | The generator set complies with ISO 8528-5, Class G2 or G3",
    "ØThe generator set complies with ISO 8528-5, Class G3",
    "| - G3 Class(ISO 8528-5) | - 50/60 Hz switchable",
    "accordance with ISO 8528-5 G3.",
    "| Governor | Electronic",
    "| Governing Class | ISO 8528 G3",
    "| Governing to ISO 8528-5 class G2 with isochronous | capability",
  ]) assert.equal(g(l), null, l);
});

test("trường engine.governing_class: khoá govClass của phần động cơ, enum G1–G4, KHÁC genset.iso8528_class", () => {
  const f = FIELDS.parts.engine.find((x) => x.id === "governing_class");
  assert.ok(f);
  assert.equal(f.key, "govClass");
  assert.deepEqual(f.values, ["G1", "G2", "G3", "G4"]);
  assert.equal(C.SPEC.govClass.scope, "engine");
  assert.equal(GOV_CLASS_KEY, "govClass");
  // Nhãn không khớp gì: không bảng nào ra khoá này theo nhãn (chỉ govClassOf).
  assert.notEqual(C.specKey("Governing to ISO 8528-5 class G2 with isochronous capability"), "govClass");
  assert.equal(FIELDS.parts.genset.find((x) => x.id === "iso8528_class").key, "iso8528");
});

test("bảng tờ lưu: 28 bảng Perkins + 1 Baudouin có dòng câu, nguyên văn nguồn; makerSheet dựng lại giữ dòng đó", () => {
  const rowsOf = (id, dir) => (dir === "cn" ? J(id).specTables : J(id, dir)).flatMap((t) => t.rows.filter((r) => C.govClassOf(r)).map((r) => [t.n, C.govClassOf(r).value]));
  const pk = rowsOf("perkins", "cn");
  assert.equal(pk.length, 28);
  assert.deepEqual(pk.filter(([, v]) => v === "G3").map(([n]) => n).sort((a, b) => a - b), [115, 116, 1014, 1015, 1040, 1045, 1049, 1052, 1056, 1069, 1087, 1088]);
  assert.equal(rowsOf("perkins", "datasheets").length, 24); // tờ PDF; trang sản phẩm 115 / 116 / 2005 / 2006 chỉ ở cn/
  // Bảng "… — Perkins" do perkins-sheets.mjs sinh (#1696): câu lớp G nằm ngoài mục "Theo từng mã", `govRows` thêm cho tờ MỘT mã chưa có
  // câu ở bảng cũ (lop-g-con-sot, điều phối duyệt 16/12/2026; cau-hoi lop-g-dong-co C4): 2506C-E15TAG1–4 (G3), 4006-23TAG2A / 3A / 4 (G2).
  assert.deepEqual(J("perkins").specTables.filter((t) => / — Perkins$/.test(t.title) && t.rows.some((r) => C.govClassOf(r))).map((t) => t.n).sort((a, b) => a - b), [1014, 1015, 1087, 1088, 1093, 1094, 1095, 1096, 1097]);
  assert.deepEqual(rowsOf("baudouin", "cn"), [[1021, "G3"]]);
  assert.deepEqual(rowsOf("baudouin", "datasheets"), [[1021, "G3"]]);
  // 404J-E22TAG n106 ("… Class G3 load acceptance") và 5000 Series n1060 / 1061 / 1064 ("G2 and G3"): không thêm.
  for (const n of [106, 1060, 1061, 1064]) assert.ok(!pk.some(([m]) => m === n), `n${n}`);
  // makerSheet trên chữ PDF: giữ câu (bỏ dấu đầu dòng "l\t").
  assert.ok(makerSheet(src("perkins", 1042).split("\n").slice(4).join("\n")).rows.includes("Governing to ISO 8528-5 class G2 with isochronous capability"));
});

const SUPS = ["perkins", "baudouin", "fg-wilson"].map((id) => J(id));
const CATB = C.build(SUPS), FACTS = modelFacts(CATB, SUPS);
const gc = (k) => (FACTS.get(`engine:${k}`) || []).filter((f) => f.key === "govClass");

test("modelFacts: fact govClass của tờ hãng đúng một model; câu không thành fact điều tốc", () => {
  assert.deepEqual(gc("2206AE13TAG5").map((f) => [f.supplierId, f.n, f.value, !!f.sheet]), [["perkins", 1067, "G2", true]]);
  assert.deepEqual(gc("2506AE15TAG2").map((f) => f.value), ["G3"]);
  assert.deepEqual(gc("6M31G825/5").map((f) => [f.supplierId, f.n, f.value]), [["baudouin", 1021, "G3"]]);
  // Tên dòng máy trên trang sản phẩm (1104D-E44TG, 4016-61TRG) không gán cho mã con (1104D-E44TG1, 4016-61TRG3): không suy.
  assert.deepEqual(gc("1104DE44TG1"), []);
  assert.deepEqual(gc("401661TRG3"), []);
  // Dòng câu không vào khoá điều tốc (specKey đọc "Governing …" là gov).
  for (const list of FACTS.values()) for (const f of list) if (f.key === "gov") assert.ok(!C.govClassOf(f.line || ""), f.line);
});

test("ổn tần: FG Wilson tờ tổ máy G3 ↔ Perkins tờ động cơ G2 → 'nguồn ghi khác lớp' (cần xác nhận)", () => {
  const e = CATB.engines.find((x) => x.key === "2206AE13TAG5");
  const u = e.uses.find((x) => x.supplierId === "fg-wilson" && x.n === 1052);
  assert.ok(u, "dòng fg-wilson n1052");
  const a = CATB.alternators.find((x) => x.uses.some((y) => y.supplierId === "fg-wilson" && y.n === 1052));
  const row = specRowCells(u, a);
  assert.deepEqual(row.filter((c) => c.key === "iso8528").map((c) => c.value), ["G3"]);
  const ef = FACTS.get("engine:2206AE13TAG5");
  const note = SW.fregNoteOf(0.5, row, ef);
  assert.match(note, /cần xác nhận/);
  assert.match(note, /nguồn ghi khác lớp: tổ máy G3, năng lực điều tốc động cơ G2/);
  const r = SW.scoreRow({ freg: 0.5 }, ef, null, { row });
  assert.equal(r.score, 0); // ổn tần chưa chấm điểm
  assert.ok(r.info.some((x) => /nguồn ghi khác lớp/.test(x)));
  // Tổ máy không ghi lớp: lớp tờ động cơ, ghi rõ chưa phải lớp tổ máy.
  assert.match(SW.fregNoteOf(0.5, [], ef), /tổ máy không ghi, năng lực điều tốc động cơ ISO 8528-5 G2 \(chưa phải lớp của tổ máy\)/);
  // Cùng lớp: không báo khác lớp.
  assert.doesNotMatch(SW.fregNoteOf(0.5, [{ key: "iso8528", value: "G2" }], ef), /khác lớp/);
});
