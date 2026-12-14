// PDF đợt 3 phần A, PR a4 (Khoa duyệt 14/12/2026 "làm 1,2,3 cho lees"), lees-power:
// (1) tổ máy + động cơ nhiều bản tờ khác chữ: nạp bản CHỨA TRỌN mọi ô của bản kia khi mọi ô chung trùng số (chỉ khác cách viết đơn vị /
//     khoảng trắng / số 0 đuôi); khác số, khác chữ, hai phía mỗi bên có ô bên kia không có → không nạp (`SAME_CONTAINS`, chỉ lees).
// (2) cùng model, hai tờ khác mã động cơ (phần đuôi "TAD1342GE" ↔ "TAD1342GE-B", "Y495D" ↔ "Y495D-JP200", hay khác hẳn): HAI cấu hình
//     riêng, không gộp.
// (3) leesLS đọc thêm điện áp, tốc độ, tiêu hao "Fuel Consumption 100% load | L/H | 73" / "At 75% of power rating……84 (L/h)",
//     kích từ / AVR / cách điện / điều áp (mẫu "| MODEL |"); ô công suất LSV715S3-E / LSC90S3-E / LSC100S3.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(ROOT, "..", "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const { readContains, containsPick } = await import("./sheet-datasheets.mjs");
const S = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "lees-power.json"), "utf8"));
const fmt = C.SHEET_FORMATS.find((f) => f.supplierId === "lees-power" && f.format === "leesLS");
const sheets = S.specTables.filter((t) => C.isSheetNo(+t.n) && fmt.title.test(t.title));
const recs = C.fromSupplier(S);
const N = new Set(sheets.map((t) => t.n));
const sheetRecs = (g) => recs.filter((o) => o.kind === "engine" && o.genset === g && N.has(+o.n));
const one = (g) => { const r = sheetRecs(g); assert.equal(r.length, 1, g); return r[0]; };
const spec = (o) => Object.fromEntries(o.specs.map((s) => [s.key, s.value]));

test("readContains / containsPick: chứa trọn khi mọi ô chung trùng số (cách viết đơn vị, khoảng trắng, số 0 đuôi); khác số / hai phía → không", () => {
  const sp = (key, value, unitCell) => ({ key, value, ...(unitCell ? { unitCell } : {}) });
  const base = { power: { standby: { kVA: 55, kW: 44 } }, freq: 50, brand: "CUMMINS", engine: "4BTA3.9-G2" };
  const big = { ...base, specs: [sp("fuel", "12.9", "L/H"), sp("disp", "3.9", "L"), sp("compr", "14.0:1")] };
  const small = { ...base, specs: [sp("fuel", "12.9", "L/h"), sp("compr", "14:1")] };
  assert.ok(readContains(big, small));
  assert.ok(!readContains(small, big));
  assert.equal(containsPick([small, big]), 1);
  assert.ok(readContains({ ...base, specs: [sp("disp", "21.927 L")] }, { ...base, specs: [sp("disp", "21.927L")] }));
  assert.equal(containsPick([big, { ...small, specs: [sp("fuel", "13", "L/h")] }]), -1);
  assert.equal(containsPick([{ ...base, specs: [sp("disp", "3.9", "L")] }, { ...base, specs: [sp("oil", "10.9", "L")] }]), -1);
  assert.equal(containsPick([big, { ...small, brand: "DOOSAN" }]), -1);
  assert.equal(containsPick([big, { ...small, power: { standby: { kVA: 56, kW: 44 } } }]), -1);
});

test("lees a4: 474 tờ leesLS = 467 (a3 sau soát #1665) + 7 tổ máy một bản chứa trọn bản kia (n1666–1672)", () => {
  assert.equal(sheets.length, 474);
  const seven = ["LSC55S3", "LSP16S3", "LSC170S3", "LSC715S3", "LSP110S3", "LSP150S3", "LSP165S3"];
  assert.deepEqual(seven.map((g) => +one(g).n).sort(), [1666, 1667, 1668, 1669, 1670, 1671, 1672]);
  const a = one("LSC55S3");
  assert.deepEqual([a.model, a.freq, a.power], ["4BTA3.9-G2", 50, { standby: { kVA: 55, kW: 44 }, prime: { kVA: 50, kW: 40 } }]);
  assert.equal(spec(a).fuel75, "10");
});

test("lees a4: 12 / 19 tổ máy 'chứa trọn' của a3 nay lộ ô khác số (điện áp 60 Hz, tiêu hao) → không nạp; hai phía / khác số vẫn không nạp", () => {
  for (const g of ["LSC165S3-6", "LSC1375S3-6", "LSC880S3", "LSP440S3-6", "LSC750S3-6", "LSP26S3-6", "LSC1250S3", "LSP20S3-6", "LSC220S3-6", "LSP220S3-6", "LSC825S3", "LSC440S3-6"])
    assert.equal(sheetRecs(g).length, 0, g);
  for (const g of ["LSC27S3", "LSC44S3", "LSDS410S3", "LSDS510S3", "LSP22S"]) assert.equal(sheetRecs(g).length, 0, g);
  for (const g of ["LSYC2500S3-6", "LSYC2750S3-6", "LSYC3000S3-6"]) one(g);
});

test("lees a4: 35 model hai tờ khác mã động cơ giữ HAI cấu hình riêng (không gộp mã gần giống)", () => {
  const T = [
    ["LSDS335S3", "DP086CE", "P126TI-II"], ["LSDS350S3-6", "DP086CD", "P126TI"], ["LSDS705S3", "DP158CD", "DP180LB"], ["LSM2000S3", "12V4000G63F", "12V4000G63"],
    ["LSM2500S3", "16V4000G63F", "16V4000G63"], ["LSM3300S3", "20V4000G63LF", "20V4000G63L"], ["LSV385S3", "TAD1342GE-B", "TAD1342GE"], ["LSV415S3", "TAD1343GE-B", "TAD1343GE"],
    ["LSV450S3", "TAD1344GE-B", "TAD1344GE"], ["LSV455S3-6", "TAD1343GE-B", "TAD1343GE"], ["LSV505S3", "TAD1345GE-B", "TAD1345GE"], ["LSV510S3-6", "TAD1345GE-B", "TAD1344GE"],
    ["LSV550S3", "TAD1346GE", "TAD1641GE"], ["LSV630S3-6", "TAD1641GE-B", "TAD1641GE"], ["LSV700S3-6", "TAD1642GE-B", "TAD1642GE"], ["LSY10S-6", "YD380D-JP192", "YD380D"],
    ["LSY11S-6", "YD385D-JP194", "YD385D"], ["LSY13S3-6", "YD380D-JP192", "YD380D"], ["LSY14S-6", "YD480D-JP196", "YD480D"], ["LSY14S3-6", "YD385D-JP194", "YD385D"],
    ["LSY18S-6", "YND485D-JP198", "YND485D"], ["LSY18S3-6", "YD480D-JP196", "YD480D"], ["LSY21S3-6", "YND485D-JP198", "YND485D"], ["LSY22S-6", "YND490D-FP228", "YND490D"],
    ["LSY26S-6", "Y495D-JP201", "Y495D"], ["LSY28S3-6", "YND490D-FP228", "YND490D"], ["LSY30S3", "Y495D-JP200", "Y495D"], ["LSY31S-6", "Y4100D-JP203", "Y4100D"],
    ["LSY33S3-6", "Y495D-JP201", "Y495D"], ["LSY39S3-6", "Y4100D-JP203", "Y4100D"], ["LSY49S3-6", "Y4105D-JP205", "Y4105D"], ["LSY58S3-6", "Y4102ZLD-J207", "Y4102ZLD"],
    ["LSY65S3-6", "Y4105ZLD-J209", "Y4105ZLD"], ["LSY76S3-6", "YD4EZLD-J211", "YD4EZLD"], ["LSY97S3-6", "Y4110ZLD-F210", "Y4110ZLD"],
  ];
  assert.equal(T.length, 35);
  for (const [g, a, b] of T) {
    const r = sheetRecs(g);
    assert.deepEqual(r.map((o) => o.model).sort(), [a, b].sort(), g);
    assert.notEqual(C.keyOf(a), C.keyOf(b), g);
    assert.equal(new Set(r.map((o) => o.n)).size, 2, g);
  }
});

test("lees a4 leesLS: điện áp / tốc độ / tiêu hao / đầu phát (mẫu '| MODEL |'); 'Rated Power' của phần động cơ không là công suất tổ máy", () => {
  const a = one("LSV715S3-E");
  // "| Standby | kW | 572" + "| Power | Prime | 520" over "| Pf.0.8 | kW | …"; "| Rated Power | kW | 536" is the engine's (not read)
  assert.deepEqual(a.power, { standby: { kVA: 715, kW: 572 }, prime: { kVA: 650, kW: 520 } });
  assert.ok(!a.specs.some((s) => s.key === "engPower" || s.value === "536"));
  assert.deepEqual(
    ["voltage", "speed", "fuel", "fuel75", "fuel50", "excit", "avr", "insul", "vreg"].map((k) => spec(a)[k]),
    ["230/400", "1500", "139", "106", "70", "Brushless, Permanent-Magnet,", "Solid-State, Volts/Hz", "NEMA MG1, Class H", "3-Phase Sensing, ±0.25%"],
  );
  // "Standby" on a line of its own (LSC90S3-E, LSC100S3)
  assert.deepEqual(one("LSC90S3-E").power, { standby: { kVA: 90, kW: 72 }, prime: { kVA: 80, kW: 64 } });
  assert.deepEqual(sheetRecs("LSC100S3").find((o) => o.model === "4BTA3.9-G13").power, { standby: { kVA: 100, kW: 80 }, prime: { kVA: 90, kW: 72 } });
  const m = spec(sheetRecs("LSM2000S3").find((o) => o.model === "12V4000G63"));
  assert.deepEqual([m.fuel, m.fuel75, m.fuel50, m.voltage], ["384.05", "289.54", "200.03", "230/400"]);
});

test("lees a4 leesLS mẫu '| MODEL: |': '| Pf.0.8 | Voltage' + '| V | 230/400', 'At 75% of power rating……47 (L/h)'; không đọc ô đầu phát (danh sách •)", () => {
  const a = sheetRecs("LSDS335S3").find((o) => o.model === "DP086CE");
  assert.deepEqual(spec(a), { fuel: "63.1", fuel75: "47", fuel50: "31.3", voltage: "230/400", speed: "1500" });
  // n1203 LSDS630S3 prints 75 % 64.2 < 50 % 64.8: the cross-check (100 > 75 > 50) leaves out all three, the 100 % figure too
  const b = one("LSDS630S3");
  assert.ok(!b.specs.some((s) => /^fuel/.test(s.key)));
});

test("lees a4: ô đầu phát của tờ không ghi model đầu phát ở lại bản ghi động cơ chỉ với leesLS (altOnEngine)", () => {
  assert.equal(fmt.altOnEngine, true);
  assert.deepEqual(C.SHEET_FORMATS.filter((f) => f.altOnEngine).map((f) => f.format), ["leesLS"]);
  assert.ok(!recs.some((o) => o.kind === "alternator" && N.has(+o.n)));
});
