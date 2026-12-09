// Chấm truyền thông BĐK không lấy chức năng từ câu phủ định hay từ dòng của biến thể khác (rà soát 09/12/2026), trên datasheet
// thật đã lưu của SmartGen và SICES.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { modelFacts, factsFor } from "./config-bot.mjs";
import * as CM from "./ctl-module.mjs";

const C = globalThis.GenbidCatalog;
const load = (id) => JSON.parse(fs.readFileSync(new URL(`./cn/${id}.json`, import.meta.url), "utf8"));
const sups = [load("smartgen"), load("sices")];
const facts = modelFacts(C.build(sups), sups);
const ctl = (m) => factsFor(facts, "controller", m);
const sub = (k) => CM.SUBS.find((s) => s.k === k);
const has = (model, name) => { const e = CM.commEval(name, ctl(model), []); return e.subs.length > 0 && e.per.every((p) => p.by); };

test("a line that says the function is not there never shows it", () => {
  for (const [line, k] of [["No RS485 port.", "RS485"], ["RS-232 terminal is not supported..", "RS232"],
    ["| 12 | RS485 Interface (not available on GC315)", "RS485"], ["As GC315 does not have CANBUS, it can use", "CAN"],
    ["| 5.18.1 | Serial port 1 RS232 (JA) – Not available for GC315", "RS232"]]) {
    assert.equal(CM.ctlShows(line, sub(k)), null, line);
  }
  // N1: a parameter value, a sentence about other controllers and an exception clause do not deny the function.
  for (const [line, k] of [["| 0: no SMS, 1: SMS enabled", "GSM/SMS"], ["Default: Conventional Engine(not J1939)", "CAN"], ["Modbus RTU, only for controllers without RS485 it uses CAN", "CAN"],
    ["Connect GC315x/GC400x (except for GC315 that has no CAN-BUS interfaces) with CAN-BUS", "CAN"]]) {
    assert.ok(CM.ctlShows(line, sub(k)), line);
  }
  for (const [line, k] of [["| Support of Modbus RTU/TCP, SNMP v1/v2c/v3 (SNMPv3 traps not | supported),", "SNMP"], ["| Display port | Non-isolated RS485,", "RS485"],
    ["I-CR-R | CAN redundancy (CAN FD not supported).", "CAN"], ["| RS232 | Direct / Modbus, non-isolated", "RS232"]]) {
    assert.ok(CM.ctlShows(line, sub(k)), line);
  }
});

test("SmartGen HGM6100N: the sheet says which variants have RS485 / CAN", () => {
  assert.equal(has("HGM6110N", "RS485"), false);
  assert.equal(has("HGM6110N", "CAN J1939"), false);
  assert.equal(has("HGM6110NC", "RS485"), true);
  assert.equal(has("HGM6110CAN", "CAN J1939"), true);
  // The agent's quote of the other variant's line is no proof either.
  const x = { name: "RS485", item: "T: RS485", status: "met", sourceQuote: ctl("HGM6110N").find((f) => /has RS485 port/.test(f.line))?.line || "HGM6110NC/6120NC has RS485 port, HGM6110N/6120N without." };
  CM.commWords(x, ctl("HGM6110N"));
  assert.equal(x.status, "unclear");
});

test("SICES GC315 manual shared with Plus / Link: a Plus line is not the base controller's port", () => {
  assert.ok(ctl("GC315").length, "datasheet lines of GC315");
  for (const k of ["RS485", "RS232", "Ethernet"]) assert.equal(has("GC315", k), false, k);
});

// Soát #1445 C2 + Q1: GC315 Plus / Link keep the functions their own sheet gives; GC315 (base) has CAN (Khoa 09/12/2026).
test("SICES GC315 Plus / Link / base: matrix of communication functions", () => {
  const names = (m) => CM.SUBS.map((s) => s.k).filter((k) => { const e = CM.commEval(k, ctl(m), []); return e.subs.length > 0 && e.per.every((p) => p.by); });
  console.log("GC315", names("GC315").join(","), "| PLUS", names("GC315PLUS").join(","), "| LINK", names("GC315LINK").join(","));
  for (const k of ["RS232", "RS485", "Ethernet", "CAN", "USB", "Modbus", "SNMP"]) assert.ok(names("GC315PLUS").includes(k), `Plus ${k}`);
  for (const k of ["CAN", "USB", "GSM/SMS", "4G", "5G"]) assert.ok(names("GC315LINK").includes(k), `Link ${k}`);
  assert.ok(names("GC315").includes("CAN"), "GC315 base has CAN");
  // E1 (soát #1445 lần 2): the sheet says "(Only GC315Plus…)" / "GC315 LINK version with …": the other variants do NOT have it.
  for (const k of ["RS232", "RS485", "Modbus", "BMS"]) assert.ok(!names("GC315LINK").includes(k), `Link has no ${k}`);
  for (const k of ["4G", "5G", "GSM/SMS"]) assert.ok(!names("GC315PLUS").includes(k), `Plus has no ${k}`);
  for (const k of ["RS232", "RS485", "4G", "5G", "GSM/SMS"]) assert.ok(!names("GC315").includes(k), `base has no ${k}`);
});

// N2: a table-of-contents line ("13.5 CUMMINS GCS-MODBUS ........38") is no evidence of a function.
test("a table-of-contents line never shows a function", () => {
  for (const [line, k] of [["13.5 CUMMINS GCS-MODBUS ......................... 38", "Modbus"], ["5.18 Serial port RS485 …… 102", "RS485"]])
    assert.equal(CM.ctlShows(line, sub(k)), null, line);
  // The same chapter title in the body of the manual (no dot leaders): a heading, not a statement.
  assert.equal(CM.ctlShows("13.5 CUMMINS GCS-MODBUS", sub("Modbus")), null);
  assert.equal(CM.ctlShows("WARNING: ELECTRICITY CAN KILL", sub("CAN")), null);
  assert.equal(CM.ctlShows("Engine type: Cummins QSK-MODBUS, Cummins QST-MODBUS, Cummins QSX-MODBUS", sub("Modbus")), null);
  assert.ok(CM.ctlShows("13.5 Modbus RTU port is supported", sub("Modbus")), "a numbered sentence with a verb still shows");
  assert.ok(CM.ctlShows("Modbus RTU on RS485 port, 38 registers", sub("Modbus")), "a real line still shows");
  // HGM6110N / 6120N (sheet: "… HGM6110N/6120N without" RS485): Modbus / BMS were only that heading's.
  for (const m of ["HGM6110N", "HGM6120N"]) for (const k of ["Modbus", "BMS"]) assert.equal(has(m, k), false, `${m} ${k}`);
  // HGM6110CAN / 6120CAN: the sheet never says they lack RS485, so they keep it (soát #1457 lần 2).
  for (const m of ["HGM6110CAN", "HGM6120CAN"]) for (const k of ["RS485", "Modbus", "BMS"]) assert.equal(has(m, k), true, `${m} ${k}`);
});
