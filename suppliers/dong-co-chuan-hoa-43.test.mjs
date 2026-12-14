// node --test suppliers/dong-co-chuan-hoa-43.test.mjs — dong-co-chuan-hoa-43 (Khoa duyệt 14/12/2026): 43 động cơ có công suất theo đường cũ.
// (1) Một mục không đọc được → CHỈ mục đó hiện chữ nguồn nguyên văn (powerOf / speedOf của web/spec-std.js), số khác vẫn vào bản chuẩn.
// (2) Model chỉ có HP (power_hp) hiện HP. (3) Ô "HP / tốc độ" (yangdong n109) đọc thành HP + rpm (`hpSpeedOf`). (4) Ô dính số fdk-energy
// n1007 / n1274 sửa bằng ngoại lệ tường minh (`POWER_CELL_FIX`) khi chính tệp nguồn còn đủ dòng chứng minh. Dòng nguồn thật của suppliers/.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { hpSpeedOf, powerCellFixOf, POWER_CELL_FIX } from "./spec-standard.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(new URL("../web/spec-std.js", import.meta.url).href);
await import(new URL("../web/loc-dong-co.js", import.meta.url).href);
const S = globalThis.GenbidSpecStd, SN = globalThis.GenbidSpecNorm;
const it = (value, ids, extra = {}) => ({ value, suppliers: ids.length, ids, ...extra });

test("powerOf: mục không đọc được có chữ nguồn → chỉ mục đó hiện nguyên văn, số khác vẫn hiện; không chữ nguồn → null như trước", () => {
  const ok = it({ rating: "standby", rpm: 1500, kwm: 106 }, ["fdk-energy"], { unit: "kW" });
  const bad = it({ rating: "prime", rpm: null, kwm: 961500 }, ["fdk-energy"], { unit: "kW", raw: "961500" });
  const c = S.groupOf("power", { power_kwm: [ok, bad] });
  assert.deepEqual(c.values.map((v) => [v.label, v.suppliers]), [["106 kWm", 1], ["961500 (nguồn ghi như vậy, chưa đọc được số)", 1]]);
  assert.equal(c.values[1].col, "raw");
  const { raw, ...noRaw } = bad;
  assert.equal(S.groupOf("power", { power_kwm: [ok, noRaw] }), null, "không có chữ nguồn: không có gì để hiện nguyên văn");
  // Hai NCC cùng chữ nguyên văn: một giá trị, hợp NCC.
  const two = S.powerOf({ power_kwm: [ok, bad, { ...bad, ids: ["x"] }] });
  assert.equal(two.values.filter((v) => v.col === "raw").length, 1);
  assert.equal(two.values.find((v) => v.col === "raw").suppliers, 2);
});

test("powerOf: chỉ có power_hp → HP như nguồn ghi (kèm tốc độ nếu có); không quy đổi kWm", () => {
  const c = S.groupOf("power", { power_hp: [it({ rating: null, rpm: 3000, hp: 75 }, ["yangdong"], { unit: "hp", cond: { rpm: 3000 } })] });
  assert.deepEqual(c.values.map((v) => [v.label, v.conds.map((x) => x.label)]), [["75 HP", ["3000 rpm"]]]);
  assert.equal(S.groupOf("power", {}), null);
});

test("speedOf: ô hai tốc độ / khoảng là một giá trị; chữ không đọc được có raw hiện nguyên văn; mọi số vào khoá lọc (nums)", () => {
  const c = S.groupOf("speed", { speed: [it(1500, ["a", "b"], { unit: "rpm" }), it([1500, 1800], ["c"], { unit: "rpm" }), it("3000-3600", ["d"], { unit: "rpm" }), it("12V", ["e"], { raw: "12V" })] });
  assert.deepEqual(c.values.map((v) => v.label), ["1500 rpm", "1500 / 1800 rpm", "3000–3600 rpm", "12V (nguồn ghi như vậy, chưa đọc được số)"]);
  assert.deepEqual(c.top, [1500]);
  assert.equal(c.text, "1500 rpm");
  assert.equal(S.groupOf("speed", { speed: [it("abc", ["e"])] }), null, "không raw: đường cũ");
  const L = globalThis.GenbidLocDongCo;
  assert.deepEqual(L.withStd({}, [{ key: "speed", std: c, values: c.values }]).speed, [1500, 1800, 3000, 3600]);
});

test("hpSpeedOf: 'Rated power (HP) | 75/3000' (yangdong n109) → 75 HP @ 3000 rpm; ô / nhãn khác không", () => {
  const n = (label, value) => SN.normalize({ key: "engPower", label, value }, {});
  const sp = (label, value) => ({ key: "engPower", label, value });
  const r = hpSpeedOf(sp("Rated power (HP)", "75/3000"), n("Rated power (HP)", "75/3000"));
  assert.equal(r.num, 75);
  assert.equal(r.unit, "hp");
  assert.equal(r.cond.rpm, 3000);
  assert.ok(!r.missing.includes("ambiguous"));
  for (const [l, v] of [["Rated power (HP)", "75/1100"], ["Rated power (HP)", "1500/3000"], ["Rated power (HP)", "75/86"], ["Rated power KW/HP", "55/1500"], ["Rated power (HP)", "27/3000 32/3000"]])
    assert.equal(hpSpeedOf(sp(l, v), n(l, v)), null, `${l} | ${v}`);
  // Nguồn còn đúng dòng.
  const t = fs.readFileSync(path.join(ROOT, "sources", "yangdong", "109.md"), "utf8");
  assert.ok(t.includes("| Rated power (HP) | 27/3000 | 32/3000 | 38/3000 | 46/3000 | 57/3000 | 75/3000 | 90/3000"));
});

test("POWER_CELL_FIX: chỉ đúng NCC + n + nhãn + ô, và chỉ khi tệp nguồn còn mọi dòng chứng minh", () => {
  assert.equal(POWER_CELL_FIX.length, 2);
  const sp = { key: "engPower", label: "Prime power / Speed (KW/RPM)", value: "961500" };
  assert.equal(powerCellFixOf("fdk-energy", 1007, sp), "96/1500");
  assert.equal(powerCellFixOf("fdk-energy", 1274, { ...sp, value: "8901500" }), "890/1500");
  assert.equal(powerCellFixOf("fdk-energy", 1006, sp), null);
  assert.equal(powerCellFixOf("fdk-energy", 1007, { ...sp, value: "96/1500" }), null);
  assert.equal(powerCellFixOf("other", 1007, sp), null);
  for (const e of POWER_CELL_FIX) {
    const L = fs.readFileSync(path.join(ROOT, "sources", e.s, `${e.n}.md`), "utf8").split(/\r?\n/).map((l) => l.trim());
    for (const l of e.proof) assert.equal(L.filter((x) => x === l).length, 1, `${e.s} n${e.n}: ${l}`);
    const r = SN.normalize({ key: "engPower", label: e.label, value: e.to }, {});
    assert.equal(r.unit, "kW");
    assert.equal(r.cond.rpm, 1500);
    assert.equal(`${r.num}/1500`, e.to);
  }
});
