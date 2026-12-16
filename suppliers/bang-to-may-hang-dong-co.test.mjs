// node --test suppliers/*.test.mjs — bảng tổ máy của hãng động cơ (bang-to-may-hang-dong-co, Khoa duyệt 16/12/2026, câu C1 của
// cau-hoi/soat-googol-dong-co.md nhánh dieu-phoi): NCC `engine_maker` có bảng mà tiêu đề, NGOÀI ô đầu, có cả một cột động cơ
// (ENGINE_LBL) lẫn một cột đầu phát (altTitle) thì ô đầu là mã TỔ MÁY, không phải động cơ (`engineTable` sai). Ca thật: googol
// n119 / n123 / n124 ("Model | Standby | Prime | Engine (Output Power) | Alternator …") và wudong-wuxi n105 (hai bảng
// "型号 | 常用功率 | 备用功率 | 发动机 | 发电机 | …"). Bảng một động cơ của hãng (baudouin "Model | Rated Power …", weichai cột
// "Weichai Engine Model") không có cột đầu phát nên vẫn là bảng động cơ.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import "../web/catalog.js";

const C = globalThis.GenbidCatalog;
const cn = (id) => JSON.parse(fs.readFileSync(new URL(`./cn/${id}.json`, import.meta.url), "utf8"));
const only = (s, ns) => ({ ...s, specTables: s.specTables.filter((t) => ns.includes(+t.n)) });
const cellsOf = (l) => l.replace(/^\s*\|/, "").replace(/\|\s*$/, "").split("|").map((x) => x.trim());

test("googol n119: GPDG3300E là tổ máy; động cơ QTA20V-EG2950C và đầu phát GP3000-4P lấy từ ô của dòng; Standby / Prime kW/kVA theo nhãn", () => {
  const recs = C.fromSupplier(only(cn("googol"), [119]), []);
  const row = "| GPDG3300E | 2640/3300 | 2400/3000 | QTA20V-EG2950C | 2950 | 2680 | V20 | GP3000-4P | 7250×2900×3300 | 20500";
  const of = recs.filter((r) => r.line === row);
  assert.deepEqual(of.map((r) => [r.kind, r.model, r.genset, r.other]).sort(),
    [["alternator", "GP3000-4P", "GPDG3300E", "QTA20V-EG2950C"], ["engine", "QTA20V-EG2950C", "GPDG3300E", "GP3000-4P"]]);
  for (const r of of) assert.deepEqual(r.power, { standby: { kVA: 3300, kW: 2640 }, prime: { kVA: 3000, kW: 2400 } });
  assert.equal(of.find((r) => r.kind === "engine").own, false);
});

test("googol n119 / n123 / n124: 10 dòng → 10 động cơ + 10 đầu phát, không bản ghi động cơ nào mang mã tổ máy GPDG…", () => {
  const recs = C.fromSupplier(only(cn("googol"), [119, 123, 124]), []);
  const eng = recs.filter((r) => r.kind === "engine"), alt = recs.filter((r) => r.kind === "alternator");
  assert.equal(eng.length, 10);
  assert.equal(alt.length, 10);
  assert.ok(eng.every((r) => /^QTA\d+V-EG\d+C$/.test(r.model) && /^GPDG\d+E$/.test(r.genset)), eng.map((r) => r.model).join(" "));
  // mọi model / genset là ô nguyên văn của dòng nguồn: genset ô đầu, model một ô khác
  for (const r of recs) { const c = cellsOf(r.line); assert.equal(c[0], r.genset); assert.ok(c.slice(1).includes(r.model), r.model); }
});

test("wudong-wuxi n105 (hai bảng): 42 dòng → 42 động cơ WD…TAD… + 42 đầu phát; 常用功率 = prime, 备用功率 = standby (KVA rồi kW)", () => {
  const recs = C.fromSupplier(only(cn("wudong-wuxi"), [105]), []);
  const eng = recs.filter((r) => r.kind === "engine"), alt = recs.filter((r) => r.kind === "alternator");
  assert.equal(eng.length, 42);
  assert.equal(alt.length, 42);
  assert.ok(eng.every((r) => /T[AW]D/.test(r.model) && /^WDE?\d+$/.test(r.genset)), eng.map((r) => r.model).join(" "));
  const e = eng.find((r) => r.genset === "WD250");
  assert.deepEqual([e.model, e.other, e.power], ["WD129TAD23", "WD274K", { prime: { kVA: 250, kW: 200 }, standby: { kVA: 275, kW: 220 } }]);
  for (const r of recs) { const c = cellsOf(r.line); assert.equal(c[0], r.genset); assert.ok(c.slice(1).includes(r.model), r.model); }
  // WDE1500: nguồn ghi 备用 "1650 | 320" (kW / kVA ngoài 0,5–1,2) → mức standby bỏ, chỉ giữ prime; không đoán số.
  assert.deepEqual(eng.find((r) => r.genset === "WDE1500").power, { prime: { kVA: 1500, kW: 1200 } });
});

test("bảng động cơ của hãng không có cột đầu phát vẫn là bảng động cơ (ô đầu = động cơ, own)", () => {
  const sup = (tables) => ({ id: "x-engine", country: "CN", confidence: "high", role: "engine_maker", specTables: tables });
  const e = C.fromSupplier(sup([{ n: 101, title: "Engines",
    header: ["| Model | Rated Power | Peak Torque | Displacement | Aspiration | Coupling FWH | FW | Throttle"],
    rows: ["| 6M11V0D0 | 115 kW @ 2100 rpm | 746 Nm @ 1100 rpm | 6,75 | TCA | SAE3 - 11.5 | M"] }]), []).filter((r) => r.kind === "engine");
  assert.deepEqual(e.map((r) => [r.model, r.own]), [["6M11V0D0", true]]);
  // chỉ một cột động cơ (không cột đầu phát): vẫn bảng động cơ
  const e2 = C.fromSupplier(sup([{ n: 102, title: "Engines",
    header: ["| Model | Engine Power (kW) | Cylinders"], rows: ["| 6M11V0D0 | 115 | 6"] }]), []).filter((r) => r.kind === "engine");
  assert.deepEqual(e2.map((r) => [r.model, r.own]), [["6M11V0D0", true]]);
});

test("toàn danh mục: không khoá động cơ nào là mã tổ máy GPDG… của googol hay WD…/WDE… (không TAD) của wudong-wuxi", () => {
  const b = C.build([cn("googol"), cn("wudong-wuxi")]);
  const bad = b.engines.filter((x) => /^GPDG\d+E$/.test(x.model) || /^WDE?\d+$/.test(x.model)).map((x) => x.model);
  assert.deepEqual(bad, []);
});
