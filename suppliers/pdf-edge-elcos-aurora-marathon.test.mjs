// pdf-edge (Khoa duyệt 13/12/2026): catalog nhiều model của elcos / marathon (CATALOG_FORMATS) và ba tờ của aurora (SHEET_PICK.aurora).
// Số mong đợi đọc bằng mắt trên trang render của PDF.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
await import("../web/catalog.js");
const C = globalThis.GenbidCatalog;
const load = (id) => JSON.parse(fs.readFileSync(new URL(`./cn/${id}.json`, import.meta.url), "utf8"));
const sheets = (s) => C.fromSupplier(s, []).filter((o) => o.n >= 1001 && o.n <= 1999);
const E = sheets(load("elcos")), A = sheets(load("aurora-generators")), M = sheets(load("marathon-generators"));
const set = (g, f = 50) => { const r = E.filter((o) => o.genset === g && o.freq === f); assert.equal(r.length, 1, `${g} ${f}`); return r[0]; };
const val = (o, k) => o.specs.find((x) => x.key === k)?.value;

test("elcos SS: LTP / PRP × 50 / 60 Hz đúng cột, động cơ, khối lượng", () => {
  const a = set("GE.PK.022/020.SS"), b = set("GE.PK.022/020.SS", 60);
  assert.deepEqual(a.power, { prime: { kVA: 20 }, standby: { kVA: 22 } });
  assert.deepEqual(b.power, { prime: { kVA: 25 }, standby: { kVA: 26.5 } });
  assert.equal(a.model, "404A-22G1"); assert.equal(a.makes[0].name, "Perkins");
  assert.equal(val(a, "weight"), "737"); assert.equal(val(a, "dims"), "175x90x140"); assert.equal(val(a, "noise"), "60");
  assert.equal(b.specs.length, 0, "số khác của dòng không ghi là của 60 Hz");
});
test("elcos SS: không có mức 60 Hz thì không có bản ghi 60 Hz; dòng in ô trống đặt theo cột", () => {
  assert.equal(E.filter((o) => o.genset === "GE.PK.011/010.SS" && o.freq === 60).length, 0);
  assert.deepEqual(set("GE.AI3A.440/400.SS").power, { prime: { kVA: 400 }, standby: { kVA: 440 } });
  assert.equal(E.filter((o) => o.genset === "GE.AI3A.440/400.SS").length, 1);
});
test("elcos: mã động cơ có dấu cách, Stage, GMV không bồn, TLC bỏ bảng 48 VDC", () => {
  assert.equal(set("GE.SC.335/304.SS").model, "DC09 072A 02 13");
  assert.equal(val(set("GE.AI3A.335/300.SS"), "emission"), "Stage 3A");
  assert.equal(val(set("GE.AI.332/305.SS"), "emission"), undefined);
  const g = set("GMV.MT.870/780.BF"); assert.equal(g.model, "12V 2000 G26F"); assert.equal(val(g, "tank"), undefined); assert.equal(val(g, "weight"), "6487");
  assert.equal(set("GMV.MH.2200/2000.BF", 50).power, null);
  assert.equal(E.filter((o) => /GE\.PK\.10\/05\.TLC/.test(o.genset)).length, 0);
});
test("elcos ECHO: một pha lấy cột 1P, ba pha cột 3P, xăng ghi nhiên liệu, dòng mâu thuẫn không đọc", () => {
  const r = (g) => E.find((o) => o.genset === g);
  assert.deepEqual(r("GE ECHO 048 H BM AS").power, { rated: { kVA: 4.8, kW: 3.8 } });
  assert.deepEqual(r("GE ECHO 130 K DT AE").power, { rated: { kVA: 13, kW: 10.4 } });
  assert.equal(r("GE ECHO 070 H BT AS").fuel, "gasoline"); assert.equal(r("GE ECHO 070 Y DT AE").fuel, undefined);
  assert.equal(r("GE ECHO 110 H BM AE"), undefined); assert.equal(r("GE iECHO 048 H BM AE"), undefined);
});
test("aurora: ba tờ, công suất của tổ máy không lấy từ cột động cơ, đầu phát ghi hai cách thì bỏ", () => {
  const e = (g) => A.find((o) => o.genset === g && o.kind === "engine"), a = (g) => A.find((o) => o.genset === g && o.kind === "alternator");
  assert.deepEqual(e("AGi6Y").power, { rated: { kW: 6 } }); assert.equal(val(e("AGi6Y"), "disp"), undefined);
  assert.deepEqual(e("AGi28P").power, { standby: { kW: 28 } }); assert.equal(val(e("AGi28P"), "disp"), "2.216 L"); assert.equal(a("AGi28P").model, "NPE32 VL4 C");
  assert.deepEqual(e("AGi25H-T").power, { prime: { kW: 25 }, standby: { kW: 25 } }); assert.equal(val(e("AGi25H-T"), "engPower"), "35.4 kWm"); assert.equal(a("AGi25H-T"), undefined);
});
test("marathon 60 Hz: liên tục NEMA H / dự phòng NEMA H, bỏ dấu chú thích j, N/A không có bản ghi", () => {
  const m = (k) => { const r = M.filter((o) => o.model === k); assert.equal(r.length, 1, k); assert.equal(r[0].freq, 60); return r[0].power; };
  assert.deepEqual(m("574RSL6438"), { rated: { kW: 915 }, standby: { kW: 970 } });
  assert.deepEqual(m("742RSL0134"), { rated: { kW: 1000 }, standby: { kW: 1050 } });
  assert.deepEqual(m("741FSM4360"), { rated: { kW: 925 }, standby: { kW: 930 } });
  assert.equal(M.filter((o) => /^10[23]0FDH12/.test(o.model)).length, 0);
});
