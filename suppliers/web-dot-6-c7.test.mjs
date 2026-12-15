// node --test suppliers/web-dot-6-c7.test.mjs — C7 của web-dot-6-bo-cuc (điều phối 15/12/2026, cau-hoi/web-dot-6-bo-cuc-top30.md):
// ô của TỔ MÁY supermaly (ổn áp, ổn tần, kích thước, khối lượng…) và ô của bộ phận KIA (tỉ số nén của động cơ trên bản ghi đầu phát)
// không là số của model động cơ / đầu phát: `PART_CELLS_OWN` (catalog.js) đánh dấu `rowOnly`, dòng tổ máy của supermaly giữ ô, còn
// modelFacts / bản chuẩn / số của model bỏ. Trước sửa: ô "Steady State Voltage Regulation： ≤±0.5%" thành fact `vreg` của đầu phát
// UC274C… và dòng NCC khác dùng mã đó được +33 (vreg đạt HSMT +30, một khoá +3).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import "../web/catalog.js";
import { modelFacts } from "./config-bot.mjs";

const C = globalThis.GenbidCatalog;
const J = (id) => JSON.parse(fs.readFileSync(new URL(`./cn/${id}.json`, import.meta.url), "utf8"));
const sm = J("supermaly");
const recs = C.fromSupplier(sm);
const SRC = (n) => fs.readFileSync(new URL(`./sources/supermaly/${n}.md`, import.meta.url), "utf8").split("\n");
const rec = (kind, model, n) => recs.find((x) => x.kind === kind && x.model === model && x.n === n);
const marks = (r) => Object.fromEntries(r.specs.map((x) => [x.key, !!x.rowOnly]));

test("n116 SP275GFK: ô tổ máy rowOnly ở cả hai bản ghi; mỗi bộ phận giữ ô dưới dòng Model của chính nó", () => {
  const src = SRC(116);
  for (const l of ["| Genset Model：SP275GFK | Steady State Voltage Regulation： ≤±0.5%", "| Size(mm):3520*1200*1950 | Weight：3000KG",
    "| Model: 1206A-E70TTAG3 | Type: 4-stroke, exhaust gas turbocharged, direct injection compression-ignition", "| Power:310.75KVA | Compression ratio：15.8:1",
    "| Model: UC274K | Wiring: three-phase four-wire, Y-type connection", "| Voltage: 400V/230V | Output frequency: 50Hz"])
    assert.ok(src.includes(l), l);
  const alt = rec("alternator", "UC274K", 116), eng = rec("engine", "1206A-E70TTAG3", 116);
  assert.deepEqual(marks(alt), { vreg: true, voltage: false, freg: true, dims: true, weight: true, compr: true, disp: true, start: true });
  assert.deepEqual(marks(eng), { vreg: true, voltage: true, freg: true, dims: true, weight: true, compr: false, disp: false, start: false });
  // Dòng tổ máy (bản ghi động cơ là dòng của Gợi ý) vẫn có đủ ô, số nguyên văn.
  assert.equal(eng.specs.find((x) => x.key === "vreg").value, "≤±0.5%");
  assert.equal(eng.specs.find((x) => x.key === "dims").value, "3520*1200*1950");
});

test("modelFacts: 6 đầu phát của câu C7 và DP126LB / HC434FS không còn fact supermaly từ dòng tổ máy", () => {
  const sups = [sm, J("acepow-fuan")];
  const cat = C.build(sups), facts = modelFacts(cat, sups);
  const rowLines = new Set(recs.flatMap((r) => r.specs.filter((x) => x.rowOnly).map((x) => `${x.key}|${x.label}|${x.value}`)));
  assert.ok(rowLines.size > 0);
  for (const k of ["alternator:UC274C", "alternator:UC224E", "alternator:UC274K", "alternator:BC184H", "alternator:HC534FS", "alternator:HC534C", "alternator:HC434FS", "engine:DP126LB"]) {
    const smF = (facts.get(k) || []).filter((f) => f.supplierId === "supermaly");
    assert.deepEqual(smF.filter((f) => f.key === "vreg").map((f) => f.value), [], `${k}: vreg tổ máy`);
    assert.deepEqual(smF.filter((f) => rowLines.has(`${f.key}|${f.label}|${f.value}`) && !recs.some((r) => r.kind === k.split(":")[0] && C.keyOf(r.model) === k.split(":")[1] && r.specs.some((x) => !x.rowOnly && x.key === f.key && x.value === f.value))).map((f) => `${f.key}=${f.value}`), [], k);
  }
  // 10 đầu phát từng nhận vreg "≤±0.5%" của dòng tổ máy (HC534ES / FS / C, HC634D / B, UC274K / C / FS, BC184H, UC224E): không còn.
  const smAlt = [...facts].filter(([k, v]) => k.startsWith("alternator:") && v.some((f) => f.supplierId === "supermaly")).map(([k]) => k);
  assert.deepEqual(smAlt, []);
  // Ô của chính bộ phận vẫn là fact của model: DP180LB tỉ số nén 15:1, dung tích 18.273L (dòng dưới "Model: DP180LB").
  const dp = (facts.get("engine:DP180LB") || []).filter((f) => f.supplierId === "supermaly").map((f) => `${f.key}=${f.value}`).sort();
  assert.deepEqual(dp, ["compr=15:1", "disp=18.273L", "start=DC24V electric start"]);
  // Số của model trong `build` (màn Thông số) cũng bỏ ô tổ máy.
  const e = cat.alternators.find((x) => x.key === "UC274K");
  assert.ok(!(e.specs || []).some((x) => x.key === "vreg" && x.values?.some?.((v) => v.suppliers?.has?.("supermaly") && v.suppliers.size === 1)));
});

test("ca âm: NCC khác cùng bố cục không bị đánh dấu", () => {
  // Hai khối "Genset Model" (trang một khối thì "Model:" trần không đọc, bẫy đã ghi ở suppliers/CLAUDE.md).
  const rows = ["| Genset Model：A100", "| Steady State Voltage Regulation： ≤±0.5%", "| Size(mm):3520*1200*1950", "| Model: 1104C-44TAG2", "| Compression ratio：19.3:1", "| Model: UC274C", "| Voltage: 400V/230V",
    "| Genset Model：B200", "| Power：200KVA", "| Model: 6CTA8.3-G2", "| Model: UC274E"];
  const t = (id) => ({ id, country: "CN", confidence: "medium", role: "genset_oem", specTables: [{ n: 999, title: "OEM Perkins 100KVA Generator Set Supplier, Factory", header: [], rows }] });
  const other = C.fromSupplier(t("khac-ncc"));
  assert.ok(other.some((r) => r.kind === "alternator" && r.model === "UC274C" && r.specs.some((x) => x.key === "vreg")));
  assert.ok(other.every((r) => r.specs.every((x) => !x.rowOnly)), "NCC khác: như cũ");
  const mine = C.fromSupplier(t("supermaly"));
  const alt = mine.find((r) => r.kind === "alternator" && r.model === "UC274C"), eng = mine.find((r) => r.kind === "engine" && r.genset === "A100");
  assert.deepEqual(marks(alt), { vreg: true, dims: true, compr: true, voltage: false });
  assert.deepEqual(marks(eng), { vreg: true, dims: true, compr: false, voltage: true });
});
