// Dung tích hai đơn vị "9.3 (567.5)" dưới nhãn "litres (in3)" / "L (cu in)" của tờ hãng (soát #1365 N2):
// bộ đọc nhận ô, số là LÍT nguồn ghi (số đầu), không quy đổi. Dòng lấy nguyên văn từ sources/perkins, sources/john-deere-power.
import test from "node:test";
import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { modelFacts } from "./config-bot.mjs";

const CAT = globalThis.GenbidCatalog, SN = globalThis.GenbidSpecNorm;
const CN = path.join(path.dirname(fileURLToPath(import.meta.url)), "cn");
const load = (id) => JSON.parse(fs.readFileSync(path.join(CN, `${id}.json`), "utf8"));

test("dispTwo: chỉ khi nhãn nêu lít rồi inch khối và ô đúng dạng 'a (b)'", () => {
  assert.equal(CAT.dispTwo("Displacement, litres (in3)", "9.3 (567.5)"), "9.3");
  assert.equal(CAT.dispTwo("Displacement – L (cu in)", "6.8 (415)"), "6.8");
  assert.equal(CAT.dispTwo("Displacement - L (cu in)", "4.5 (275)"), "4.5");
  assert.equal(CAT.dispTwo("Displacement, litres (in3)", "0.7 (46.5) | 1.1 (69)"), null);
  assert.equal(CAT.dispTwo("Displacement, cu in (L)", "415 (6.8)"), null);
  assert.equal(CAT.dispTwo("Displacement", "9.3 (567.5)"), null);
});

test("spec-norm: nhãn 'litres (in3)' không đổi số lít như inch khối", () => {
  for (const [label, value, num] of [["Displacement, litres (in3)", "9.3 (567.5)", 9.3], ["Displacement – L (cu in)", "6.8 (415)", 6.8], ["Displacement, litres (in3)", "9.3", 9.3]]) {
    const n = SN.normalize({ key: "disp", label, value });
    assert.deepEqual([n.num, n.unit, n.missing, n.conv], [num, "L", [], undefined], `${label} | ${value}`);
  }
});

test("spec-norm: số trơ ≥ 100 dưới 'litres (in3)' không là lít (soát #1389 K3)", () => {
  const n = SN.normalize({ key: "disp", label: "Displacement, litres (in3)", value: "567.5" });
  assert.notEqual(n.unit, "L");
  assert.ok(n.missing.includes("unit"));
  assert.equal(SN.normalize({ key: "disp", label: "Displacement, litres (in3)", value: "45.84" }).unit, "L");
});

test("tờ hãng: dung tích vào fact động cơ", () => {
  const sups = ["perkins", "john-deere-power"].map(load);
  const facts = modelFacts(CAT.build(sups), sups);
  for (const [m, value] of [["1706J-E93TAG1", "9.3 (567.5)"], ["5012AC-E46TAG1", "45.84 (2797.3)"], ["904J-E36TAG3", "3.6 (219.7)"], ["6068HFG05", "6.8 (415)"], ["4045HFG82", "4.5 (275)"]]) {
    const got = (facts.get(`engine:${CAT.keyOf(m)}`) || []).filter((f) => f.key === "disp").map((f) => f.value);
    assert.ok(got.includes(value), `${m}: ${got}`);
  }
});

test("tờ 4008TAG lấy từ allight.com đã rút (Khoa 09/12/2026)", () => {
  const s = load("perkins");
  assert.ok(!s.sources.some((x) => /allight\.com/.test(x.url)));
  assert.ok(!s.specTables.some((t) => t.n === 1051));
});
