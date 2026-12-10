// node --test suppliers/codex-d-tan-so.test.mjs — Khoa 10/12/2026 (soát #1456 lần 2: IB2200094981 sanq KTA19G3 550 kVA 60 Hz lên hạng 1):
// HSMT không nêu tần số → mặc định 50 Hz: máy 60 Hz xếp SAU máy 50 Hz, không bị loại.
import test from "node:test";
import assert from "node:assert/strict";
import { candidates, hintsOf, cnSuppliers, freqSilentOf } from "./config-bot.mjs";

const C = globalThis.GenbidCatalog;
const t = (hz, row) => [{ n: 101, title: `Gensets ${hz}Hz`, header: ["| Model | Prime kVA | Prime kW | Engine | Alternator |"], rows: [row] }];
const list = [
  { id: "a-60", country: "CN", confidence: "high", specTables: t(60, "| G-1 | 550 | 440 | KTA19-G3 | HCI544F |") },
  { id: "b-50", country: "CN", confidence: "high", specTables: t(50, "| G-2 | 550 | 440 | KTA19-G3 | HCI544F |") },
];
const run = (text) => {
  process.env.GENBID_STD_ENGINE = "0";
  const cat = C.build(list), hints = { ...hintsOf(text), engineMakes: [], altMakes: [], ctrlMakes: [], ctrlModels: [] };
  const { top, dropped } = candidates(cat, { value: 550, unit: "kVA" }, hints, { suppliers: list, origin: "cn", cn: cnSuppliers(list) });
  return { top, rowOf: (id) => [...top, ...dropped].find((r) => r.u.supplierId === id) };
};

test("freqSilentOf: chỉ khi HSMT không nêu tần số nào", () => {
  assert.equal(freqSilentOf("Máy phát điện 550 kVA, 3 pha, 380 V"), true);
  assert.equal(freqSilentOf("Tần số 50 Hz"), false);
  assert.equal(freqSilentOf("Tần số 60Hz"), false);
  assert.equal(freqSilentOf("Tần số: 50/60Hz"), false);
});

test("HSMT không nêu tần số: máy 60 Hz xếp sau máy 50 Hz, không bị loại", () => {
  const { top, rowOf } = run("Máy phát điện 550 kVA, 3 pha, 380 V");
  const a = rowOf("a-60"), b = rowOf("b-50");
  assert.deepEqual(a.ruled || [], []);
  assert.ok(top.includes(a) && top.includes(b));
  assert.ok(top.indexOf(b) < top.indexOf(a), "50 Hz phải đứng trước");
  assert.ok(a.score < b.score);
  assert.match(a.why.join(" "), /máy 60 Hz, HSMT không nêu tần số/);
  assert.doesNotMatch(b.why.join(" "), /HSMT không nêu tần số/);
});

test("HSMT nêu 50/60 Hz hoặc 60 Hz: không phạt máy 60 Hz theo luật này", () => {
  for (const text of ["Máy phát 550 kVA, tần số 50/60 Hz", "Máy phát 550 kVA, tần số 60 Hz"]) {
    const a = run(text).rowOf("a-60");
    assert.doesNotMatch(a.why.join(" "), /HSMT không nêu tần số/, text);
  }
});
