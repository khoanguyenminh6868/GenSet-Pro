// node --test suppliers/chia-cho-cung-ncc.test.mjs — dòng LẶP chờ NCC khác của cùng model (chia-cho-cung-ncc, Khoa duyệt
// 14/12/2026; nối tiếp #1685 câu 2): dòng thứ hai CÙNG NCC + CÙNG model động cơ (chỉ khác đầu phát / tổ máy) chờ khi model đó
// còn dòng của NCC KHÁC (chưa có dòng model đó) với tới danh sách; hết NCC khác với tới thì dòng lặp vào như luật B.
import test from "node:test";
import assert from "node:assert/strict";
import { candidates, hintsOf } from "./config-bot.mjs";

const C = globalThis.GenbidCatalog;
const H = "| Model | Prime kVA | Prime kW | Engine | Alternator |";
const set = (id, mk, rows, conf = "low") => ({ id, country: "CN", confidence: conf, specTables: [{ n: 101, title: `${mk} gensets 50Hz`, header: [H], rows }] });
const free = () => ({ ...hintsOf("Chương V. Yêu cầu kỹ thuật\n50 Hz"), engineMakes: [], altMakes: [], ctrlMakes: [], ctrlModels: [] });
const cap = { value: 400, unit: "kVA" };
const run = (list, o = {}) => candidates(C.build(list), cap, free(), { suppliers: list, patches: false, pinTop: 0, makeCap: 10, ...o });
const withEnv = (env, fn) => {
  const old = Object.fromEntries(Object.keys(env).map((k) => [k, process.env[k]]));
  for (const [k, v] of Object.entries(env)) if (v === undefined) delete process.env[k]; else process.env[k] = v;
  try { return fn(); } finally { for (const [k, v] of Object.entries(old)) if (v === undefined) delete process.env[k]; else process.env[k] = v; }
};
const gs = (r) => r.u.line.split("|")[1].trim();
const ids = (top) => top.map((r) => `${r.u.supplierId}|${gs(r)}|${r.e.model}`);
const mit = (top) => top.filter((r) => (r.e.make || "").startsWith("Mitsubishi")).map((r) => `${r.u.supplierId}|${gs(r)}`).sort();
// Mitsubishi S6R2-PTA: NCC a hai tổ máy (A1, A2) điểm cao, NCC b một tổ máy điểm thấp (dưới mọi dòng Yuchai). Yuchai: bốn model điểm giữa.
const data = (bConf = "low") => [
  set("a", "Mitsubishi", ["| A1 | 420 | 336 | S6R2-PTA | Stamford HCI544C |", "| A2 | 420 | 336 | S6R2-PTA | Stamford HCI544D |"], "high"),
  set("b", "Mitsubishi", ["| B1 | 420 | 336 | S6R2-PTA | Stamford HCI544C |"], bConf),
  set("y1", "Yuchai", ["| Y1 | 420 | 336 | YC6K520-D30 | Stamford HCI544C |", "| Y2 | 420 | 336 | YC6MJ500L-D21 | Stamford HCI544C |"], "medium"),
  set("y2", "Yuchai", ["| Y3 | 420 | 336 | YC6T550L-D21 | Stamford HCI544C |", "| Y4 | 420 | 336 | YC6MK420-D30 | Stamford HCI544C |"], "medium"),
];

test("dữ liệu thử: A > Yuchai > B1", () => {
  const all = run(data(), { max: 30 }).all, sc = (m) => all.find((r) => gs(r) === m).score;
  assert.ok(sc("A2") > sc("Y1") && sc("Y4") > sc("B1"), `${sc("A2")} ${sc("Y1")} ${sc("B1")}`);
});

test("dòng lặp của NCC a chờ dòng NCC b của cùng model khi b với tới", () => {
  // Sau A1 còn 5 chỗ; đứng trước B1: A2 (lặp) + 4 Yuchai = 5, trừ dòng lặp = 4 < 5 → B1 với tới, A2 chờ và ra khỏi 6 dòng.
  assert.deepEqual(mit(run(data(), { max: 6 }).top), ["a|A1", "b|B1"]);
  // B tắt: theo điểm như cũ.
  assert.deepEqual(mit(withEnv({ GENBID_CAND_B: "0" }, () => run(data(), { max: 6 }).top)), ["a|A1", "a|A2"]);
});

test("biên: NCC khác không với tới thì dòng lặp vào như trước (không lượt nào ít dòng hơn)", () => {
  // max 5: sau A1 còn 4 chỗ, 4 < 4 sai → B1 ngoài tầm, A2 vào ở chỗ thứ hai.
  const top = run(data(), { max: 5 }).top;
  assert.equal(top.length, 5);
  assert.deepEqual(mit(top), ["a|A1", "a|A2"]);
  assert.equal(gs(top[1]), "A2");
});

test("đủ chỗ: cả ba dòng Mitsubishi vào (luật chỉ đổi thứ tự chọn, không bớt dòng)", () => {
  const top = run(data(), { max: 30 }).top;
  assert.equal(top.length, 7);
  assert.deepEqual(mit(top), ["a|A1", "a|A2", "b|B1"]);
});

test("NCC khác điểm cao hơn dòng lặp: thứ tự theo điểm như cũ", () => {
  const top = run(data("high"), { max: 4 }).top;
  assert.deepEqual(mit(top).length >= 2 && mit(top).includes("b|B1"), true);
});

test("bằng điểm: kết quả không phụ thuộc thứ tự NCC / dòng trong dữ liệu", () => {
  const base = data();
  const rev = base.slice().reverse().map((s) => ({ ...s, specTables: s.specTables.map((t) => ({ ...t, rows: t.rows.slice().reverse() })) }));
  for (const max of [3, 4, 5, 6, 7, 8]) assert.deepEqual(ids(run(base, { max }).top), ids(run(rev, { max }).top), `max ${max}`);
});
