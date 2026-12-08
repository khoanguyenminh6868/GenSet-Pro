// node --test suppliers/std-engine.test.mjs — Gợi ý cấu hình đọc 3 nhóm số động cơ từ bản chuẩn (bước 5, cờ GENBID_STD_ENGINE,
// mặc định BẬT từ 07/12/2026, "0" = tắt): SỐ + `ids` từ doc, luật loại đã chốt của Gợi ý (K1, web/spec-std.js), cờ hình học + nhóm chép bảng của doc (K2),
// cờ tắt / bật trong candidates, nguồn thật (trang, bộ đệm theo dấu), cổng dấu phiên bản của lượt (chờ, writing, mã đọc khác,
// NCC lệch → đường cũ cả lượt (K4), lỗi đọc). Không gọi mạng.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { candidates, hintsOf, stdOfRun } from "./config-bot.mjs";
import * as SE from "./std-engine.mjs";

const C = globalThis.GenbidCatalog;
const it = (value, ids, extra = {}) => ({ value, unit: null, cond: null, missing: [], suppliers: ids.length, ids, ...extra });
const L = (value, ids, extra = {}) => it(value, ids, { unit: "L", ...extra });

test("cờ: mặc định BẬT (Khoa 07/12/2026); chỉ '0' là tắt; lựa chọn 'drop' / GENBID_STD_STALE đã bỏ (K4)", () => {
  assert.equal(SE.stdEngineOn({}), true);
  assert.equal(SE.stdEngineOn({ GENBID_STD_ENGINE: "" }), true);
  assert.equal(SE.stdEngineOn({ GENBID_STD_ENGINE: "0" }), false);
  assert.equal(SE.stdEngineOn({ GENBID_STD_ENGINE: " 0 " }), false);
  assert.equal(SE.stdEngineOn({ GENBID_STD_ENGINE: "true" }), true);
  assert.equal(SE.stdEngineOn({ GENBID_STD_ENGINE: "1" }), true);
  assert.equal(SE.staleMode, undefined);
  assert.equal(SE.STALE_ENV, undefined);
});

test("engineStd: mục của doc (bỏ giá trị một nguồn) khi có số đọc được theo bộ lọc của màn Thông số, không thì null", () => {
  const f = { cylinders: [it(12, ["a"]), it(18, ["b"]), it(6, [], { origin: "one-source", suppliers: 0 })], displacement: [it(30561, ["e"], { unit: "cc" })] };
  const g = SE.engineStd(f);
  assert.deepEqual(g.cyl.map((x) => x.value), [12, 18], "giá trị một nguồn không vào");
  assert.equal(g.disp, null, "chỉ có số cc (không phải số chuẩn lít) → nhóm dung tích giữ đường cũ");
  assert.equal(SE.engineStd({ cylinders: [it(6, [], { origin: "one-source", suppliers: 0 })] }).cyl, null);
  assert.equal(SE.engineStd({}).compr, null);
});

// ---------- Luật dùng chung (web/spec-std.js) trên lá phiếu dựng từ doc ----------
const S = globalThis.GenbidSpecStd;
const vote = (items, key, keep) => {
  const d = S.stdVotes(items, key === "cyl" ? S.READ_CYL : S.READ_DISP, keep);
  return S.voteOf(d.all, key, { geo: d.geo, voter: d.voter, tally: C.tally });
};

test("K1 số đông: ≥ 3 NCC và gấp 3 lần mỗi số khác; bằng phiếu / mâu thuẫn → không có số thắng, lowOf chỉ loại khi MỌI số dưới ngưỡng", () => {
  assert.equal(vote([it(16, ["a", "b", "c", "d", "e", "f", "g"]), it(12, ["h", "i", "j"])], "cyl"), null, "KTA50-G9: 7 ↔ 3 chưa gấp 3");
  assert.equal(vote([it(6, ["a", "b", "c"]), it(12, ["d"])], "cyl").win, 6);
  assert.equal(vote([it(6, ["a", "b"]), it(4, [])], "cyl"), null, "2 NCC chưa đủ 3");
  const items = [it(12, ["a"]), it(18, ["b"])], d = S.stdVotes(items, S.READ_CYL);
  assert.equal(S.lowOf(d.all, 16, null), null, "bằng phiếu mà một số đạt → giữ");
  assert.equal(S.lowOf(d.all, 20, null).x, 12, "mọi số dưới ngưỡng → loại");
  // keep: NCC ngoài lượt (nhóm xuất xứ) không bỏ phiếu.
  assert.equal(vote([it(6, ["a", "b", "c"]), it(12, ["d"])], "cyl", (id) => id !== "a"), null);
});

test("K1 dung tích: số chỉ khác độ làm tròn là MỘT phiếu, so ngưỡng bằng số chính xác nhất (dispExact); trần × 1,005", () => {
  const dp = vote([L(21.9, ["a", "b"]), L(21.927, ["c"])], "disp");
  assert.deepEqual([dp.group, S.majExact(dp, "min")], [[21.9, 21.927], 21.927]);
  const d = S.stdVotes([L(8.071, ["a", "b"]), L(8.074, ["c", "d"]), L(8.07, ["e"])], S.READ_DISP), mj = S.voteOf(d.all, "disp", { tally: C.tally });
  assert.equal(S.majExact(mj, "min"), 8.071);
  assert.equal(S.overOf(d.all, 8.03, mj).x, 8.074);
  assert.equal(S.overOf(d.all, 8.04, mj), null);
  // Mục không phải lít (cc đoán theo độ lớn, thiếu đơn vị) không đọc ra số → không phiếu.
  assert.equal(S.stdVotes([L(4, ["a"], { missing: ["unit"] })], S.READ_DISP).all[0][1], null);
});

test("K1 tỉ số nén: chỉ loại khi MỌI số là một số đến độ làm tròn và khác số HSMT", () => {
  assert.equal(S.comprOffOf([18.2, 18.23, 18.2], 17.3), true);
  assert.equal(S.comprOffOf([18.2, 18.23], 18.2), false);
  assert.equal(S.comprOffOf([15, 14.5], 17), false, "nguồn mâu thuẫn → giữ (NT855-GA 15 ×6, 14,5 ×1)");
  assert.equal(S.comprOffOf([15, null], 17), false, "có số không đọc được → giữ");
  assert.equal(S.comprOffOf([], 17), false);
});

test("K2 nhóm chép bảng (copy): các NCC cùng nhóm là MỘT phiếu dung tích; số xi lanh không gộp", () => {
  const items = [L(9.36, ["bdadl", "fukangsi", "pengpai"], { copy: [["bdadl", "fukangsi", "pengpai"]] }), L(12.78, ["x"])];
  assert.equal(vote(items, "disp"), null, "3 NCC chép một bảng = 1 phiếu: 1 ↔ 1");
  assert.equal(vote(items.map((x) => ({ ...x, copy: undefined })), "disp").win, 9.36, "không có nhóm: 3 ↔ 1");
  assert.equal(vote([it(6, ["bdadl", "fukangsi", "pengpai"], { copy: [["bdadl", "fukangsi", "pengpai"]] })], "cyl").win, 6);
});

test("K2 hình học (geoBad / geoOk): số của dòng tự mâu thuẫn rời lá phiếu khi các số mâu thuẫn và có dòng tự khớp", () => {
  // WP4.1D100E200: 4.5 ×3 (NCC chỉ có dòng tự mâu thuẫn), {4.08, 4.087} ×4 tự khớp, 6.75 ×1.
  const items = [L(4.5, ["a", "b", "c"], { geoBad: ["a"] }), L(4.087, ["d", "e"], { geoOk: ["d"] }), L(4.08, ["f", "g"]), L(6.75, ["h"])];
  const mj = vote(items, "disp");
  assert.equal(mj, null, "bỏ a: 4.5 ×2 ↔ 4.08 ×4 chưa gấp 3 (6.75 ×1 cũng tính)");
  const one = [L(4.5, ["a", "b"], { geoBad: ["a", "b"] }), L(4.087, ["d", "e", "f"], { geoOk: ["d"] })];
  assert.equal(vote(one, "disp").win, 4.087, "bỏ phiếu 4.5 của hai dòng xấu: 4.087 ×3 ↔ 0");
  assert.equal(vote(one.map((x) => ({ ...x, geoBad: undefined, geoOk: undefined })), "disp"), null, "không cờ: 3 ↔ 2 chưa gấp 3");
  // Không có số của dòng tự khớp → giữ cả (như geoKeep).
  assert.equal(vote([L(4.5, ["a", "b", "c"], { geoBad: ["a"] }), L(6, ["d"])], "disp").win, 4.5);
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
const key = C.keyOf("QSK19-G4");

test("cờ TẮT: candidates không truyền std (hoặc std null) ra y từng byte như trước", () => {
  for (const text of ["Số xi lanh: ≥ 12\n50 Hz", "Động cơ 6 xy lanh thẳng hàng\n50 Hz", "Dung tích ≥ 19 lít\n50 Hz", "Tỉ số nén 17,3:1\n50 Hz"]) {
    const h = free(text);
    assert.equal(strip(run(h, { std: null })), strip(run(h)), text);
  }
});

test("cờ BẬT: số xi lanh theo SỐ + ids của bản chuẩn với luật số đông; khoá không có doc / không có số giữ đường cũ", () => {
  const h = free("Số xi lanh: ≥ 12\n50 Hz");
  // Đường cũ: số đông 6 xi lanh (4 NCC ↔ longkai "V 12") → loại cả dòng không ghi số (agg-power).
  assert.deepEqual(kept(run(h)), ["v12"]);
  // Bản chuẩn ghi 12 cho 2 NCC, 6 cho 1 NCC: không số đông, có số đạt → không loại (nguồn mâu thuẫn → giữ).
  const r = run(h, { std: SE.indexOf([{ key, fields: { cylinders: [it(12, ["aosif", "depco-power"]), it(6, ["fdk-energy"])] } }]) });
  assert.deepEqual(kept(r), ["agg-power", "aosif", "depco-power", "fdk-energy", "longkai-power", "v12", "yunding-jiangsu"]);
  // 6 × 3 NCC, 12 × 1 NCC: số đông 6 → loại, lý do ghi "bản chuẩn" + phiếu.
  const r6 = run(h, { std: SE.indexOf([{ key, fields: { cylinders: [it(6, ["aosif", "depco-power", "fdk-energy"]), it(12, ["longkai-power"])] } }]) });
  assert.deepEqual(kept(r6), ["v12"]);
  const d = r6.dropped.find((x) => x.u.supplierId === "agg-power");
  assert.deepEqual(d.ruled, ["cyl"]);
  assert.match(d.why.join(" | "), /6 xi lanh < 12 HSMT yêu cầu \(bản chuẩn, số đông nhà cung cấp: 6 × 3, 12 × 1\)/);
  // NCC không thuộc lượt (nhóm xuất xứ) không bỏ phiếu: còn 6 × 2 ↔ 12 × 1 → không số đông, có số 12 đạt → giữ.
  const out = run(h, { std: SE.indexOf([{ key, fields: { cylinders: [it(6, ["aosif", "depco-power", "khong-co"]), it(12, ["longkai-power"])] } }]) });
  assert.ok(kept(out).includes("agg-power"));
  // Doc có nhưng không có số xi lanh (chỉ dung tích) → nhóm xi lanh giữ đường cũ.
  assert.equal(strip(run(h, { std: SE.indexOf([{ key, fields: { displacement: [L(19, ["aosif"])] } }]) })), strip(run(h)));
  assert.equal(strip(run(h, { std: new Map() })), strip(run(h)), "không doc → đường cũ");
});

test("cờ BẬT: số xi lanh HSMT ghi trơ — ô của chính dòng vẫn trước; dòng không ghi số theo bản chuẩn", () => {
  const h = free("Động cơ: 12 xy lanh\n50 Hz");
  assert.ok(h.cylExact && h.minCyl === 12);
  const r = run(h, { std: SE.indexOf([{ key, fields: { cylinders: [it(12, ["aosif", "depco-power"])] } }]) });
  // longkai ghi "V 12" ở chính dòng → ở lại; aosif / depco… ghi 6 ở chính dòng → loại (luật dòng, không đổi); agg-power không
  // ghi → theo bản chuẩn (12) → ở lại.
  assert.deepEqual(kept(r), ["agg-power", "longkai-power", "v12"]);
});

test("cờ BẬT: dung tích tối thiểu và tỉ số nén theo bản chuẩn, cùng luật", () => {
  const std = SE.indexOf([{ key, fields: { displacement: [L(18.9, ["aosif", "depco-power"]), L(19, ["fdk-energy"])], compression: [it(15, ["aosif", "depco-power"])] } }]);
  const d = run(free("Dung tích xi lanh ≥ 19 lít\n50 Hz"), { std });
  assert.deepEqual(kept(d), ["v12"]);
  assert.match(d.dropped.find((x) => x.u.supplierId === "agg-power").why.join(" | "), /dung tích 18\.9 L < 19 L HSMT yêu cầu \(bản chuẩn, số đông nhà cung cấp: 18\.9 × 3\)/, "18,9 / 19 chỉ khác độ làm tròn: một nhóm, 3 NCC; số so = số chính xác nhất");
  const c = run(free("Tỷ số nén: 17,3:1\n50 Hz"), { std });
  assert.ok(c.dropped.some((x) => x.u.supplierId === "agg-power" && x.ruled.includes("compr")));
  assert.match(c.dropped.find((x) => x.u.supplierId === "agg-power").why.join(" | "), /tỉ số nén 15 \(bản chuẩn\), HSMT ghi 17\.3:1/);
  // Tỉ số nén mâu thuẫn → giữ (luật 21/11).
  const two = SE.indexOf([{ key, fields: { compression: [it(15, ["aosif", "depco-power", "fdk-energy"]), it(14.5, ["longkai-power"])] } }]);
  assert.ok(!run(free("Tỷ số nén: 17,3:1\n50 Hz"), { std: two }).dropped.some((x) => x.ruled.includes("compr")));
});

test("nguồn dựng tại chỗ (spec-standard.mjs cùng checkout) cho cùng quyết định với đường cũ ở ca QSK19-G4", async () => {
  const std = await SE.localSource(qsk);
  assert.ok(std.get(key).cyl.length);
  for (const text of ["Số xi lanh: ≥ 12\n50 Hz", "Động cơ: 12 xy lanh\n50 Hz"]) {
    const h = free(text);
    assert.deepEqual(kept(run(h, { std })), kept(run(h)), text);
  }
});

// ---------- Nguồn thật (trang /api/requests?kind=specstd) ----------
test("remoteSource: đọc theo trang 1000 dòng (ids + cờ K2); bộ đệm theo dấu (commit + at), dấu khác thì tải lại", async () => {
  const doc = (i) => ({ id: `engine:K${i}`, key: `K${i}`, fields: { cylinders: [it(6, ["a"])] } });
  const pages = { 0: Array.from({ length: 1000 }, (_, i) => doc(i)), 1000: [doc(1000)] };
  const asked = [];
  const get = async (q) => { asked.push(q); return pages[Number(new URLSearchParams(q).get("from"))] || []; };
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "std-engine-"));
  const cacheFile = path.join(dir, "c.json");
  const m = await SE.remoteSource(get, { cacheFile, stamp: { commit: "c1", at: "t1" } });
  assert.equal(m.size, 1001);
  const q = "kind=specstd&part=engine&fields=cylinders,compression,displacement,power_kwm,engine_type,aspiration,governor,fuel_system,cooling,starting,coolant_capacity,oil_capacity,speed,bore_stroke&sup=1&vote=1";
  assert.deepEqual(asked, [`${q}&from=0`, `${q}&from=1000`]);
  assert.deepEqual(SE.otherOf(m).get("K5"), { cylinders: [{ value: 6, ids: ["a"] }] }, "bảng phụ cho bước chấm");
  await SE.remoteSource(get, { cacheFile, stamp: { commit: "c1", at: "t1" } });
  assert.equal(asked.length, 2, "cùng dấu: đọc bộ đệm, không tải");
  await SE.remoteSource(get, { cacheFile, stamp: { commit: "c1", at: "t2" } });
  assert.equal(asked.length, 4, "dấu khác: tải lại");
  // Bộ đệm của bản trước (không có cờ K2, khoá không có "|vote") không dùng lại.
  fs.writeFileSync(cacheFile, JSON.stringify({ tag: "c1|t3", docs: [] }));
  await SE.remoteSource(get, { cacheFile, stamp: { commit: "c1", at: "t3" } });
  assert.equal(asked.length, 6);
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
  // S5: vòng chờ không dừng (đột biến M3) phải làm test ĐỎ chứ không treo: đồng hồ ảo quá 3 giờ → ném lỗi.
  return { now: () => t, sleep: async (ms) => { t += ms; if (t > 3 * 60 * 60 * 1000) throw new Error("đồng hồ ảo quá 3 giờ: vòng chờ không dừng"); }, stamp: async () => STAMP, head: async () => ({ state: "done", at: "s1", commit: "c" }), stamps: async () => [{ id: "a", updated_at: T1 }, { id: "b", updated_at: T1 }],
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

test("Q1 (Khoa 07/12): lượt truyền cả 4 NCC 'incomplete' chỉ có trên web (dấu `ahead`) → cổng bỏ chúng khi so, dùng bản chuẩn; NCC trả về giữ nguyên", async () => {
  const INC = ["hichai-power", "kubota", "starlight-power", "yingtai-group"];
  const sups = [...SUPS, ...INC.map((id) => ({ id, status: "incomplete" }))];
  const stamp = { ...STAMP, ahead: INC.map((id) => ({ id })) };
  const webStamps = async () => [{ id: "a", updated_at: T1 }, { id: "b", updated_at: T1 }, ...INC.map((id) => ({ id, updated_at: T2 }))];
  const io = fakeIo({ stamp: async () => stamp, stamps: webStamps });
  const r = await stdOfRun(sups, { io });
  assert.equal(r.std, STD);
  assert.equal(r.note, "");
  assert.equal(r.suppliers, sups, "không bỏ NCC nào khỏi lượt");
  assert.equal(io.elapsed(), 0, "không chờ, không thử lại");
  // Cùng ca nhưng các bản ghi đó KHÔNG mang status incomplete → vẫn lệch như trước (cổng chỉ bỏ đúng incomplete).
  const o = await stdOfRun([...SUPS, ...INC.map((id) => ({ id }))], { io: fakeIo({ stamp: async () => stamp, stamps: webStamps }) });
  assert.equal(o.std, null);
  assert.match(o.note, /4 nhà cung cấp chưa vào bản chuẩn \(hichai-power: bản trên web khác bản trong git;/);
});

test("Q1: có NCC incomplete được bỏ qua nhưng một NCC ĐẦY ĐỦ lệch → vẫn cả lượt đường cũ (K4, luật 01/12 không nới)", async () => {
  const sups = [...SUPS, { id: "kubota", status: "incomplete" }];
  const io = fakeIo({ stamp: async () => ({ ...STAMP, ahead: [{ id: "kubota" }] }), stamps: async () => [{ id: "a", updated_at: T1 }, { id: "b", updated_at: T2 }, { id: "kubota", updated_at: T2 }] });
  const o = await stdOfRun(sups, { io });
  assert.equal(o.std, null);
  assert.equal(o.suppliers, sups);
  assert.equal(io.elapsed(), 60 * 1000, "một lần thử lại 1 phút");
  assert.equal(o.note, "Không dùng được bản chuẩn, lượt này chạy đường cũ: 1 nhà cung cấp chưa vào bản chuẩn (b: sửa sau lần đăng bản chuẩn); không có lượt đăng bản chuẩn nào đang chạy, kiểm lại sau 1 phút vẫn lệch");
  // NCC đầy đủ có trong dấu `ahead` (web khác git) cũng vẫn lệch.
  const io2 = fakeIo({ stamp: async () => ({ ...STAMP, ahead: [{ id: "a" }, { id: "kubota" }] }), stamps: async () => [{ id: "a", updated_at: T1 }, { id: "b", updated_at: T1 }, { id: "kubota", updated_at: T2 }] });
  const p = await stdOfRun(sups, { io: io2 });
  assert.equal(p.std, null);
  assert.match(p.note, /1 nhà cung cấp chưa vào bản chuẩn \(a: bản trên web khác bản trong git\)/);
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

test("lượt: CHỈ lệch vài NCC (dấu done, không lượt đăng nào chạy) → không chờ 20 phút, thử lại một lần rồi cả lượt đường cũ, đủ NCC (K4)", async () => {
  const stale = () => fakeIo({ stamps: async () => [{ id: "a", updated_at: T1 }, { id: "b", updated_at: T2 }] });
  const io = stale();
  const o = await stdOfRun(SUPS, { io });
  assert.equal(o.std, null);
  assert.equal(o.suppliers, SUPS);
  assert.equal(io.elapsed(), 60 * 1000, "một lần thử lại 1 phút, không chờ 20 phút");
  assert.equal(o.note, "Không dùng được bản chuẩn, lượt này chạy đường cũ: 1 nhà cung cấp chưa vào bản chuẩn (b: sửa sau lần đăng bản chuẩn); không có lượt đăng bản chuẩn nào đang chạy, kiểm lại sau 1 phút vẫn lệch");
  const d = await stdOfRun(SUPS, { io: stale(), mode: "drop" });
  assert.equal(d.std, null, "tham số mode cũ bị bỏ qua");
  assert.equal(d.suppliers, SUPS);
});

test("lượt: tải bản chuẩn lỗi / quá hạn / đổi trong lúc tải / lỗi bất kỳ → đường cũ + câu tiếng Việt, chữ kỹ thuật chỉ ở log (mục 3)", async () => {
  const logs = [];
  const a = await stdOfRun(SUPS, { io: fakeIo({ load: async () => { throw new Error("kind=specstd&part=engine&from=0: HTTP 502"); }, log: (s) => logs.push(s) }) });
  assert.equal(a.std, null);
  assert.equal(a.note, "Không dùng được bản chuẩn, lượt này chạy đường cũ: không tải được bản chuẩn từ web");
  assert.match(logs.join("\n"), /HTTP 502/, "chi tiết kỹ thuật vào log");
  const to = Object.assign(new Error("The operation was aborted due to timeout"), { name: "TimeoutError" });
  const t = await stdOfRun(SUPS, { io: fakeIo({ load: async () => { throw to; } }) });
  assert.equal(t.note, "Không dùng được bản chuẩn, lượt này chạy đường cũ: không tải được bản chuẩn từ web (quá 30 giây không trả lời)");
  const b = await stdOfRun(SUPS, { io: fakeIo({ head: async () => ({ state: "writing", at: "s2" }) }) });
  assert.equal(b.std, null);
  assert.match(b.note, /bản chuẩn được đăng lại trong lúc máy bot đang tải$/);
  const c = await stdOfRun(SUPS, { io: fakeIo({ head: async () => { throw new Error("x"); } }) });
  assert.match(c.note, /không đọc lại được dấu phiên bản sau khi tải bản chuẩn$/);
  const d = await stdOfRun(null, { io: fakeIo() });
  assert.equal(d.std, null);
  assert.equal(d.note, "Không dùng được bản chuẩn, lượt này chạy đường cũ: lỗi trong máy bot khi chuẩn bị bản chuẩn");
  for (const r of [a, t, b, c, d]) assert.doesNotMatch(r.note, /HTTP|kind=|TypeError|Cannot|aborted/);
});

test("lượt: nhớ kết quả cổng (mục 1) — cùng dữ liệu thì không chờ / không tải lại; gói song song dùng chung MỘT lần chờ; cả lượt chờ tối đa 20 phút", async () => {
  const memo = SE.runMemo();
  let n = 0, loads = 0;
  const io = fakeIo({ stamp: async () => (++n < 4 ? { ...STAMP, state: "writing" } : STAMP), load: async () => { loads++; return STD; } });
  // Ba cỡ máy / gói cùng lúc: một lần chờ (3 phút), một lần tải.
  const rs = await Promise.all([stdOfRun(SUPS, { io, memo }), stdOfRun(SUPS, { io, memo }), stdOfRun(SUPS, { io, memo })]);
  assert.ok(rs.every((r) => r.std === STD));
  assert.equal(io.elapsed(), 3 * 60 * 1000);
  assert.equal(loads, 1);
  // Gói sau trong lượt, cùng dữ liệu: không chờ, không tải.
  const again = await stdOfRun(SUPS, { io, memo });
  assert.equal(again.std, STD);
  assert.equal(io.elapsed(), 3 * 60 * 1000);
  assert.equal(loads, 1);
  // NCC đổi updated_at (Tìm NCC vừa đăng) → khoá khác → kiểm lại (lệch, đường cũ), không dùng kết quả nhớ.
  const io2 = { ...io, stamps: async () => [{ id: "a", updated_at: T2 }, { id: "b", updated_at: T1 }] };
  const changed = await stdOfRun(SUPS, { io: io2, memo });
  assert.equal(changed.std, null);
  // Ngân sách chờ của lượt: đã chờ 3 phút; writing mãi ở dữ liệu khác chỉ còn chờ 17 phút.
  const w = SE.runMemo(), iw = fakeIo({ stamp: async () => ({ ...STAMP, state: "writing" }) });
  const first = await stdOfRun(SUPS, { io: iw, memo: w });
  assert.equal(first.std, null);
  assert.equal(iw.elapsed(), 20 * 60 * 1000);
  const iw2 = { ...iw, stamps: async () => [{ id: "a", updated_at: T2 }, { id: "b", updated_at: T2 }] };
  const second = await stdOfRun(SUPS, { io: iw2, memo: w });
  assert.equal(second.std, null);
  assert.equal(iw.elapsed(), 20 * 60 * 1000, "hết ngân sách của lượt: không chờ thêm");
  assert.match(second.note, /đang được đăng lại hoặc lần đăng gần nhất chưa xong; lượt bot này đã chờ 20 phút ở gói khác \(tối đa 20 phút mỗi lượt bot\) nên không chờ thêm$/);
});

// A1 (soát #1299, 01/12/2026): kết quả KHÔNG dùng được không được nhớ cho cả lượt bot. Gói sau (cùng dữ liệu) quyết lại; gói chạy
// song song trong lúc đang quyết vẫn dùng chung MỘT Promise; ngân sách chờ vẫn cộng dồn.
test("lượt (A1): đọc dấu lỗi thoáng qua ở gói 1 → gói 2, 3 cùng dữ liệu đọc lại và dùng được bản chuẩn", async () => {
  const memo = SE.runMemo();
  let n = 0, loads = 0;
  const io = fakeIo({ stamp: async () => { if (++n <= 2) throw new Error("kind=specstd-meta: HTTP 502"); return STAMP; }, load: async () => { loads++; return STD; } });
  const one = await stdOfRun(SUPS, { io, memo });
  assert.equal(one.std, null, "gói 1: đọc lỗi cả lần thử lại → đường cũ");
  assert.equal(n, 2);
  const [two, three] = await Promise.all([stdOfRun(SUPS, { io, memo }), stdOfRun(SUPS, { io, memo })]);
  assert.equal(two.std, STD, "gói 2: không dùng lại kết quả lỗi đã nhớ");
  assert.equal(three.std, STD);
  assert.equal(n, 3, "gói 2 và 3 chạy song song: MỘT lần đọc dấu");
  assert.equal(loads, 1);
  // Kết quả dùng được thì vẫn nhớ: gói 4 không đọc lại.
  const four = await stdOfRun(SUPS, { io, memo });
  assert.equal(four.std, STD);
  assert.equal(n, 3);
});

test("lượt (A1): 'writing' 20 phút ở gói 1, đăng xong sau đó → gói sau dùng bản chuẩn; câu 'chờ … vẫn chưa xong' không lặp cho gói không chờ", async () => {
  const memo = SE.runMemo();
  let done = false;
  const io = fakeIo({ stamp: async () => (done ? STAMP : { ...STAMP, state: "writing" }) });
  const one = await stdOfRun(SUPS, { io, memo });
  assert.equal(one.std, null);
  assert.match(one.note, /chờ 20 phút vẫn chưa xong$/);
  assert.equal(io.elapsed(), 20 * 60 * 1000);
  // Gói 2, vẫn writing: không chờ thêm (hết ngân sách), câu nói đúng là đã chờ ở gói trước.
  const two = await stdOfRun(SUPS, { io, memo });
  assert.equal(two.std, null);
  assert.equal(io.elapsed(), 20 * 60 * 1000);
  assert.doesNotMatch(two.note, /vẫn chưa xong$/);
  assert.match(two.note, /đã chờ 20 phút ở gói khác/);
  // Lượt đăng xong: gói 3 đọc lại, dùng bản chuẩn, không chờ.
  done = true;
  const three = await stdOfRun(SUPS, { io, memo });
  assert.equal(three.std, STD);
  assert.equal(three.note, "");
  assert.equal(io.elapsed(), 20 * 60 * 1000);
});

// ---------- Soát #1305: N1, N2, N3 ----------
// N1: lý do không tự hết (NCC lệch khi dấu "done", mã đọc khác, chưa có bản chuẩn) — gói đầu thử lại MỘT lần (1 phút), gói sau
// cùng dữ liệu trong lượt đọc lại một lần, không ngủ. Trước sửa: 5 gói nối tiếp mất 5 phút, 10 lần đọc dấu.
test("N1: lý do không tự hết → chỉ gói đầu của lượt thử lại 1 phút; gói sau cùng dữ liệu đọc một lần, không ngủ; câu ghi đúng", async () => {
  const memo = SE.runMemo();
  let reads = 0;
  const io = fakeIo({ stamp: async () => { reads++; return STAMP; }, stamps: async () => [{ id: "a", updated_at: T1 }, { id: "b", updated_at: T2 }] });
  const rs = [];
  for (let i = 0; i < 5; i++) rs.push(await stdOfRun(SUPS, { io, memo }));
  assert.ok(rs.every((r) => r.std === null && r.suppliers === SUPS));
  assert.equal(io.elapsed(), 60 * 1000, "chỉ một lần thử lại 1 phút cho cả lượt");
  assert.equal(reads, 6, "gói 1: 2 lần đọc; gói 2–5: mỗi gói 1 lần");
  assert.match(rs[0].note, /kiểm lại sau 1 phút vẫn lệch$/);
  for (const r of rs.slice(1)) assert.match(r.note, /b: sửa sau lần đăng bản chuẩn\); không có lượt đăng bản chuẩn nào đang chạy, đã kiểm lại ở gói trước trong lượt bot này, vẫn lệch$/);
  // Mã đọc khác / chưa có bản chuẩn: cùng cách.
  const m2 = SE.runMemo(), io2 = fakeIo({ readers: async () => ({ "web/catalog.js": "khac" }) });
  for (let i = 0; i < 3; i++) assert.equal((await stdOfRun(SUPS, { io: io2, memo: m2 })).std, null);
  assert.equal(io2.elapsed(), 60 * 1000);
  const m3 = SE.runMemo(), io3 = fakeIo({ stamp: async () => null });
  for (let i = 0; i < 3; i++) assert.match((await stdOfRun(SUPS, { io: io3, memo: m3 })).note, /chưa có bản chuẩn$/);
  assert.equal(io3.elapsed(), 60 * 1000);
  // Lượt đăng chạy xong giữa chừng (dấu khớp lại, cùng dữ liệu của lượt): gói sau đọc một lần và dùng được bản chuẩn.
  let fixed = false;
  const m4 = SE.runMemo(), io4 = fakeIo({ stamp: async () => (fixed ? STAMP : { ...STAMP, readers: { "web/catalog.js": "khac" } }) });
  assert.equal((await stdOfRun(SUPS, { io: io4, memo: m4 })).std, null);
  fixed = true;
  assert.equal((await stdOfRun(SUPS, { io: io4, memo: m4 })).std, STD);
  // "writing" vẫn chờ như thường dù khoá đã thử lại (lần thử lại thấy writing thì chờ).
  let w = false;
  const m5 = SE.runMemo(), io5 = fakeIo({ stamp: async () => (w ? { ...STAMP, state: "writing" } : null) });
  assert.equal((await stdOfRun(SUPS, { io: io5, memo: m5 })).std, null);
  w = true;
  const r5 = await stdOfRun(SUPS, { io: io5, memo: m5 });
  assert.equal(r5.std, null);
  assert.equal(io5.elapsed(), 60 * 1000 + 20 * 60 * 1000, "thử lại 1 phút ở gói 1, rồi chờ writing đủ 20 phút ở gói 2");
});

// Đồng hồ ảo cho các gói chạy SONG SONG: sleep đăng ký hẹn, `run` đẩy đồng hồ tới hẹn gần nhất khi mọi gói đang chờ.
function vclock() {
  let t = 0;
  const timers = [];
  const sleep = (ms) => new Promise((r) => timers.push({ at: t + ms, r }));
  async function run(p) {
    let done = false;
    p.then(() => { done = true; }, () => { done = true; });
    for (let i = 0; i < 100000; i++) {
      await new Promise((r) => setImmediate(r));
      if (done) return p;
      if (!timers.length) continue;
      timers.sort((a, b) => a.at - b.at);
      const x = timers.shift();
      t = x.at;
      x.r();
    }
    throw new Error("vclock: không xong");
  }
  return { now: () => t, sleep, run };
}

// N1 (soát #1346): bản chuẩn BĐK nhớ `gates` riêng nhưng CHUNG ngân sách chờ "writing" với động cơ (runMemo(parent)):
// động cơ đã chờ 20 phút thì BĐK không chờ thêm 20 phút.
test("N1 (#1346): memo BĐK có parent = memo động cơ → ngân sách chờ chung; gates riêng", async () => {
  const eng = SE.runMemo(), ctl = SE.runMemo(eng);
  const iw = fakeIo({ stamp: async () => ({ ...STAMP, state: "writing" }) });
  const first = await stdOfRun(SUPS, { io: iw, memo: eng });
  assert.equal(first.std, null);
  assert.equal(iw.elapsed(), 20 * 60 * 1000);
  const second = await stdOfRun(SUPS, { io: iw, memo: ctl });
  assert.equal(second.std, null);
  assert.equal(iw.elapsed(), 20 * 60 * 1000, "BĐK không chờ thêm sau khi động cơ đã dùng hết ngân sách");
  assert.notEqual(eng.gates, ctl.gates);
  assert.equal(ctl.waitedMs, 0, "phần đã chờ nằm ở memo động cơ");
});

// N2: hai gói khác khoá chờ "writing" song song — ngân sách 20 phút là của CẢ lượt theo đồng hồ. Trước sửa: gói 2 bắt đầu phút 10
// vẫn chờ đủ 20 phút (xong phút 30), memo.waitedMs = 40, câu "đã chờ 40 phút (tối đa 20 phút)".
test("N2: hai gói khác khoá chờ song song → cả lượt dừng ở phút 20; câu ghi chú không tự mâu thuẫn", async () => {
  const vc = vclock(), memo = SE.runMemo();
  const writing = async () => ({ ...STAMP, state: "writing" });
  const ioA = fakeIo({ now: vc.now, sleep: vc.sleep, stamp: writing });
  const ioB = fakeIo({ now: vc.now, sleep: vc.sleep, stamp: writing, stamps: async () => [{ id: "a", updated_at: T2 }, { id: "b", updated_at: T2 }] });
  const ends = {};
  const a = stdOfRun(SUPS, { io: ioA, memo }).then((r) => { ends.a = vc.now(); return r; });
  const b = vc.sleep(10 * 60 * 1000).then(() => stdOfRun(SUPS, { io: ioB, memo })).then((r) => { ends.b = vc.now(); return r; });
  const [ra, rb] = await vc.run(Promise.all([a, b]));
  assert.equal(ra.std, null);
  assert.equal(rb.std, null);
  assert.equal(ends.a, 20 * 60 * 1000);
  assert.equal(ends.b, 20 * 60 * 1000, "gói 2 bắt đầu phút 10 chỉ còn 10 phút");
  assert.equal(memo.waitedMs, 20 * 60 * 1000, "ngân sách đã dùng = 20 phút đồng hồ, không 30 / 40");
  assert.equal(memo.busy, 0);
  assert.match(ra.note, /; chờ 20 phút vẫn chưa xong$/);
  assert.match(rb.note, /; chờ 10 phút vẫn chưa xong \(cả lượt bot đã chờ 20 phút, tối đa 20 phút mỗi lượt bot\)$/);
  for (const r of [ra, rb]) {
    const m = r.note.match(/đã chờ (\d+) phút, tối đa (\d+) phút/);
    if (m) assert.ok(Number(m[1]) <= Number(m[2]), `câu tự mâu thuẫn: ${r.note}`);
  }
  // Gói 3 sau đó (khoá khác, vẫn writing): hết ngân sách, không chờ.
  const ioC = fakeIo({ now: vc.now, sleep: vc.sleep, stamp: writing, stamps: async () => [{ id: "a", updated_at: T1 }, { id: "b", updated_at: T2 }] });
  const rc = await vc.run(stdOfRun(SUPS, { io: ioC, memo }));
  assert.equal(vc.now(), 20 * 60 * 1000);
  assert.match(rc.note, /lượt bot này đã chờ 20 phút ở gói khác \(tối đa 20 phút mỗi lượt bot\) nên không chờ thêm$/);
});

// N3: NCC của lượt KHÔNG có dấu trên web (không có trong kind=stamps) → lệch, đường cũ. Trước sửa: bị bỏ qua, lượt dùng bản chuẩn.
test("N3: NCC của lượt thiếu dấu trên web → coi là lệch (như NCC mới), cả lượt đường cũ, câu nêu NCC đó", async () => {
  const sups = [...SUPS, { id: "c" }];
  const r = await stdOfRun(sups, { io: fakeIo() });
  assert.equal(r.std, null);
  assert.equal(r.suppliers, sups);
  assert.match(r.note, /1 nhà cung cấp chưa vào bản chuẩn \(c: không có trong danh sách nhà cung cấp trên web, không biết bản chuẩn đã tính chưa\)/);
  // Kể cả khi bản chuẩn có c (c bị gỡ khỏi web sau lần đăng).
  const r2 = await stdOfRun(sups, { io: fakeIo({ stamp: async () => ({ ...STAMP, suppliers: { ...STAMP.suppliers, c: { u: T1 } } }) }) });
  assert.equal(r2.std, null);
  assert.match(r2.note, /c: không có trong danh sách nhà cung cấp trên web/);
  // Đủ dấu thì như cũ.
  assert.equal((await stdOfRun(SUPS, { io: fakeIo() })).std, STD);
});
