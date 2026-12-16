// Ô điều tốc "MECH" / "Mech" (cơ khí) và "ECM" (điện tử) (tecgen-mech, Khoa duyệt 16/12/2026 cau-hoi tecgen-to-sot C1): SPEC.gov.ok của
// web/catalog.js nhận cả ô đúng một chữ đó; kiểu điều tốc của Ô nguồn đọc bằng SW.govCell. Chữ HSMT vẫn đọc bằng govKind / govWant (không đổi).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { sheetRowFacts } from "./config-bot.mjs";
import * as SW from "./spec-wants.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url)), SRC = path.join(HERE, "sources");
const C = globalThis.GenbidCatalog;
const CELL = /\|\s*(mech|ecm)\s*(\||$)/i;

test("SPEC.gov.ok: nhận ô trọn MECH / Mech / ECM, không nhận chữ khác", () => {
  for (const v of ["MECH", "Mech", "mech", " MECH ", "ECM"]) assert.ok(C.SPEC.gov.ok.test(v), v);
  for (const v of ["M", "E", "MEC", "ECMS", "Mech pump", "N/A"]) assert.ok(!C.SPEC.gov.ok.test(v), v);
  for (const v of ["Electronic", "Mechanical", "Electronic ECM"]) assert.ok(C.SPEC.gov.ok.test(v), v); // như cũ
});

test("govCell đọc ô nguồn; govKind / govWant (chữ HSMT) không đổi", () => {
  assert.equal(SW.govCell("MECH"), "m");
  assert.equal(SW.govCell("Mech"), "m");
  assert.equal(SW.govCell("ECM"), "e");
  assert.equal(SW.govCell("Electronic"), "e");
  assert.equal(SW.govCell("Mechanical"), "m");
  assert.equal(SW.govCell("Mech pump"), null); // không phải trọn ô
  for (const v of ["MECH", "Mech", "ECM"]) { assert.equal(SW.govKind(v), null, v); assert.equal(SW.govWant(v), null, v); }
  assert.equal(SW.fitOf("governor", "m", "Mech"), true);
  assert.equal(SW.fitOf("governor", "e", "MECH"), false);
  assert.equal(SW.fitOf("governor", "e", "ECM"), true);
  assert.deepEqual(SW.govRead([{ key: "gov", value: "MECH" }, { key: "gov", value: "ECM" }]).map((g) => g.kind), ["m", "e"]);
});

test("sheet-rows-tecgen.json: các dòng điều tốc MECH / Mech / ECM vào modelFacts, giá trị là ô nguyên văn", () => {
  const T = sheetRowFacts({ sourcesDir: SRC }).filter((f) => f.supplierId === "tecgen-fujian" && f.byHand === "tecgen-to-sot");
  const g = T.filter((f) => f.key === "gov" && /^\s*(mech|ecm)\s*$/i.test(f.value));
  assert.ok(g.length >= 76, `${g.length}`);
  for (const f of g) { assert.ok(CELL.test(f.line), f.line); assert.ok(/gov|调速/i.test(f.line), f.line); assert.ok(SW.govCell(f.value), f.value); }
  const by = (v) => g.filter((f) => f.value.trim() === v).length;
  assert.ok(by("MECH") > 0 && by("Mech") > 0 && by("ECM") > 0, `${by("MECH")} ${by("Mech")} ${by("ECM")}`);
});
