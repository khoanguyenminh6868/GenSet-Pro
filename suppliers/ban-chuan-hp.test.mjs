// Bản chuẩn ghi số HP của ô "kW/Hp" vào power_hp và từng cặp kW / tốc độ của ô "11/1500 13/1800" (ban-chuan-hp, Khoa duyệt
// 01/12/2026): chỉ số nguồn ghi, không quy đổi kW ↔ HP; ô không chắc thì không ghi; mục đọc sẵn của ô không đổi.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { hpOfPower, speedPairsOf, standardOf } from "./spec-standard.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const SN = globalThis.GenbidSpecNorm;
const norm = (label, value) => SN.normalize({ key: "engPower", label, value }, {});
const hp = (label, value) => hpOfPower(norm(label, value));
const pairs = (label, value) => (speedPairsOf({ label, value }, norm(label, value)) || []).map((n) => [n.num, n.cond.rpm]);

test("HP của ô kW/Hp: đúng số nguồn ghi, điều kiện như mục kW", () => {
  assert.deepEqual(hp("Max Power (kW/Hp)", "1380/1849"), { value: 1849, unit: "hp", cond: null }); // ettes-power KTA50-G3
  assert.deepEqual(hp("Rated Power/Speed(kw/hp/rpm)", "30.1/40/1500"), { value: 40, unit: "hp", cond: { rpm: 1500 } }); // ricardo-weifang n102
  assert.deepEqual(hp("Rated power KW/HP", "63/86"), { value: 86, unit: "hp", cond: null }); // yangdong n118
  assert.deepEqual(hp("Engine Power (kW/PS)", "100/136"), { value: 136, unit: "PS", cond: null });
});

test("ca ÂM: không phải cặp kW / HP thì không ghi HP", () => {
  assert.equal(hp("Rated power ( KW/rpm )", "1380/1849"), null); // nhãn kW/rpm: số sau là tốc độ
  assert.equal(norm("Rated power ( KW/rpm )", "1380/1849").cond.rpm, 1849);
  assert.equal(hp("Engine power (kW)", "618-680"), null); // khoảng
  assert.equal(hp("Engine Power(kw) (prime/standby)", "120/132"), null); // hai mức, không phải HP
  assert.equal(hp("Engine Power (kW)", "21/23"), null); // "a/b" trơ
  assert.equal(hp("Max Power (kW/Hp)", "100/200"), null); // tỉ số 2: không chắc là HP
  assert.equal(hp("Max Power (kW/Hp)", "100/1500"), null); // tỉ số 15 (tốc độ): không ghi
  assert.equal(hp("Rated Power/Speed(kw/rpm)", "36/49/1500"), null); // ricardo n103: nhãn không ghi hp
  assert.equal(hp("Rated power (HP)", "75/3000"), null); // buoc-4-d: hai số trơ dưới nhãn HP
  assert.equal(hp("Engine power", "134hp"), null); // HP một mình: đã là mục hp-giu-nguyen
  assert.equal(hp("Rated power", "17.3:1"), null);
});

test("cặp kW / tốc độ: mỗi cặp một số kèm tốc độ", () => {
  assert.deepEqual(pairs("Rated power ( KW/rpm )", "11/1500 13/1800"), [[11, 1500], [13, 1800]]); // yongcai-elecmama YD385D
  assert.deepEqual(pairs("Rated power ( KW/rpm )", "33/1500 39.6/1800"), [[33, 1500], [39.6, 1800]]);
  assert.deepEqual(pairs("Rated power ( KW/rpm )", "39 kW / 2500 rpm, 42 kW / 2650 rpm"), [[39, 2500], [42, 2650]]); // A495BPG
});

test("ca ÂM: cặp không chắc thì cả ô không ghi", () => {
  assert.deepEqual(pairs("Rated power ( KW/rpm )", "10 . 6/1500 12 . 8/1800 18 . 5/3000 18 . 5/3600"), []); // 3M78
  assert.deepEqual(pairs("Rated power ( KW/rpm )", "11/1500 13/1500"), []); // hai cặp cùng tốc độ
  assert.deepEqual(pairs("Engine Power (kW)", "11/1500 13/1800"), []); // nhãn không nói số sau là tốc độ
  assert.deepEqual(pairs("Engine Power(kw) (prime/standby)", "120/132"), []);
  assert.deepEqual(pairs("Prime / Standby Engine Power", "403kW / 448kW"), []);
  assert.deepEqual(pairs("Rated power ( KW/rpm )", "17/1500 20/1800 rated"), []);
  assert.deepEqual(pairs("Max Power (kW/Hp)", "507/580"), []);
});

const load = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, "cn", `${id}.json`), "utf8"));

test("bản chuẩn: ettes KTA50-G3 có 1849 HP, mục kW cũ giữ nguyên", () => {
  const d = standardOf([load("ettes-power")], { oneSource: [] }).find((x) => x.id === "engine:KTA50G3");
  const h = d.fields.power_hp.find((it) => it.value.hp === 1849);
  assert.ok(h, "thiếu 1849 HP");
  assert.equal(h.unit, "hp");
  assert.equal(h.raw, "1380/1849");
  assert.deepEqual(h.ids, ["ettes-power"]);
  const k = d.fields.power_kwm.find((it) => it.value.kwm === 1380 && it.raw === "1380/1849");
  assert.deepEqual(k.cond, { hp: 1849 }); // mục kW đọc sẵn không đổi
});

test("bản chuẩn: ricardo HP kèm tốc độ; yongcai mỗi cặp một mục kWm có rpm", () => {
  const r = standardOf([load("ricardo-weifang")], { oneSource: [] }).find((x) => x.id === "engine:K4100D");
  assert.deepEqual(r.fields.power_hp.map((it) => it.value), [{ rating: null, rpm: 1500, hp: 40 }]);
  const y = standardOf([load("yongcai-elecmama")], { oneSource: [] }).find((x) => x.id === "engine:YD385D");
  const v = y.fields.power_kwm.map((it) => it.value);
  assert.ok(v.some((x) => x.kwm === 11 && x.rpm === 1500));
  assert.ok(v.some((x) => x.kwm === 13 && x.rpm === 1800));
  assert.ok(v.some((x) => JSON.stringify(x.kwm) === "[11,1500,13,1800]")); // mục cũ của cả ô vẫn còn
});
