// Đạt qua mô-đun theo manual ComAp (comap-mo-dun, Khoa duyệt 14/12/2026 câu C1 của comap-pr2): cổng Q2 (RS232 / RS485 / USB / BMS /
// Modbus / SNMP / CAN) mà manual của CHÍNH bộ ghi có nhờ mô-đun cùng hãng nêu tên → đạt qua mô-đun đó, như Ethernet. Ca dương + ca âm.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as CMAN from "./ctl-manual.mjs";
import * as CM from "./ctl-module.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const comap = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "comap.json"), "utf8"));
const idx = CMAN.manualIndex([comap]), doc = (k) => idx.get(k);
const mk = (name, status = "unclear", extra = {}) => ({ part: "controller", name, item: name, status, ...extra });
const MOD = (k) => CM.COMM_MODULES.find((m) => m.key === k);
const run = (parts, key, ctl = { model: "X" }, modFacts = new Map()) => { CMAN.manualChecks(parts, doc(key), { stash: CM.stash, ctl, modFacts }); return ctl; };

test("dương: RS232 của InteliLite 4 AMF25 cần CM-RS232-485 → đạt qua mô-đun, ghi chú, mô-đun vào cấu hình, lũy đẳng", () => {
  const parts = [mk("Cổng RS232")], ctl = run(parts, "INTELILITE4AMF25");
  const x = parts[0];
  assert.equal(x.status, "met");
  assert.deepEqual(x.viaModule, ["CM-RS232-485"]);
  assert.match(x.note, /RS232 nằm trên mô-đun CM-RS232-485, không có sẵn trên bộ điều khiển\./);
  assert.match(x.note, /Mô-đun chọn theo tài liệu hãng, NCC chưa chào/);
  assert.match(x.sourceQuote, /^Kết luận đọc từ manual /);
  assert.ok(x.factSrc.manual && x.factSrc.page);
  assert.equal(ctl.modules.length, 1);
  const m = ctl.modules[0];
  assert.equal(m.model, "CM-RS232-485"); assert.equal(m.order, "CM223248XBX"); assert.equal(m.offeredBy, null); assert.deepEqual(m.why, ["RS232"]);
  assert.equal(m.compat.by, "manual"); assert.ok(m.compat.manual && m.compat.page);
  // Chạy lại (check chạy nhiều lần): commRestore trả bản agent, commModules xoá controller.modules, rồi chấm lại ra y.
  const before = JSON.stringify({ parts, ctl });
  CM.commRestore(parts[0]); delete ctl.modules;
  assert.equal(parts[0].status, "unclear"); assert.equal(parts[0].viaModule, undefined);
  run(parts, "INTELILITE4AMF25", ctl);
  assert.equal(JSON.stringify({ parts, ctl }), before);
});

test("dương: bảng câu hỏi NCC (rfqOf) hỏi NCC chào kèm mô-đun manual nêu", async () => {
  const { rfqOf } = await import("./config-bot.mjs");
  const c = { engine: { model: "4BTA3.9-G2", make: "Cummins" }, controller: { model: "InteliLite 4 AMF25", make: "ComAp" }, checks: [mk("Cổng RS232")] };
  run(c.checks, "INTELILITE4AMF25", c.controller);
  const q = rfqOf(c).find((x) => /^Mô-đun CM-RS232-485/.test(x.item));
  assert.ok(q, "có dòng hỏi mô-đun");
  assert.equal(q.item, "Mô-đun CM-RS232-485, mã đặt hàng CM223248XBX");
  assert.equal(q.requirement, "cho RS232");
  assert.match(q.ask, /cấp được mô-đun CM-RS232-485 \(ComAp\), mã đặt hàng CM223248XBX lắp kèm bộ điều khiển InteliLite 4 AMF25/);
});

test("dương: RS485 + BMS của AMF20 dùng chung MỘT mô-đun CM-RS232-485 (BMS 'CM-RS232-485 hoặc CM3-Ethernet')", () => {
  const parts = [mk("Cổng RS485"), mk("Kết nối BMS")], ctl = run(parts, "INTELILITE4AMF20");
  assert.deepEqual(parts.map((x) => x.status), ["met", "met"]);
  assert.deepEqual(ctl.modules.map((m) => m.model), ["CM-RS232-485"]);
  assert.deepEqual(ctl.modules[0].why, ["RS485", "BMS"]);
});

test("dương: lá 'đạt' của datasheet mà manual ghi cần mô-đun → đạt qua mô-đun (không còn 'hai tài liệu trái nhau')", () => {
  const parts = [mk("RS232", "met", { sourceQuote: "RS232 interface", note: "agent" })];
  run(parts, "INTELIGEN500G2");
  assert.equal(parts[0].status, "met"); assert.deepEqual(parts[0].viaModule, ["CM-RS232-485"]);
  CM.commRestore(parts[0]);
  assert.equal(parts[0].note, "agent"); assert.equal(parts[0].sourceQuote, "RS232 interface");
});

test("dương: mô-đun commModules đã chọn (CM3-Ethernet) được dùng lại cho SNMP, không thêm mô-đun thứ hai", () => {
  const ctl = { model: "X", modules: [{ model: "CM3-Ethernet", make: "ComAp", order: "CM3ETHERXBX", offeredBy: null, why: ["Ethernet"] }] };
  const parts = [mk("SNMP")];
  run(parts, "INTELILITE4AMF25", ctl);
  assert.equal(parts[0].status, "met"); assert.deepEqual(parts[0].viaModule, ["CM3-Ethernet"]);
  assert.equal(ctl.modules.length, 1); assert.deepEqual(ctl.modules[0].why, ["Ethernet", "SNMP"]);
});

test("âm: hai mô-đun mà manual không ghi số khe → cần xác nhận, nêu tên hai mô-đun; không thêm mô-đun vào cấu hình", () => {
  const ctl = { model: "X", modules: [{ model: "CM2-4G-GPS", make: "ComAp", offeredBy: null, why: ["4G"] }] };
  const parts = [mk("Cổng RS232")];
  // Cùng kết luận manual nhưng bỏ số khe (manual không ghi, như InteliLite NT): comap-khe-cam.test.mjs kiểm bản có số khe.
  const { khe, ...noSlots } = doc("INTELILITE4AMF25");
  assert.ok(khe);
  CMAN.manualChecks(parts, noSlots, { stash: CM.stash, ctl, modFacts: new Map() });
  assert.equal(parts[0].status, "confirm"); assert.ok(parts[0].ctlManual.open);
  assert.deepEqual(parts[0].ctlManual.slot, ["CM2-4G-GPS", "CM-RS232-485"]);
  assert.match(parts[0].note, /không ghi số khe cắm mô-đun: cần NCC xác nhận InteliLite 4 AMF25 cắm được cùng lúc CM2-4G-GPS \+ CM-RS232-485/);
  assert.deepEqual(ctl.modules.map((m) => m.model), ["CM2-4G-GPS"]);
});

test("âm: mô-đun manual nêu mà không có trong danh sách mô-đun (IL-NT RS232-485), 'Chưa chắc', không có, có sẵn", () => {
  const nt = [mk("Cổng RS232")];
  run(nt, "INTELILITENTAMF20");
  assert.equal(nt[0].status, "confirm"); assert.equal(nt[0].viaModule, undefined); // IL-NT RS232-485: chưa có tờ / mã
  const g500 = [mk("SNMP")]; // InteliGen 500 SNMP: "Chưa chắc" → cần xác nhận
  run(g500, "INTELIGEN500");
  assert.equal(g500[0].status, "confirm"); assert.equal(g500[0].viaModule, undefined);
  const can = [mk("CAN / J1939")];
  run(can, "INTELILITENTAMF20");
  assert.equal(can[0].status, "not_met");
  const own = [mk("RS485")], ctl = { model: "X" }; // InteliLite 4 AMF25: RS485 có sẵn, dòng "thêm cổng thứ hai" không kéo mô-đun
  run(own, "INTELILITE4AMF25", ctl);
  assert.equal(own[0].status, "met"); assert.equal(own[0].viaModule, undefined); assert.equal(ctl.modules, undefined);
});

test("âm: Ethernet / 4G một mình giữ luật mô-đun cũ (commModules), không qua đường mới", () => {
  const parts = [mk("Cổng Ethernet"), mk("GSM/SMS")], ctl = { model: "X" };
  run(parts, "INTELILITE4AMF25", ctl);
  assert.deepEqual(parts.map((x) => x.status), ["confirm", "confirm"]);
  assert.equal(ctl.modules, undefined);
  assert.equal(CMAN.moduleRoute(doc("INTELILITE4AMF25"), "Cổng Ethernet"), null);
});

test("âm: bộ không có manual (doc null) → y nguyên; hãng khác không có khoá manual", () => {
  const parts = [mk("RS232")], ctl = { model: "DSE7320 MKII" };
  CMAN.manualChecks(parts, null, { stash: CM.stash, ctl });
  assert.equal(parts[0].status, "unclear"); assert.equal(ctl.modules, undefined);
  assert.equal(idx.get("DSE7320MKII"), undefined);
});

test("soát #1695 (a): khoá SW 1.9 tra được bằng CAT.keyOf của tên đầy đủ (giữ ngoặc); tên không đời vẫn không", () => {
  assert.equal(idx.get("INTELILITEAMF25(SW19)")?.model, "InteliLite AMF25 (SW 1.9)");
  assert.ok(idx.has("INTELILITEAMF20(SW19)"));
  assert.equal(idx.get("INTELILITEAMF25SW19")?.model, "InteliLite AMF25 (SW 1.9)");
  for (const k of ["INTELILITEAMF25", "AMF25", "INTELILITE4"]) assert.ok(!idx.has(k), k);
  assert.equal(idx.size, 16 + CMAN.SHEET_SLOTS.length); // + bộ chỉ có số khe theo datasheet (comap-khe-cam C2)
});

test("soát #1695 (c): không có kết luận manual → pairScore ghi mô-đun như main (cả phần chưa đạt)", () => {
  const g4 = { m: MOD("CM24GGPS"), facts: [{ supplierId: "x", n: 2, line: "CM2-4G-GPS | GSM / 4G modem, SMS", own: true }] };
  const s = CM.pairScore(["4G, RS485"], [], [g4]);
  assert.equal(s.parts[0].status, "unclear");
  assert.deepEqual(s.parts[0].modules, ["CM2-4G-GPS"]); // bản main: mọi mô-đun có dòng
  assert.deepEqual(s.modules, ["CM2-4G-GPS"]);
});

test("Khoa 15/12 C1 soat-1695: NT AMF20 quá dòng chung → giữ chưa rõ; quá dòng theo thời gian → không đạt; bộ khác không đổi", () => {
  const nt = [mk("Bảo vệ quá dòng"), mk("Bảo vệ quá dòng theo thời gian"), mk("Bảo vệ ngắn mạch"), mk("Bảo vệ quá dòng", "met", { sourceQuote: "x" })];
  run(nt, "INTELILITENTAMF20");
  assert.equal(nt[0].status, "unclear"); assert.equal(nt[0].ctlManual, undefined);
  assert.equal(nt[1].status, "not_met");
  assert.equal(nt[2].status, "met");
  assert.equal(nt[3].status, "met"); assert.equal(nt[3].ctlManual, undefined); // manual không còn ghi "không có" cho quá dòng chung
  // Không bộ nào khác có dòng "không có" mang từ khoá quá dòng; InteliLite 4 AMF25 quá dòng chung vẫn đạt.
  for (const [k, d] of idx) for (const r of d.rows) if (CMAN.tokensOf(r).some((t) => t === "overcurrent" || t === "prot_overcurrent")) assert.notEqual(r.trang_thai, "không có", `${k} ${r.id}`);
  const il4 = [mk("Bảo vệ quá dòng")];
  run(il4, "INTELILITE4AMF25");
  assert.equal(il4[0].status, "met");
});

test("Khoa 15/12 C2 soat-1695: mã đặt hàng IG-NTC GC / IG-NTC-GC / IG-NTC-BB nhận kết luận NTC GC / BaseBox", async () => {
  const B = await import("./config-bot.mjs"), CAT = globalThis.GenbidCatalog;
  const key = (m) => CAT.keyOf(B.ctlModelOf({ model: m, make: "ComAp" }));
  assert.equal(idx.get(key("IG-NTC GC"))?.model, "InteliGen NTC GC");
  assert.equal(idx.get(key("IG-NTC-GC"))?.model, "InteliGen NTC GC");
  assert.equal(idx.get(key("IG-NTC-BB"))?.model, "InteliGen NTC BaseBox");
  for (const m of ["InteliGen NTC", "IG-NTC", "AMF25", "InteliGen NT"]) assert.equal(idx.get(key(m)), undefined, m);
});

test("bộ thấp nhất đủ: cặp có mô-đun manual nêu thì đạt; bestPair tự thêm mô-đun manual nêu; ≥ 2 mô-đun thì chưa rõ", () => {
  const man = CMAN.manualPairOf(doc("INTELILITE4AMF25"));
  const rs = { m: MOD("CMRS232485"), facts: [] }, g4 = { m: MOD("CM24GGPS"), facts: [{ supplierId: "comap", n: 2, line: "CM2-4G-GPS | GSM / 4G modem, SMS", own: true }] };
  assert.equal(CM.pairScore(["RS232"], [], [], man).met, 0);
  const s = CM.pairScore(["RS232"], [], [rs], man);
  assert.equal(s.met, 1); assert.deepEqual(s.modules, ["CM-RS232-485"]); assert.deepEqual(s.manualModules, ["CM-RS232-485"]);
  // Manual AMF25 ghi 2 khe + cặp CM2-4G-GPS / CM-RS232-485 cắm cùng lúc được (comap-khe-cam) → đạt; bỏ số khe thì chưa rõ như cũ.
  const two = CM.pairScore(["RS232", "GSM/SMS"], [], [g4, rs], man);
  assert.equal(two.parts[0].status, "met"); assert.equal(two.parts[0].slot, undefined);
  const { khe: _k, ...noSlots } = doc("INTELILITE4AMF25"), manNo = CMAN.manualPairOf(noSlots);
  const twoNo = CM.pairScore(["RS232", "GSM/SMS"], [], [g4, rs], manNo);
  assert.equal(twoNo.parts[0].status, "unclear"); assert.ok(twoNo.parts[0].slot); // chưa biết số khe
  // bestPair: datasheet không nêu CM-RS232-485 (compat rỗng) mà manual nêu → vẫn ghép.
  const bp = CM.bestPair(["RS232"], [], [], new Map(), man);
  assert.equal(bp.met, 1); assert.deepEqual(bp.modules.map((m) => m.model), ["CM-RS232-485"]); assert.deepEqual(bp.manualModules, ["CM-RS232-485"]);
  // Hai chức năng cần hai mô-đun khác nhau: hai khe cắm cùng lúc được → cả hai; chưa biết số khe → chỉ một.
  const bp2 = CM.bestPair(["RS232", "GSM/SMS"], [], [{ m: MOD("CM24GGPS") }], new Map([["CM24GGPS", g4.facts]]), man);
  assert.equal(bp2.met, 2); assert.equal(bp2.modules.length, 2);
  const bp2No = CM.bestPair(["RS232", "GSM/SMS"], [], [{ m: MOD("CM24GGPS") }], new Map([["CM24GGPS", g4.facts]]), manNo);
  assert.equal(bp2No.met, 1); assert.equal(bp2No.modules.length, 1);
  // Không có manual: như trước.
  assert.equal(CM.bestPair(["RS232"], [], [], new Map(), null).met, 0);
});
