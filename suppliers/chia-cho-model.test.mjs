// node --test suppliers/chia-cho-model.test.mjs — luật B chỉ chờ model CÒN VỚI TỚI danh sách (chia-cho-model, Khoa duyệt
// 14/12/2026 "ok sửa luật chia chỗ"). Trước đây một model cùng hãng chưa có chỗ mà dòng tốt nhất của nó không bao giờ vào
// (IB2500291421#0: Mitsubishi S6A3-PTAA 160 điểm) giữ `least` = 0, nên dòng thứ ba điểm cao của model khác cùng hãng (acepow
// 251, rcg 229, jianghao 175) chờ mãi và chỗ rơi vào hãng khác điểm thấp hơn (165–167). Nay model chỉ được chờ khi dòng tốt
// nhất của nó vẫn vào kịp các chỗ còn lại nếu mọi dòng cùng hãng phải chờ đứng trước nó thật sự chờ.
import test from "node:test";
import assert from "node:assert/strict";
import { candidates, hintsOf } from "./config-bot.mjs";

const C = globalThis.GenbidCatalog;
const H = "| Model | Prime kVA | Prime kW | Engine |";
const set = (id, mk, rows, conf = "low") => ({ id, country: "CN", confidence: conf, specTables: [{ n: 101, title: `${mk} gensets 50Hz`, header: [H], rows }] });
const free = () => ({ ...hintsOf("Chương V. Yêu cầu kỹ thuật\n50 Hz"), engineMakes: [], altMakes: [], ctrlMakes: [], ctrlModels: [] });
const cap = { value: 400, unit: "kVA" };
const run = (list, o = {}) => candidates(C.build(list), cap, free(), { suppliers: list, patches: false, pinTop: 0, makeCap: 10, ...o });
const withEnv = (env, fn) => {
  const old = Object.fromEntries(Object.keys(env).map((k) => [k, process.env[k]]));
  for (const [k, v] of Object.entries(env)) if (v === undefined) delete process.env[k]; else process.env[k] = v;
  try { return fn(); } finally { for (const [k, v] of Object.entries(old)) if (v === undefined) delete process.env[k]; else process.env[k] = v; }
};
const ids = (top) => top.map((r) => `${r.u.supplierId}|${r.e.model}`);
const ofMake = (top, mk) => top.filter((r) => (r.e.make || "").startsWith(mk));
// Mitsubishi: S6R2-PTA của ba NCC điểm cao; S6A3-PTAA của một NCC điểm thấp (dưới mọi dòng Yuchai). Yuchai: bốn model điểm giữa.
const mitsu = (lowConf = "low", yConf = "medium") => [
  set("m1", "Mitsubishi", ["| M1 | 420 | 336 | S6R2-PTA |"], "high"),
  set("m2", "Mitsubishi", ["| M2 | 420 | 336 | S6R2-PTA |"], "high"),
  set("m3", "Mitsubishi", ["| M3 | 420 | 336 | S6R2-PTA |"], "high"),
  set("m4", "Mitsubishi", ["| M4 | 420 | 336 | S6A3-PTAA |"], lowConf),
  set("y1", "Yuchai", ["| Y1 | 420 | 336 | YC6K520-D30 |", "| Y2 | 420 | 336 | YC6MJ500L-D21 |"], yConf),
  set("y2", "Yuchai", ["| Y3 | 420 | 336 | YC6T550L-D21 |", "| Y4 | 420 | 336 | YC6MK420-D30 |"], yConf),
];

test("ca Mitsubishi: model chưa có chỗ mà dòng tốt nhất không với tới thì không giữ dòng thứ ba của model khác cùng hãng", () => {
  const list = mitsu();
  const all = run(list, { max: 30 }).all, sc = (id) => all.find((r) => r.u.supplierId === id).score;
  // Thứ tự điểm của dữ liệu thử: M (cao) > Y (giữa) > S6A3-PTAA (thấp).
  assert.ok(sc("m3") > sc("y1") && sc("y1") > sc("m4"), `${sc("m3")} ${sc("y1")} ${sc("m4")}`);
  const top = run(list, { max: 5 }).top;
  // Ba dòng S6R2-PTA (m3 là dòng thứ ba) + hai dòng Yuchai; S6A3-PTAA (thấp, không với tới) không chặn m3.
  assert.deepEqual(ofMake(top, "Mitsubishi").map((r) => r.u.supplierId).sort(), ["m1", "m2", "m3"]);
  assert.equal(ofMake(top, "Yuchai").length, 2);
  // B tắt cho cùng kết quả ở đây (luật B không còn tác dụng phụ "nhường chỗ cho hãng khác").
  const off = withEnv({ GENBID_CAND_B: "0" }, () => run(list, { max: 5 }).top);
  assert.deepEqual(ids(top).sort(), ids(off).sort());
});

test("model mới đủ điểm vẫn được chia chỗ trước dòng thứ ba (ý Khoa 20/11/2026 giữ nguyên)", () => {
  // S6A3-PTAA điểm giữa, Yuchai thấp: S6A3-PTAA với tới nên dòng thứ ba của S6R2-PTA chờ nó (B tắt: ba S6R2-PTA).
  const list = mitsu("medium", "low");
  const models = (top) => ofMake(top, "Mitsubishi").map((r) => r.e.model).sort();
  assert.deepEqual(models(run(list, { max: 3 }).top), ["S6A3-PTAA", "S6R2-PTA", "S6R2-PTA"]);
  assert.deepEqual(models(withEnv({ GENBID_CAND_B: "0" }, () => run(list, { max: 3 }).top)), ["S6R2-PTA", "S6R2-PTA", "S6R2-PTA"]);
});

test("biên với tới: dòng của model mới vào kịp các chỗ còn lại khi dòng chờ cùng hãng nhường thì vẫn được chờ, thiếu một chỗ thì không", () => {
  // Sau hai dòng S6R2-PTA: avail = dòng S6R2-PTA thứ ba (chờ), Y1, Y2, Y3, Y4, m4. Đứng trước m4: 5 dòng, trừ m3 chờ = 4 dòng.
  // max 7 → còn 5 chỗ: 4 < 5 → m4 với tới, dòng S6R2-PTA thứ ba chờ; m4 vào ở chỗ thứ 7 (sau bốn Yuchai), dòng thứ ba ra.
  const models = (top) => ofMake(top, "Mitsubishi").map((r) => r.e.model).sort();
  assert.deepEqual(models(run(mitsu(), { max: 7 }).top), ["S6A3-PTAA", "S6R2-PTA", "S6R2-PTA"]);
  // max 6 → còn 4 chỗ: 4 < 4 sai → m4 không với tới, dòng S6R2-PTA thứ ba vào chỗ thứ 3.
  assert.deepEqual(models(run(mitsu(), { max: 6 }).top), ["S6R2-PTA", "S6R2-PTA", "S6R2-PTA"]);
});

test("hãng chỉ một model: luật mới như cũ (model tự với tới, dòng thứ ba vào theo điểm)", () => {
  const list = mitsu().filter((s) => s.id !== "m4");
  const on = run(list, { max: 5 }).top, off = withEnv({ GENBID_CAND_B: "0" }, () => run(list, { max: 5 }).top);
  assert.deepEqual(ids(on), ids(off));
  assert.equal(ofMake(on, "Mitsubishi").length, 3);
});

test("bằng điểm: kết quả không phụ thuộc thứ tự NCC / dòng trong dữ liệu", () => {
  // Hai model Yuchai mới điểm bằng nhau ở biên; đảo thứ tự NCC và thứ tự dòng trong bảng.
  const base = mitsu("medium");
  const rev = base.slice().reverse().map((s) => ({ ...s, specTables: s.specTables.map((t) => ({ ...t, rows: t.rows.slice().reverse() })) }));
  for (const max of [4, 5, 6, 7, 8]) assert.deepEqual(ids(run(base, { max }).top), ids(run(rev, { max }).top), `max ${max}`);
});

test("NCC thứ hai: model đã có một NCC mà dòng NCC mới ngoài tầm với không giữ `least` của hãng; dòng NCC mới vẫn vào ngay khi tới lượt", () => {
  // S6A3-PTAA: m4 điểm cao (vào sớm, 1 NCC), m5 điểm thấp (NCC thứ hai, dưới mọi dòng Yuchai).
  const list = [...mitsu("high"), set("m5", "Mitsubishi", ["| M5 | 420 | 336 | S6A3-PTAA |"], "low")];
  const top = run(list, { max: 6 }).top;
  // Trước: least = 1 (S6A3-PTAA có 1 dòng) → m3 (S6R2-PTA thứ ba) chờ m5 mà m5 không bao giờ tới; nay m3 vào.
  assert.deepEqual(ofMake(top, "Mitsubishi").map((r) => r.u.supplierId).sort(), ["m1", "m2", "m3", "m4"]);
  // Đủ chỗ cho mọi dòng: m5 (NCC mới của S6A3-PTAA) vào như trước.
  assert.ok(run(list, { max: 30 }).top.some((r) => r.u.supplierId === "m5"));
});
