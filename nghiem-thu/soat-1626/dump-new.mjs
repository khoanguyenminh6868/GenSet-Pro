// Dump mọi bản ghi mới (PR) của 4 NCC so với gốc: khoá bản ghi, loại, model, công suất, tần số, specs (+ encSpecs) để soát.
import { loadSide, records, gensetRecords } from "/tmp/claude-0/s/571872746876/scratchpad/wt-pr/suppliers/spec-diff.mjs";
import fs from "node:fs";
const [, , oldDir, newDir, out] = process.argv;
const A = loadSide(oldDir), B = loadSide(newDir);
const ra = records(A), rb = records(B);
const IDS = new Set(["penlucky", "long-gen", "uleengen", "mecca-power"]);
const slim = (o, k) => ({
  key: k, sup: o.supplierId, n: o.n, table: o.table, row: o.row ?? null, kind: o.kind, model: o.model, genset: o.genset ?? null,
  power: o.power ?? null, freq: o.freq ?? null, other: o.other ?? null, makes: (o.makes || []).map((m) => m.name),
  line: o.line ?? null,
  specs: (o.specs || []).map((s) => ({ key: s.key, label: s.label, value: s.value, unitCell: s.unitCell, build: s.build, same: s.same, line: s.line })),
  encSpecs: (o.encSpecs || []).map((s) => ({ key: s.key, label: s.label, value: s.value, unitCell: s.unitCell, build: s.build })),
});
const added = [], lost = [];
for (const [k, o] of rb) if (!ra.has(k)) added.push(slim(o, k));
for (const [k, o] of ra) if (!rb.has(k)) lost.push(slim(o, k));
// mọi bản ghi 4 NCC cả hai bên (để so riêng)
const all = (m) => [...m].filter(([, o]) => IDS.has(o.supplierId)).map(([k, o]) => slim(o, k));
// tổ máy bảng (gensetsOf)
const ga = gensetRecords(A), gb = gensetRecords(B);
const gAdded = [], gLost = [];
for (const [k, o] of gb) if (!ga.has(k)) gAdded.push(slim(o, k));
for (const [k, o] of ga) if (!gb.has(k)) gLost.push(slim(o, k));
fs.writeFileSync(out, JSON.stringify({ added, lost, gAdded, gLost, oldAll: all(ra), newAll: all(rb) }, null, 1));
console.log("added", added.length, "lost", lost.length, "gAdded", gAdded.length, "gLost", gLost.length, "old4", all(ra).length, "new4", all(rb).length);
