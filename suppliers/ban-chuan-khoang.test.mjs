// Bản chuẩn: số vỡ dấu cách của ô kW / tốc độ ("10 . 6/1500 12 . 8/1800") và ô khoảng công suất ("618-680") (ban-chuan-khoang,
// Khoa 02/12/2026). Chỉ đọc khi rõ ràng; không chắc thì không ghi; ô khoảng lưu hai đầu { min, max }, không trung bình.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { dotPairsOf, dotted, standardOf, moveEnginePower } from "./spec-standard.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const L = "Rated power ( KW/rpm )";
const pairs = (label, value) => { const r = dotPairsOf({ label, value }); return r === undefined ? undefined : r === null ? null : r.map((n) => [n.num, n.cond.rpm]); };

test("dotted: đúng dạng 'chữ số, cách, chấm, cách, chữ số'", () => {
  assert.equal(dotted("10 . 6/1500"), true);
  assert.equal(dotted("13 . 5/3000 15/3600"), true);
  for (const t of ["10.6/1500", "10. 6", "10 .6", "10 , 6", "a . 6", "1,380/1,849", "618-680"]) assert.equal(dotted(t), false, t);
});

test("cặp 'N . N/tốc độ' rõ ràng: mỗi cặp một số kW kèm tốc độ", () => {
  assert.deepEqual(pairs(L, "10 . 6/1500 12 . 8/1800 18 . 5/3000 18 . 5/3600"), [[10.6, 1500], [12.8, 1800], [18.5, 3000], [18.5, 3600]]); // 3M78
  assert.deepEqual(pairs(L, "13 . 5/3000 15/3600"), [[13.5, 3000], [15, 3600]]); // EV80
  assert.deepEqual(pairs(L, "13 . 5/3000"), [[13.5, 3000]]);
});

test("ca ÂM: không chắc thì null (không ghi), không dính dấu cách thì undefined", () => {
  assert.equal(pairs(L, "11/1500 13/1800"), undefined, "không vỡ dấu cách: đường (b) của #1307");
  assert.equal(pairs(L, "10 . 6"), null, "một số, không tốc độ");
  assert.equal(pairs(L, "10 . 6/1500 12 . 8/1500"), null, "hai cặp cùng tốc độ");
  assert.equal(pairs("Engine Power (kW)", "10 . 6/1500 12 . 8/1800"), null, "nhãn không nói số sau là tốc độ");
  assert.equal(pairs("Max Power (kW/Hp)", "10 . 6/14 . 2"), null, "kW / HP: số sau không là tốc độ");
  assert.equal(pairs(L, "10 . 6/1500 rated 12 . 8/1800"), null, "chữ lạ giữa các cặp");
  assert.equal(pairs(L, "10 . 6/1500 (12 . 8/1800)"), null, "ngoặc");
  assert.equal(pairs(L, "1 0 . 6/1500"), null, "số vỡ kiểu khác");
});

const load = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, "cn", `${id}.json`), "utf8"));
const engines = (id) => standardOf([load(id)], { oneSource: [] }).filter((d) => d.part === "engine" && d.fields);

test("bản chuẩn: yongcai 3M78 / EV80 — mỗi cặp một mục kWm kèm rpm, không còn mảng [10, 6, 1500, …]", () => {
  const std = engines("yongcai-elecmama");
  const dots = [];
  for (const d of std) for (const it of d.fields.power_kwm || []) {
    if (String(it.raw).includes(" . ")) dots.push({ d, it });
    assert.ok(!Array.isArray(it.value.kwm) || !String(it.raw).includes(" . "), `mảng sai ${JSON.stringify(it.value.kwm)} ở ${d.id}`);
  }
  const m = new Map();
  for (const { d, it } of dots) {
    assert.equal(typeof it.value.kwm, "number", d.id);
    assert.equal(typeof it.value.rpm, "number", d.id);
    m.set(`${d.id}|${it.value.kwm}`, it.value.rpm);
  }
  assert.equal(m.get("engine:3M78|10.6"), 1500);
  assert.equal(m.get("engine:3M78|12.8"), 1800);
  assert.equal(m.get("engine:3M78|18.5") === 3000 || m.get("engine:3M78|18.5") === 3600, true);
  assert.equal(dots.filter((x) => x.d.id === "engine:3M78").length, 4);
  const ev = dots.filter((x) => x.it.raw.startsWith("13 . 5") || x.it.raw.includes("13 . 5/3000"));
  assert.deepEqual(ev.map((x) => [x.it.value.kwm, x.it.value.rpm]).sort((a, b) => a[1] - b[1]), [[13.5, 3000], [15, 3600]]);
  // Không còn mục `options` (mảng) cho hai ô đó.
  assert.ok(!dots.some((x) => Array.isArray(x.it.value.kwm)));
});

test("bản chuẩn: ô khoảng lưu hai đầu { min, max }, giữ điều kiện của nguồn, không trung bình", () => {
  const std = engines("eastern-lion-fuan");
  const get = (id) => (std.find((d) => d.id === id)?.fields.power_kwm || []).filter((it) => it.value.kwm && typeof it.value.kwm === "object");
  const a = get("engine:WD129TAD23");
  assert.equal(a.length, 1);
  assert.deepEqual(a[0].value, { rating: null, rpm: null, kwm: { min: 235, max: 259 } });
  assert.equal(a[0].raw, "235-259");
  assert.equal(a[0].unit, "kW");
  assert.ok(a[0].missing.includes("speed"), "điều kiện thiếu giữ như nguồn");
  for (const d of std) for (const it of d.fields.power_kwm || []) if (it.value.kwm && typeof it.value.kwm === "object") {
    assert.deepEqual(Object.keys(it.value.kwm).sort(), ["max", "min"]);
    assert.ok(it.value.kwm.min > 0 && it.value.kwm.max > it.value.kwm.min);
    assert.ok(![it.value.kwm.min, it.value.kwm.max].includes((it.value.kwm.min + it.value.kwm.max) / 2));
  }
});

test("moveEnginePower: ô khoảng HP / không đơn vị cũng giữ hai đầu theo cột", () => {
  const f = { power_kwm: [{ value: { min: 80, max: 90 }, unit: "hp", cond: { rpm: 1800 }, raw: "80-90hp", missing: [] }, { value: { min: 50, max: 60 }, unit: null, raw: "50-60", missing: ["unit"] }] };
  moveEnginePower(f);
  assert.deepEqual(f.power_hp.map((x) => x.value), [{ rating: null, rpm: 1800, hp: { min: 80, max: 90 } }]);
  assert.deepEqual(f.power_kwm.map((x) => x.value), [{ rating: null, rpm: null, figure: { min: 50, max: 60 } }]);
});
