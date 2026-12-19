// Động cơ theo tờ hãng cho cấu hình ghép (dong-co-hang, Khoa 19/12/2026): chỉ khi không dòng NCC nào qua mọi luật chọn ứng viên;
// kWm prime của tờ hãng đúng tần số × hiệu suất tờ đầu phát ghép ≥ kWe HSMT (kVA × 0,8), model nhỏ nhất đạt trước; tối đa 8 như thường.
process.env.GENBID_STD_ENGINE = "0";
process.env.GENBID_STD_CTL = "0";
import { test } from "node:test";
import assert from "node:assert/strict";
import { composeConfigs, makerEngineUses, makerEngineBalance, makerEngineOn, MAKER_ENGINE_LABEL, MAKER_ENGINE_GAP } from "./config-bot.mjs";

const prime = (sid, n, kW, rpm = 1500) => ({ key: "engPrime", label: "Prime power kWm", value: String(kW), kW, rpm, maker: true, supplierId: sid, n, line: `| Prime | ${kW} kWm | ${rpm} rpm |` });
const eff = (sid, n, ...v) => ({ key: "eff", label: "Efficiency (%)", value: String(v[0]), supplierId: sid, n, line: `| Efficiency (%) | ${v.join(" | ")}` });
const NEED = { kva: 80, hz: 50, volts: [400] }; // kWe cần 64
const ALT = [{ model: "UCI274C", make: "Stamford", supplierId: "stamford-avk-china", n: 1005, url: "u", lines: ["l"], kva: 90, label: "H 40 °C", options: [] }];

test("cờ GENBID_MAKER_ENGINE mặc định bật, chỉ \"0\" là tắt", () => {
  assert.equal(makerEngineOn({}), true);
  assert.equal(makerEngineOn({ GENBID_MAKER_ENGINE: "1" }), true);
  assert.equal(makerEngineOn({ GENBID_MAKER_ENGINE: " 0 " }), false);
});

test("makerEngineUses: chỉ số prime của tờ CHÍNH hãng, đúng tần số HSMT; không tần số thì không dòng", () => {
  const facts = new Map([
    ["engine:E80", [prime("yuchai", 1001, 80)]],
    ["engine:E60HZ", [prime("yuchai", 1002, 90, 1800)]],
    ["engine:NOTMAKER", [{ ...prime("ncc-a", 101, 80), maker: false }]],
  ]);
  const cat = { engines: [{ key: "E80", model: "E80", make: "Yuchai", uses: [] }, { key: "E60HZ", model: "E60HZ", make: "Yuchai", uses: [] }, { key: "NOTMAKER", model: "NOTMAKER", make: "X", uses: [] }] };
  const u = makerEngineUses(cat, facts, 50);
  assert.deepEqual([...u.keys()], ["E80"]);
  const x = u.get("E80")[0];
  assert.equal(x.supplierId, "yuchai"); assert.equal(x.n, 1001); assert.equal(x.line, "| Prime | 80 kWm | 1500 rpm |");
  assert.equal(x.makerEngine.kwm, 80); assert.equal(x.freq, 50);
  assert.deepEqual([...makerEngineUses(cat, facts, 60).keys()], ["E60HZ"]);
  assert.equal(makerEngineUses(cat, facts, null).size, 0);
});

test("makerEngineBalance: kWm × hiệu suất thấp nhất của tờ đầu phát; không có hiệu suất thì không kết luận", () => {
  const facts = new Map([["alternator:UCI274C", [eff("stamford-avk-china", 1005, 93.5, 94.2)]]]);
  const ok = makerEngineBalance({ kwm: 80, freq: 50 }, "UCI274C", { facts, needKva: 80 });
  assert.equal(ok.ok, true); assert.equal(ok.eff, 93.5); assert.equal(ok.need, 64);
  assert.equal(makerEngineBalance({ kwm: 60, freq: 50 }, "UCI274C", { facts, needKva: 80 }).ok, false);
  assert.equal(makerEngineBalance({ kwm: 80, freq: 50 }, "NOEFF", { facts, needKva: 80 }), null);
});

test("composeConfigs với dòng tờ hãng: động cơ fromMaker, không NCC, nhỏ nhất đạt trước, bỏ động cơ thiếu công suất", () => {
  const facts = new Map([["alternator:UCI274C", [eff("stamford-avk-china", 1005, 93.5)]]]);
  const row = (key, make, kwm, n) => ({ e: { key, model: key, make }, u: { supplierId: "maker-x", n, line: `| ${key} | ${kwm} |`, makerEngine: { kwm, freq: 50, src: { supplierId: "maker-x", n, line: `| ${key} | ${kwm} |` } } }, a: null, ruled: [], score: 100 });
  const rows = [row("BIG", "Yuchai", 150, 3), row("SMALL", "Weichai", 60, 1), row("MID", "Deutz", 80, 2)];
  const r = composeConfigs({ rows, top: [], need: NEED, makerList: ALT, facts, suppliers: [] });
  assert.deepEqual(r.configs.map((c) => c.engine.model), ["MID", "BIG"]);
  for (const c of r.configs) {
    assert.equal(c.engine.fromMaker, true); assert.equal(c.engine.label, MAKER_ENGINE_LABEL); assert.equal(c.engine.src.kind, "maker");
    assert.deepEqual(c.suppliers, []);
    assert.ok(c.gaps.includes(MAKER_ENGINE_GAP));
    assert.equal(c.alternator.model, "UCI274C");
    assert.match(c.composedWhy.engine, /kWm prime 50 Hz × hiệu suất đầu phát 93,5% = .* kWe ≥ 64 kWe/);
  }
  // Đầu phát không ghi hiệu suất trên tờ: không cấu hình (không đoán hiệu suất).
  assert.equal(composeConfigs({ rows, top: [], need: NEED, makerList: ALT, facts: new Map(), suppliers: [] }).configs.length, 0);
});
