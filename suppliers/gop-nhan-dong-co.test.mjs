// node --test suppliers/gop-nhan-dong-co.test.mjs — gop-nhan-dong-co (Khoa 15/12/2026 đáp C2 soát #1696: "làm gộp nhãn luôn"): mục
// "Thông số động cơ" gộp CÙNG một số hãng ghi "kWm" và "kW" net cùng mức thành một ô (GenbidToMay.mkPowerMerge, chỉ màn hiện).
// Ca thật: Perkins 1103A-33TG1 (catalog n5001 kWm theo Hz + tờ perkins.com n1070 kW net theo rpm). Bản chuẩn, Gợi ý không đổi.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { standardOf } from "./spec-standard.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
for (const f of ["spec-std.js", "to-may.js"]) await import(pathToFileURL(path.join(HERE, "..", "web", f)).href);
const S = globalThis.GenbidSpecStd, TM = globalThis.GenbidToMay;
const PERKINS = JSON.parse(fs.readFileSync(path.join(HERE, "cn", "perkins.json"), "utf8"));
const merged = (fields) => TM.mkPowerMerge(S.groupOf("power", fields, String, null, { part: true }).values, fields);
const it = (kwm, rating, unit, cond = {}) => ({ value: { rating, rpm: cond.rpm || null, kwm }, unit, cond: { rating, ...cond }, ids: ["h"], maker: true });

test("1103A-33TG1 (dữ liệu thật): 8 số hãng → 4 ô '41 / 46 / 49 / 54 kWm', ghi chú giữ chữ từng tờ", () => {
  const d = standardOf([PERKINS]).find((x) => x.id === "engine:1103A33TG1"), sp = S.makerSplit(d.fields, S.GROUPS.power.fields, new Set(d.makers));
  const out = merged(sp.mk);
  assert.deepEqual(out.map((v) => v.label), ["41 kWm", "46 kWm", "49 kWm", "54 kWm"]);
  assert.deepEqual(out.map((v) => v.merged), [["41 kWm", "41 kW"], ["46 kWm", "46 kW"], ["49 kWm", "49 kW"], ["54 kWm", "54 kW"]]);
  assert.equal(out[0].note, "cùng số, tờ hãng ghi: 41 kWm (liên tục (prime), 50 Hz); 41 kW (liên tục (prime), 1500 rpm, công suất net)");
  assert.equal(out[3].note, "cùng số, tờ hãng ghi: 54 kWm (dự phòng (standby), 60 Hz); 54 kW (dự phòng (standby), 1800 rpm, công suất net)");
});

test("gộp: cùng số, cùng mức, kW net, 50 Hz ↔ 1500 rpm (60 Hz ↔ 1800 rpm); mục không ghi tần số / tốc độ không chặn", () => {
  assert.deepEqual(merged({ power_kwm: [it(41, "prime", "kWm", { hz: 50 }), it(41, "prime", "kW", { rpm: 1500, output: "net" })] }).map((v) => v.label), ["41 kWm"]);
  assert.deepEqual(merged({ power_kwm: [it(49, "prime", "kWm", { hz: 60 }), it(49, "prime", "kW", { rpm: 1800, hz: 60, output: "net" })] }).map((v) => v.label), ["49 kWm"]);
  assert.deepEqual(merged({ power_kwm: [it(72, "prime", "kWm", { hz: 50 }), it(72, "prime", "kW", { output: "net" })] }).map((v) => v.label), ["72 kWm"]);
});

test("KHÔNG gộp: kW gross / không ghi net, kWm gross, khác mức, mức không ghi, tần số trái nhau, số khác, một nguồn internet với tờ hãng", () => {
  const two = (a, b) => merged({ power_kwm: [a, b] }).map((v) => v.label);
  assert.deepEqual(two(it(304, "standby", "kWm"), it(304, "standby", "kW", { rpm: 1500, output: "gross" })), ["304 kWm", "304 kW"]);
  assert.deepEqual(two(it(304, "standby", "kWm"), it(304, "standby", "kW", { rpm: 1500 })), ["304 kWm", "304 kW"], "kW không ghi net: có thể là kWe");
  assert.deepEqual(two(it(304, "standby", "kWm", { output: "gross" }), it(304, "standby", "kW", { output: "net" })), ["304 kWm", "304 kW"]);
  assert.deepEqual(two(it(349, "standby", "kWm", { hz: 50 }), it(349, "prime", "kW", { rpm: 1500, output: "net" })), ["349 kWm", "349 kW"]);
  assert.deepEqual(two(it(349, null, "kWm", { hz: 50 }), it(349, null, "kW", { rpm: 1500, output: "net" })), ["349 kWm", "349 kW"]);
  assert.deepEqual(two(it(349, "prime", "kWm", { hz: 60 }), it(349, "prime", "kW", { rpm: 1500, output: "net" })), ["349 kWm", "349 kW"]);
  assert.deepEqual(two(it(5, "prime", "kWm", { hz: 50 }), it(5, "prime", "kW", { rpm: 1800, hz: 50, output: "net" })), ["5 kWm", "5 kW"], "1800 rpm ghi cùng 50 Hz: trái nhau");
  assert.deepEqual(two(it(41, "prime", "kWm", { hz: 50 }), it(42, "prime", "kW", { rpm: 1500, output: "net" })), ["41 kWm", "42 kW"]);
  // Hai mục cùng mức nhưng ô kWm có thêm mục 60 Hz: tần số trái nhau trong cả hai ô → để riêng.
  assert.deepEqual(merged({ power_kwm: [it(349, "prime", "kWm", { hz: 50 }), it(349, "prime", "kWm", { hz: 60 }), it(349, "prime", "kW", { rpm: 1500, output: "net" })] }).map((v) => v.label), ["349 kWm", "349 kW"]);
  const one = { ...it(41, "prime", "kW", { rpm: 1500, output: "net" }), origin: "one-source" };
  assert.deepEqual(two(it(41, "prime", "kWm", { hz: 50 }), one), ["41 kWm", "41 kW"]);
});

test("ô không gộp giữ đúng chữ cũ của màn ('điều kiện: …'); HP / số không đơn vị không đụng", () => {
  const out = merged({ power_kwm: [it(41, "prime", "kWm", { hz: 50 })], power_hp: [{ value: { rating: "prime", hp: 55 }, unit: "HP", cond: { rating: "prime" }, ids: ["h"], maker: true }] });
  assert.deepEqual(out, [{ label: "41 kWm", note: "điều kiện: liên tục (prime), 50 Hz" }, { label: "55 HP", note: "điều kiện: liên tục (prime)" }]);
});
