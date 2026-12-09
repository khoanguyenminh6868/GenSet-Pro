// node --test suppliers/codex-d-so.test.mjs — Codex review nhóm D (09/12/2026), phần đọc số / so mã của Gợi ý cấu hình:
// R228, R231, R233, R234, R235, R245, R251, R252, R255–R262. Mỗi ca đỏ trên main trước khi sửa.
import test from "node:test";
import assert from "node:assert/strict";
import { check, sizesOf, factConflicts, rowPhaseOf, freqOfHsmt, hsmtCombo, ratedPower, sheetChecks, makerAltChecks, powerChecks, fuelChecks, currentChecks, stdChecks, modelNamed } from "./config-bot.mjs";

const line = "| D-1 | 275 | 220 | WP10D264E200 | XY274K |";
const row = { supplierId: "d", n: 101, title: "Gensets 50Hz 400V", header: ["| Model | Prime kVA | Prime kW | Engine | Alternator |"], line, power: { prime: { kVA: 275, kW: 220 } } };

test("R228: the agent's met for a prime power under the HSMT's figure is lowered by the row's column", () => {
  const reqs = [{ code: "power_prime", part: "genset", item: "Công suất liên tục (Prime)", requirement: "≥ 280 kVA" }];
  const c = { checks: [{ item: "Công suất liên tục (Prime)", status: "met", offered: "Prime 275 kVA", sourceQuote: line }] };
  powerChecks(c, reqs, row);
  assert.equal(c.checks[0].status, "not_met");
  // A tolerance in the requirement keeps the agent's word.
  const c2 = { checks: [{ item: "Công suất liên tục (Prime)", status: "met" }] };
  powerChecks(c2, [{ ...reqs[0], requirement: "≥ 280 kVA ± 2%" }], row);
  assert.equal(c2.checks[0].status, "met");
  // At or above: an unclear check becomes met, a met one stays.
  const c3 = { checks: [{ item: "Công suất liên tục (Prime)", status: "unclear" }] };
  powerChecks(c3, [{ ...reqs[0], requirement: "≥ 275 kVA" }], row);
  assert.equal(c3.checks[0].status, "met");
});

test("R260: '> 100 kVA' is not met by 100 kVA", () => {
  const r100 = { ...row, line: "| D-1 | 100 | 80 | X | Y |", power: { prime: { kVA: 100, kW: 80 } } };
  const c = { checks: [{ item: "P", status: "unclear" }] };
  powerChecks(c, [{ code: "power_prime", part: "genset", item: "P", requirement: "> 100 kVA" }], r100);
  assert.equal(c.checks[0].status, "unclear");
});

test("R231: two quantities of two near sizes are two sizes", () => {
  const s = sizesOf(["2 x 100 kVA; 3 x 110 kVA"]);
  assert.deepEqual(s.map((x) => [x.kva, x.qty]), [[100, 2], [110, 3]]);
});

test("R233: bore × stroke pairs that share one figure still disagree", () => {
  const f = (v, n) => ({ key: "bore", value: v, supplierId: `s${n}`, n });
  assert.deepEqual([...factConflicts([f("140x152", 1), f("140x190", 2)]).keys()], ["bore"]);
  assert.equal(factConflicts([f("140x152mm", 1), f("140*152", 2)]).size, 0);
});

test("R234: a column cell 'Single / Three phase' gives no phase", () => {
  const u = { header: ["| Model | Phase |"], line: "| A-1 | Single / Three phase |" };
  assert.equal(rowPhaseOf(u), null);
  assert.equal(rowPhaseOf({ ...u, line: "| A-1 | Single phase |" }).phase, 1);
});

test("R235: '50 Hz / 50 Hz' is 50; '60 hertz' is 60", () => {
  assert.equal(freqOfHsmt("Tần số 50 Hz / 50 Hz"), 50);
  assert.equal(freqOfHsmt("Tần số 60 hertz"), 60);
  assert.equal(freqOfHsmt("Tần số 50/60 Hz"), null);
});

test("R251: an ambient temperature with a decimal is read", () => {
  assert.equal(hsmtCombo("Nhiệt độ môi trường 40.5 C").site?.temp, 40.5);
  assert.equal(hsmtCombo("Nhiệt độ môi trường 40,5 °C").site?.temp, 40.5);
});

test("R252: kW/rpm '1600/1500': the speed is 1500, not the power", () => {
  assert.equal(ratedPower("Prime power kW/rpm", "1600/1500").rpm, 1500);
});

test("R257 / R255: a model is named only when its code stands whole", () => {
  assert.equal(modelNamed("Model TAL-A44-J", "TAL-A44"), false);
  assert.equal(modelNamed("M100 only", "M10"), false);
  assert.equal(modelNamed("LSA 46.3 M5 hoặc tương đương", "LSA46.3M5"), true);
  assert.equal(modelNamed("Đầu phát TAL-A44", "TAL-A44"), true);
  const c = { alternator: { fromMaker: true, model: "TAL-A44", make: "Leroy Somer", kva: 300, rating: "Continuous", src: { supplierId: "ls", n: 1001, lines: [] } }, checks: [] };
  makerAltChecks(c, [{ code: "alt_model", item: "Model đầu phát", requirement: "TAL-A44-J" }], { makes: [] });
  assert.equal(c.checks.find((x) => x.item === "Model đầu phát").status, "unclear");
});

test("R256: an alternator requirement in kW only is not met by default", () => {
  const c = { alternator: { fromMaker: true, model: "TAL-A44", make: "Leroy Somer", kva: 100, rating: "Continuous", src: { supplierId: "ls", n: 1001, lines: [] } }, checks: [] };
  makerAltChecks(c, [{ code: "alt_power", item: "Công suất đầu phát", requirement: "≥ 200 kW" }], { makes: [] });
  assert.equal(c.checks.find((x) => x.item === "Công suất đầu phát"), undefined);
});

test("R262: '≥ 1.500 kVA' is one thousand five hundred, not 1,5", () => {
  for (const req of ["≥ 1.500 kVA", "≥ 1,500 kVA"]) {
    const c = { checks: [{ item: "Công suất đầu phát", status: "unclear" }] };
    sheetChecks(c, [{ code: "alt_power", item: "Công suất đầu phát", requirement: req }], { sheet: { model: "G-1", supplierId: "g", n: 1001, quotes: [] }, facts: [{ key: "altKva", label: "Prime power", value: "100", line: "| Prime power | 100 kVA", n: 1001 }] });
    assert.equal(c.checks[0].status, "unclear", req);
  }
});

test("R258: '400/690 V' is not met by a 400 V row", () => {
  const c = { checks: [{ item: "Điện áp", status: "unclear" }] };
  stdChecks(c, [{ code: "voltage", part: "genset", item: "Điện áp", requirement: "400/690 V" }], row);
  assert.equal(c.checks[0].status, "unclear");
});

test("R259: '< 75 L/h' is not met by 75 L/h", () => {
  const r = { ...row, specs: [{ key: "fuel", label: "Fuel consumption 100% (L/h)", value: "75" }] };
  const c = { checks: [{ item: "Tiêu hao", status: "unclear" }] };
  fuelChecks(c, [{ code: "fuel_consumption", part: "genset", item: "Tiêu hao", requirement: "< 75 L/h" }], r);
  assert.equal(c.checks[0].status, "not_met");
});

test("R261: the current is not computed at the HSMT's 400 V from a 480 V row", () => {
  const r = { ...row, title: "Gensets 60Hz 480V", power: { prime: { kVA: 100, kW: 80 } }, line: "| D-1 | 100 | 80 | X | Y |" };
  const c = { checks: [{ item: "Dòng điện", status: "unclear" }] };
  currentChecks(c, [{ code: "current", part: "genset", item: "Dòng điện", requirement: "≥ 140 A, 400 V" }], r);
  assert.equal(c.checks[0].status, "unclear");
});
