// node --test suppliers/merge-repeats-freq.test.mjs — R303 (soát nhóm E): mergeRepeats gộp dòng chép lại giữa các bảng của cùng
// NCC. Khi dòng đầu là 50 Hz, bản 60 Hz đứng riêng nhưng không được đăng ký, nên bản 60 Hz thứ hai không bao giờ gộp vào nó
// (nenjo-generator: 33 bản ghi trùng cùng tần số còn lại).
import test from "node:test";
import assert from "node:assert/strict";
import "../web/catalog.js";

const C = globalThis.GenbidCatalog;
const ROW = "| NJ-100 | 100 | 110 | 6BTAA5.9-G2 | 6 | 5.9 | 1100*500*900 | 900";
const table = (n, hz) => ({ n, title: `Cummins series ${hz}Hz diesel generator set`,
  header: ["| Model | Prime power (kVA) | Standby power (kVA) | Engine model | Cylinders | Displacement (L) | Dimension (mm) | Weight (kg)"],
  rows: [ROW] });
const sup = (tables) => ({ id: "nenjo-generator", country: "CN", confidence: "high", role: "genset_oem", specTables: tables });
const engines = (s) => C.fromSupplier(s, []).filter((r) => r.kind === "engine");

test("cùng dòng ở bảng 50 Hz, 60 Hz, 60 Hz: hai bản ghi (mỗi tần số một), bản 60 Hz thứ hai gộp vào bản 60 Hz đầu", () => {
  const r = engines(sup([table(101, 50), table(102, 60), table(103, 60)]));
  assert.deepEqual(r.map((x) => x.freq).sort(), [50, 60]);
  const f60 = r.find((x) => x.freq === 60);
  assert.deepEqual((f60.also || []).map((a) => a.n), [103]);
});

test("cùng dòng ở bảng 60 Hz, 50 Hz, 50 Hz, 60 Hz: vẫn hai bản ghi", () => {
  const r = engines(sup([table(101, 60), table(102, 50), table(103, 50), table(104, 60)]));
  assert.deepEqual(r.map((x) => x.freq).sort(), [50, 60]);
});

test("không ghi tần số vẫn gộp như cũ", () => {
  const plain = (n) => ({ ...table(n, 0), title: "Cummins series diesel generator set" });
  const r = engines(sup([plain(101), plain(102), plain(103)]));
  assert.equal(r.length, 1);
  assert.deepEqual((r[0].also || []).map((a) => a.n), [102, 103]);
});
