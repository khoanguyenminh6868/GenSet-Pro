// node --test suppliers/codex-d-so-cau.test.mjs — Codex review nhóm D, Khoa duyệt 10/12/2026: R236 (dung tích tính từ đường kính
// × hành trình × số xi lanh của CÙNG một dòng). R229 ở config-accuracy.test.mjs, R232 ở ds-vertical.test.mjs.
import test from "node:test";
import assert from "node:assert/strict";
import { candidates, hintsOf, cnSuppliers } from "./config-bot.mjs";

const C = globalThis.GenbidCatalog;

test("R236: bore and cylinders of one row, not one row's bore with another's cylinders", () => {
  process.env.GENBID_STD_ENGINE = "0";
  const t = (row) => [{ n: 101, title: "Gensets 50Hz", header: ["| Model | Prime kVA | Prime kW | Engine | Alternator | Cylinders | Bore*Stroke (mm) |"], rows: [row] }];
  // The same engine written two ways: 6 × 100 × 100 mm = 4.71 L, 12 × 137 × 169 mm = 29.9 L.
  const list = [
    { id: "a-small", country: "CN", confidence: "high", specTables: t("| G-1 | 700 | 560 | XYZ6100D | NFS5-F | 6 | 100*100 |") },
    { id: "b-big", country: "CN", confidence: "high", specTables: t("| G-2 | 700 | 560 | XYZ6100D | NFS5-F | 12 | 137*169 |") },
  ];
  const cat = C.build(list), hints = { ...hintsOf("Dung tích xi lanh ≥ 10 lít"), engineMakes: [], altMakes: [], ctrlMakes: [], ctrlModels: [] };
  const { top, dropped } = candidates(cat, { value: 700, unit: "kVA" }, hints, { suppliers: list, origin: "cn", cn: cnSuppliers(list) });
  const rowOf = (id) => [...top, ...dropped].find((r) => r.u.supplierId === id);
  assert.deepEqual(rowOf("a-small").ruled, ["disp"]);
  assert.match(rowOf("a-small").why.join(" "), /dung tích 4\.71 L < 10 L/);
  assert.ok(!(rowOf("b-big").ruled || []).includes("disp"), JSON.stringify(rowOf("b-big").ruled));
});

test("R236 (soát #1460): sources that agree on the bore and on the cylinders still give the displacement from two lines (1004G)", () => {
  process.env.GENBID_STD_ENGINE = "0";
  const t = (head, row) => [{ n: 101, title: "Gensets 50Hz", header: [head], rows: [row] }];
  // 1004G: 4 × 100 × 127 mm = 3.99 L; one supplier writes the bore, another the cylinders.
  const list = [
    { id: "a-bore", country: "CN", confidence: "high", specTables: t("| Model | Prime kVA | Prime kW | Engine | Alternator | Bore*Stroke (mm) |", "| G-1 | 60 | 48 | 1004G | NFS5-F | 100*127 |") },
    { id: "b-cyl", country: "CN", confidence: "high", specTables: t("| Model | Prime kVA | Prime kW | Engine | Alternator | Cylinders |", "| G-2 | 60 | 48 | 1004G | NFS5-F | 4 |") },
  ];
  const cat = C.build(list), hints = { ...hintsOf("Dung tích xi lanh ≥ 4,2 lít"), engineMakes: [], altMakes: [], ctrlMakes: [], ctrlModels: [] };
  const { top, dropped } = candidates(cat, { value: 60, unit: "kVA" }, hints, { suppliers: list, origin: "cn", cn: cnSuppliers(list) });
  for (const id of ["a-bore", "b-cyl"]) {
    const r = [...top, ...dropped].find((x) => x.u.supplierId === id);
    assert.deepEqual(r.ruled, ["disp"], id);
    assert.match(r.why.join(" "), /dung tích 3\.99 L < 4\.2 L/);
  }
});
