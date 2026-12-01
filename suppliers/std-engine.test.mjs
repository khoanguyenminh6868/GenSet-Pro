// node --test suppliers/std-engine.test.mjs — Gợi ý cấu hình đọc 3 nhóm số động cơ từ bản chuẩn (bước 5, cờ GENBID_STD_ENGINE,
// mặc định TẮT): luật chọn từ doc (hàm của web/spec-std.js), cờ tắt / bật trong candidates, nguồn thật (trang, bộ đệm theo dấu),
// cổng dấu phiên bản của lượt (chờ, writing, mã đọc khác, NCC lệch theo GENBID_STD_STALE, lỗi đọc). Không gọi mạng.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { candidates, hintsOf, stdOfRun } from "./config-bot.mjs";
import * as SE from "./std-engine.mjs";

const C = globalThis.GenbidCatalog;
const it = (value, ids, extra = {}) => ({ value, unit: null, cond: null, missing: [], suppliers: ids.length, ids, ...extra });
const L = (value, ids) => it(value, ids, { unit: "L" });

test("cờ: mặc định TẮT; chỉ '1' là bật; ca chỉ lệch NCC mặc định 'old' (đường cũ cả lượt), 'drop' phải đặt rõ", () => {
  assert.equal(SE.stdEngineOn({}), false);
  assert.equal(SE.stdEngineOn({ GENBID_STD_ENGINE: "0" }), false);
  assert.equal(SE.stdEngineOn({ GENBID_STD_ENGINE: "true" }), false);
  assert.equal(SE.stdEngineOn({ GENBID_STD_ENGINE: "1" }), true);
  assert.equal(SE.staleMode({}), "old");
  assert.equal(SE.staleMode({ GENBID_STD_STALE: "drop" }), "drop");
  assert.equal(SE.staleMode({ GENBID_STD_STALE: "x" }), "old");
});

test("engineStd dùng đúng hàm của web (cylOf / comprOf / dispOf): bằng phiếu giữ CẢ; gộp làm tròn; bỏ giá trị một nguồn", () => {
  const S = globalThis.GenbidSpecStd;
  const f = { cylinders: [it(12, ["a"]), it(18, ["b"]), it(6, [], { origin: "one-source", suppliers: 0 })], compression: [it(18.2, ["a", "b"]), it(18.23, ["c"])], displacement: [L(30.5, ["a"]), L(30.56, ["b", "c"]), L(30.561, ["d"]), it(30561, ["e"], { unit: "cc" })] };
  const g = SE.engineStd(f);
  assert.deepEqual(g.cyl.top, [12, 18]);
  assert.deepEqual(g.cyl.values.map((v) => v.n), [12, 18], "giá trị một nguồn không vào");
  assert.deepEqual(g.compr, S.comprOf(f));
  assert.deepEqual(g.compr.top, [18.23]);
  assert.deepEqual(g.disp, S.dispOf(f));
  // 30,56 / 30,561 gộp (đại diện = số chính xác nhất), 30,5 riêng; cc không phải số chuẩn.
  assert.deepEqual(g.disp.top, [30.561]);
  assert.deepEqual(SE.votesOf(g.disp), { 30.561: 3, 30.5: 1 });
  // Chỉ có giá trị một nguồn → không có số (model giữ đường cũ).
  assert.equal(SE.engineStd({ cylinders: [it(6, [], { origin: "one-source", suppliers: 0 })] }).cyl, null);
  assert.equal(SE.engineStd({}).disp, null);
});

test("stdBelow / stdOver / stdCylOff / stdComprOff: mọi giá trị đứng đầu; số so ngưỡng của nhóm gộp = số chính xác nhất (min nhỏ, max lớn)", () => {
  const cyl = SE.engineStd({ cylinders: [it(6, ["a", "b", "c"]), it(12, ["d"])] }).cyl;
  assert.equal(SE.stdBelow(cyl, 12), 6);
  assert.equal(SE.stdBelow(cyl, 6), null);
  const tie = SE.engineStd({ cylinders: [it(12, ["a"]), it(18, ["b"])] }).cyl;
  assert.equal(SE.stdBelow(tie, 16), null, "bằng phiếu mà một số đạt → không loại");
  assert.equal(SE.stdBelow(tie, 20), 12);
  assert.equal(SE.stdCylOff(cyl, 6), null);
  assert.equal(SE.stdCylOff(cyl, 12), 6);
  assert.equal(SE.stdCylOff(tie, 18), null);
  // DP222CB {21.9, 21.927} ↔ ≥ 21.927 đạt; SC8D {8.27, 8.3} ↔ ≥ 8.3 loại (như dispExact của config-bot).
  const dp = SE.engineStd({ displacement: [L(21.9, ["a"]), L(21.927, ["b"])] }).disp;
  assert.equal(SE.stdBelow(dp, 21.927), null);
  const sc = SE.engineStd({ displacement: [L(8.27, ["a"]), L(8.3, ["b"])] }).disp;
  assert.equal(SE.stdBelow(sc, 8.3), 8.27);
  // Cùng độ chính xác, bằng phiếu: min lấy số nhỏ, max lấy số lớn (D1146 8.071 / 8.074 → bắc cầu qua 8.07).
  const d = SE.engineStd({ displacement: [L(8.071, ["a"]), L(8.074, ["b"]), L(8.07, ["c"])] }).disp;
  assert.equal(SE.exactFor(SE.topValues(d)[0], "min"), 8.071);
  assert.equal(SE.exactFor(SE.topValues(d)[0], "max"), 8.074);
  assert.equal(SE.stdOver(d, 8.03), 8.074, "8.074 > 8.03 × 1,005");
  assert.equal(SE.stdOver(d, 8.04), null, "8.074 ≤ 8.04 × 1,005");
  // Tỉ số nén: số HSMT cùng số với một cách ghi đã gộp → không loại.
  const cp = SE.engineStd({ compression: [it(18.2, ["a"]), it(18.23, ["b", "c"])] }).compr;
  assert.equal(SE.stdComprOff(cp, 18.2), null);
  assert.equal(SE.stdComprOff(cp, 18.23), null);
  assert.deepEqual(SE.stdComprOff(cp, 17.3), [18.23]);
  assert.equal(SE.stdComprOff(null, 17.3), null);
});

// ---------- candidates: cờ tắt y như cũ, cờ bật đọc bản chuẩn, model thiếu số giữ đường cũ ----------
const H = "| Model | Prime kVA | Prime kW | Engine | Alternator | No. of Cylinder |";
const HN = "| Model | Prime kVA | Prime kW | Engine | Alternator |";
const sup = (id, rows, header = H) => ({ id, country: "CN", confidence: "high", specTables: [{ n: 101, title: "Gensets", header: [header], rows }] });
const free = (text) => ({ ...hintsOf(`Chương V. Yêu cầu kỹ thuật\n${text}`), engineMakes: [], altMakes: [], ctrlMakes: [], ctrlModels: [] });
const qsk = [
  sup("aosif", ["| a-1 | 650 | 520 | QSK19-G4 | S5L1D-H41 | 6L |"]),
  sup("depco-power", ["| d-1 | 650 | 520 | QSK19-G4 | S5L1D-H41 | 6 |"]),
  sup("fdk-energy", ["| f-1 | 650 | 520 | QSK19-G4 | S5L1D-H41 | 6 |"]),
  sup("yunding-jiangsu", ["| y-1 | 650 | 520 | QSK19-G4 | S5L1D-H41 | 6 |"]),
  sup("longkai-power", ["| LK-1 | 650 | 520 | QSK19-G4 | S5L1D-H41 | V 12 |"]),
  sup("agg-power", ["| 650/520 | 650 | 520 | QSK19-G4 | S5L1D-H41 |"], HN),
  sup("v12", ["| v-1 | 650 | 520 | KTA38-G2 | S5L1D-H41 | 12 |"]),
];
const run = (hints, opts = {}) => candidates(C.build(qsk), { value: 650, unit: "kVA" }, hints, { suppliers: qsk, ...opts });
const strip = (r) => JSON.stringify({ all: r.all.map((x) => [x.u.supplierId, x.e.key, x.score, x.why]), top: r.top.map((x) => [x.u.supplierId, x.score]), dropped: r.dropped.map((d) => [d.u.supplierId, d.ruled, d.why]) });
const kept = (r) => r.all.map((x) => x.u.supplierId).sort();

test("cờ TẮT: candidates không truyền std (hoặc std null) ra y từng byte như trước", () => {
  for (const text of ["Số xi lanh: ≥ 12\n50 Hz", "Động cơ 6 xy lanh thẳng hàng\n50 Hz", "Dung tích ≥ 19 lít\n50 Hz", "Tỉ số nén 17,3:1\n50 Hz"]) {
    const h = free(text);
    assert.equal(strip(run(h, { std: null })), strip(run(h)), text);
  }
});

test("cờ BẬT: số xi lanh lấy giá trị đứng đầu của bản chuẩn; khoá không có doc / không có số giữ đường cũ (số đông)", () => {
  const h = free("Số xi lanh: ≥ 12\n50 Hz");
  // Đường cũ: số đông 6 xi lanh → loại cả dòng không ghi số (agg-power).
  assert.deepEqual(kept(run(h)), ["v12"]);
  const key = C.keyOf("QSK19-G4");
  // Bản chuẩn (giả) ghi 12 đứng đầu → không dòng QSK19-G4 nào bị loại theo số xi lanh.
  const std12 = SE.indexOf([{ key, fields: { cylinders: [it(12, ["x", "y"]), it(6, ["z"])] } }]);
  const r = run(h, { std: std12 });
  assert.deepEqual(kept(r), ["agg-power", "aosif", "depco-power", "fdk-energy", "longkai-power", "v12", "yunding-jiangsu"]);
  // Bản chuẩn ghi 6 đứng đầu → loại, lý do ghi "bản chuẩn" kèm số NCC từng giá trị.
  const std6 = SE.indexOf([{ key, fields: { cylinders: [it(6, ["x", "y", "z"]), it(12, ["w"])] } }]);
  const r6 = run(h, { std: std6 });
  assert.deepEqual(kept(r6), ["v12"]);
  const d = r6.dropped.find((x) => x.u.supplierId === "agg-power");
  assert.deepEqual(d.ruled, ["cyl"]);
  assert.match(d.why.join(" | "), /6 xi lanh < 12 HSMT yêu cầu \(bản chuẩn: 6 × 3 NCC, 12 × 1 NCC\)/);
  // Doc có nhưng không có số xi lanh (chỉ dung tích) → nhóm xi lanh giữ đường cũ.
  const noCyl = SE.indexOf([{ key, fields: { displacement: [L(19, ["x"])] } }]);
  assert.equal(strip(run(h, { std: noCyl })), strip(run(h)));
  assert.equal(strip(run(h, { std: new Map() })), strip(run(h)), "không doc → đường cũ");
});

test("cờ BẬT: số xi lanh HSMT ghi trơ — ô của chính dòng vẫn trước; dòng không ghi số theo bản chuẩn", () => {
  const h = free("Động cơ: 12 xy lanh\n50 Hz");
  assert.ok(h.cylExact && h.minCyl === 12);
  const key = C.keyOf("QSK19-G4");
  const r = run(h, { std: SE.indexOf([{ key, fields: { cylinders: [it(12, ["x", "y"])] } }]) });
  // longkai ghi "V 12" ở chính dòng → ở lại; aosif / depco… ghi 6 ở chính dòng → loại (luật dòng, không đổi); agg-power không
  // ghi → theo bản chuẩn (12) → ở lại.
  assert.deepEqual(kept(r), ["agg-power", "longkai-power", "v12"]);
});

test("cờ BẬT: dung tích tối thiểu / trần và tỉ số nén theo bản chuẩn", () => {
  const key = C.keyOf("QSK19-G4");
  const std = SE.indexOf([{ key, fields: { displacement: [L(18.9, ["x", "y"]), L(19, ["z"])], compression: [it(15, ["x", "y"])] } }]);
  const d = run(free("Dung tích xi lanh ≥ 19 lít\n50 Hz"), { std });
  assert.deepEqual(kept(d), ["v12"]);
  assert.match(d.dropped.find((x) => x.u.supplierId === "agg-power").why.join(" | "), /dung tích 18\.9 L < 19 L HSMT yêu cầu \(bản chuẩn: 18\.9 × 3 NCC\)/, "18,9 / 19 chỉ khác độ làm tròn: một giá trị, số so = số chính xác nhất");
  const c = run(free("Tỷ số nén: 17,3:1\n50 Hz"), { std });
  assert.ok(c.dropped.some((x) => x.u.supplierId === "agg-power" && x.ruled.includes("compr")));
  assert.match(c.dropped.find((x) => x.u.supplierId === "agg-power").why.join(" | "), /tỉ số nén 15 \(bản chuẩn: 15 × 2 NCC\), HSMT ghi 17\.3:1/);
});

test("nguồn dựng tại chỗ (spec-standard.mjs cùng checkout) cho cùng số đông với đường cũ ở ca QSK19-G4", async () => {
  const std = await SE.localSource(qsk);
  const g = std.get(C.keyOf("QSK19-G4"));
  assert.deepEqual(g.cyl.top, [6]);
  const h = free("Số xi lanh: ≥ 12\n50 Hz");
  assert.deepEqual(kept(run(h, { std })), kept(run(h)));
});

// ---------- Nguồn thật (trang /api/requests?kind=specstd) ----------
test("remoteSource: đọc theo trang 1000 dòng; bộ đệm theo dấu (commit + at), dấu khác thì tải lại", async () => {
  const doc = (i) => ({ id: `engine:K${i}`, key: `K${i}`, fields: { cylinders: [it(6, ["a"])] } });
  const pages = { 0: Array.from({ length: 1000 }, (_, i) => doc(i)), 1000: [doc(1000)] };
  const asked = [];
  const get = async (q) => { asked.push(q); return pages[Number(new URLSearchParams(q).get("from"))] || []; };
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "std-engine-"));
  const cacheFile = path.join(dir, "c.json");
  const m = await SE.remoteSource(get, { cacheFile, stamp: { commit: "c1", at: "t1" } });
  assert.equal(m.size, 1001);
  assert.deepEqual(asked, ["kind=specstd&part=engine&fields=cylinders,compression,displacement&sup=1&from=0", "kind=specstd&part=engine&fields=cylinders,compression,displacement&sup=1&from=1000"]);
  await SE.remoteSource(get, { cacheFile, stamp: { commit: "c1", at: "t1" } });
  assert.equal(asked.length, 2, "cùng dấu: đọc bộ đệm, không tải");
  await SE.remoteSource(get, { cacheFile, stamp: { commit: "c1", at: "t2" } });
  assert.equal(asked.length, 4, "dấu khác: tải lại");
  await assert.rejects(SE.remoteSource(async () => ({ error: "x" })), /không phải danh sách/);
});

// ---------- Cổng dấu phiên bản của lượt (stdOfRun / stdForRun) ----------
const T1 = "2026-12-01T00:00:00Z", T2 = "2026-12-01T01:00:00Z";
const R_OK = { "web/catalog.js": "r1" };
const STAMP = { v: 1, state: "done", commit: "c", at: "s1", readers: R_OK, suppliers: { a: { u: T1 }, b: { u: T1 } }, ahead: [] };
const SUPS = [{ id: "a" }, { id: "b" }];
const STD = new Map([["K", SE.engineStd({ cylinders: [it(6, ["a"])] })]]);
function fakeIo(over = {}) {
  let t = 0;
  return { now: () => t, sleep: async (ms) => { t += ms; }, stamp: async () => STAMP, head: async () => ({ state: "done", at: "s1", commit: "c" }), stamps: async () => [{ id: "a", updated_at: T1 }, { id: "b", updated_at: T1 }],
    readers: async () => R_OK, load: async () => STD, elapsed: () => t, ...over };
}

test("lượt: dấu khớp → dùng bản chuẩn, không ghi chú; NCC 'incomplete' / loại trừ trên web không làm lệch", async () => {
  const io = fakeIo({ stamps: async () => [{ id: "a", updated_at: T1 }, { id: "b", updated_at: T1 }, { id: "kubota", updated_at: T2 }] });
  const r = await stdOfRun(SUPS, { io });
  assert.equal(r.std, STD);
  assert.equal(r.note, "");
  assert.equal(r.suppliers, SUPS);
  assert.equal(io.elapsed(), 0, "không chờ");
});

test("lượt: bản chuẩn đang ghi dở → chờ, đăng xong trong hạn thì dùng; hết 20 phút vẫn writing → đường cũ + ghi rõ, không dừng lượt", async () => {
  let n = 0;
  const io = fakeIo({ stamp: async () => (++n < 4 ? { ...STAMP, state: "writing" } : STAMP) });
  const ok = await stdOfRun(SUPS, { io });
  assert.equal(ok.std, STD);
  assert.equal(io.elapsed(), 3 * 60 * 1000);
  const io2 = fakeIo({ stamp: async () => ({ ...STAMP, state: "writing" }) });
  const r = await stdOfRun(SUPS, { io: io2 });
  assert.equal(r.std, null);
  assert.equal(r.suppliers, SUPS);
  assert.ok(io2.elapsed() <= 20 * 60 * 1000);
  assert.match(r.note, /^Không dùng được bản chuẩn, lượt này chạy đường cũ: bản chuẩn đang được đăng lại/);
});

test("lượt: mã đọc khác (Q1-B) / không có dấu / đọc dấu lỗi → đường cũ + lý do", async () => {
  const a = await stdOfRun(SUPS, { io: fakeIo({ readers: async () => ({ "web/catalog.js": "khac" }) }) });
  assert.equal(a.std, null);
  assert.match(a.note, /máy bot và bản chuẩn khác phiên bản mã \(web\/catalog\.js\)/);
  const b = await stdOfRun(SUPS, { io: fakeIo({ stamp: async () => null }) });
  assert.match(b.note, /chưa có bản chuẩn/);
  const c = await stdOfRun(SUPS, { io: fakeIo({ stamp: async () => { throw new Error("HTTP 502"); } }) });
  assert.equal(c.std, null);
  assert.match(c.note, /không đọc được dấu phiên bản/);
});

test("lượt: CHỈ lệch NCC — mặc định 'old' chạy đường cũ cả lượt, đủ NCC; 'drop' bỏ riêng NCC đó và dùng bản chuẩn", async () => {
  const stale = () => fakeIo({ stamps: async () => [{ id: "a", updated_at: T1 }, { id: "b", updated_at: T2 }] });
  const o = await stdOfRun(SUPS, { io: stale() });
  assert.equal(o.std, null);
  assert.equal(o.suppliers, SUPS);
  assert.match(o.note, /chạy đường cũ: 1 nhà cung cấp chưa vào bản chuẩn \(b\); chờ 20 phút vẫn lệch/);
  const d = await stdOfRun(SUPS, { io: stale(), mode: "drop" });
  assert.equal(d.std, STD);
  assert.deepEqual(d.suppliers.map((s) => s.id), ["a"]);
  assert.match(d.note, /lượt này chạy không có 1 nhà cung cấp đó: b \(sửa sau lần đăng bản chuẩn\)/);
});

test("lượt: tải bản chuẩn lỗi / bản chuẩn đổi trong lúc tải / lỗi bất kỳ → đường cũ + ghi rõ, không ném lỗi", async () => {
  const a = await stdOfRun(SUPS, { io: fakeIo({ load: async () => { throw new Error("HTTP 502"); } }) });
  assert.equal(a.std, null);
  assert.match(a.note, /không đọc được bản chuẩn \(HTTP 502\)/);
  const b = await stdOfRun(SUPS, { io: fakeIo({ head: async () => ({ state: "writing", at: "s2" }) }) });
  assert.equal(b.std, null);
  assert.match(b.note, /bản chuẩn đổi trong lúc tải/);
  const c = await stdOfRun(SUPS, { io: fakeIo({ head: async () => { throw new Error("x"); } }) });
  assert.match(c.note, /không đọc lại được dấu phiên bản/);
  const d = await stdOfRun(null, { io: fakeIo() });
  assert.equal(d.std, null);
  assert.match(d.note, /^Không dùng được bản chuẩn, lượt này chạy đường cũ: lỗi/);
});
