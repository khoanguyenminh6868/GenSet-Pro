// node --test suppliers/std-truoc-bat.test.mjs — việc trước khi bật cờ GENBID_STD_ENGINE (buoc-5-truoc-khi-bat, 01/12/2026):
//   mục 3: hạn 30 s cho mỗi yêu cầu tải dấu / bản chuẩn của bot (api timeoutMs), quá hạn = lỗi tải → đường cũ, câu tiếng Việt;
//   mục 4: luật số đông đúng biên "gấp 3" (6 ↔ 2) ở CẢ hai đường; khoá hành vi cờ TẮT bằng dữ liệu giả cố định (snapshot nhỏ,
//   không chép bidhist). Máy chủ web giả chạy tại chỗ (127.0.0.1), không gọi mạng ngoài.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "std-truoc-bat-"));
// Máy chủ giả: /api/requests?kind=hang → không bao giờ trả lời; kind=ok → []; kind=stamps&coll=supplier → WEB_STAMPS (đếm lần gọi).
const sockets = new Set();
let WEB_STAMPS = [], stampCalls = 0;
const server = http.createServer((req, res) => {
  if (req.url.includes("kind=ok")) { res.writeHead(200, { "content-type": "application/json", connection: "close" }); res.end("[]"); return; }
  if (req.url.includes("kind=stamps&coll=supplier")) { stampCalls++; res.writeHead(200, { "content-type": "application/json", connection: "close" }); res.end(JSON.stringify(WEB_STAMPS)); return; }
  // N4: allDocs đọc bản ghi theo ids (kind=docs&coll=supplier&ids=a,b).
  const ids = new URL(req.url, "http://x").searchParams.get("ids");
  if (req.url.includes("kind=docs&coll=supplier") && ids) { res.writeHead(200, { "content-type": "application/json", connection: "close" }); res.end(JSON.stringify(ids.split(",").map((id) => ({ id, data: { id } })))); return; }
  // treo: không trả lời
});
server.on("connection", (s) => { sockets.add(s); s.on("close", () => sockets.delete(s)); });
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
process.env.GENBID_WEB = `http://127.0.0.1:${server.address().port}`;
process.env.GENBID_INGEST_TOKEN_FILE = path.join(TMP, "token");
fs.writeFileSync(process.env.GENBID_INGEST_TOKEN_FILE, "tok-test\n");
process.env.GENBID_DOC_CACHE = path.join(TMP, "doc-cache");
// Cờ MẶC ĐỊNH BẬT (Khoa 07/12/2026): tệp này khoá đường cũ nên đặt "0" (tắt) tường minh; ca nào cần bật thì truyền std / io riêng.
process.env.GENBID_STD_ENGINE = "0";
delete process.env.GENBID_LOCAL_SUPPLIERS;
const C = await import("./config-bot.mjs");
test.after(() => { for (const s of sockets) s.destroy(); server.close(); fs.rmSync(TMP, { recursive: true, force: true }); });

// ---------- mục 3: hạn của mỗi yêu cầu ----------
// B4 (soát #1299): test hạn có `{ timeout }` riêng: bỏ hạn của api thì test ĐỎ sau 10 s thay vì treo tới hạn job CI.
test("api(q, { timeoutMs }): máy chủ không trả lời → lỗi TimeoutError đúng hạn; không truyền hạn = như cũ", { timeout: 10000 }, async () => {
  assert.equal(C.STD_TIMEOUT_MS, 30 * 1000);
  const t0 = Date.now();
  await assert.rejects(C.api("kind=hang", { timeoutMs: 300 }), (e) => e.name === "TimeoutError");
  assert.ok(Date.now() - t0 < 3000, "dừng ở hạn, không treo");
  assert.deepEqual(await C.api("kind=ok"), []);
  assert.deepEqual(await C.api("kind=ok", { timeoutMs: 2000 }), []);
});

test("stdOfRun với io thật: dấu không trả lời quá hạn → đường cũ, câu tiếng Việt nêu quá hạn, không lọt chữ kỹ thuật", { timeout: 10000 }, async () => {
  // Mọi yêu cầu (dấu, danh sách NCC) treo; hạn 0,3 s; không thử lại (retryMs 0) để test nhanh.
  const real = { stamp: () => C.api("kind=hang&x=meta", { timeoutMs: 300 }), stamps: () => C.api("kind=hang&x=stamps", { timeoutMs: 300 }), readers: async () => ({ "web/catalog.js": "r" }),
    head: () => C.api("kind=hang", { timeoutMs: 300 }), load: async () => new Map(), now: () => Date.now(), sleep: async () => {} };
  const r = await C.stdOfRun([{ id: "a" }], { io: real, retryMs: 0, timeoutMs: 300 });
  assert.equal(r.std, null);
  assert.equal(r.note, "Không dùng được bản chuẩn, lượt này chạy đường cũ: không đọc được dấu phiên bản của bản chuẩn (quá 0.3 giây không trả lời)");
  assert.doesNotMatch(r.note, /HTTP|kind=|aborted|Timeout/);
  // Tải bản chuẩn treo quá hạn (dấu khớp).
  const ST = { v: 1, state: "done", at: "s", readers: { "web/catalog.js": "r" }, suppliers: { a: { u: "2026-12-01T00:00:00Z" } }, ahead: [] };
  const io2 = { ...real, stamp: async () => ST, stamps: async () => [{ id: "a", updated_at: "2026-12-01T00:00:00Z" }], load: () => C.api("kind=hang&x=load", { timeoutMs: 300 }) };
  const l = await C.stdOfRun([{ id: "a" }], { io: io2, retryMs: 0, timeoutMs: 30000 });
  assert.equal(l.note, "Không dùng được bản chuẩn, lượt này chạy đường cũ: không tải được bản chuẩn từ web (quá 30 giây không trả lời)");
});

// ---------- A4 / A2 (soát #1299): NCC của lượt so với dấu theo updated_at của CHÍNH bản ghi lượt đã đọc ----------
const U1 = "2026-12-01T00:00:00Z", U2 = "2026-12-01T05:00:00Z";
const R = { "web/catalog.js": "r" };
const META = { v: 1, state: "done", commit: "c", at: "s", readers: R, suppliers: { a: { u: U1 }, b: { u: U1 } }, ahead: [] };
const fixedIo = { stamp: async () => META, head: async () => ({ state: "done", at: "s" }), readers: async () => R, load: async () => new Map([["K", null]]),
  now: () => 0, sleep: async () => {} };

test("A4: Tìm thông số / Tìm NCC đăng NCC SAU khi lượt đọc bản ghi → cổng so updated_at của bản ghi lượt dùng, không lấy bản mới trên web", { timeout: 10000 }, async () => {
  const a = { id: "a" }, b = { id: "b" };
  C.rememberStamp(a, "a", U1); C.rememberStamp(b, "b", U1);
  assert.deepEqual(C.readStampOf(a), { id: "a", updated_at: U1 });
  assert.equal(C.readStampOf({ id: "a" }), null, "bản ghi khác (chưa đọc qua allDocs): không biết");
  // Trên web, a vừa được đăng lại (U2) và bản chuẩn được dựng lại với a mới; lượt vẫn dùng bản a cũ (U1).
  WEB_STAMPS = [{ id: "a", updated_at: U2 }, { id: "b", updated_at: U1 }];
  const newer = { ...META, suppliers: { a: { u: U2 }, b: { u: U1 } } };
  stampCalls = 0;
  const r = await C.stdOfRun([a, b], { io: { ...fixedIo, stamp: async () => newer }, retryMs: 0 });
  assert.equal(r.std, null, "bản ghi lượt cũ hơn bản chuẩn → đường cũ (trước A4 cổng lấy U2 mới từ web nên 'khớp')");
  assert.match(r.note, /a: sửa sau lần đăng bản chuẩn/);
  assert.equal(stampCalls, 0, "mọi bản ghi đã biết updated_at: không đọc danh sách từ web");
  // Bản chuẩn dựng từ đúng bản ghi lượt dùng → dùng được, dù web đã có a mới hơn.
  const ok = await C.stdOfRun([a, b], { io: fixedIo, retryMs: 0 });
  assert.ok(ok.std instanceof Map);
  assert.equal(stampCalls, 0);
});

test("A2: Tìm NCC thêm NCC mới → đối chiếu cấu hình mới quyết lại trên danh sách có NCC đó (chưa vào bản chuẩn → đường cũ, K4)", { timeout: 10000 }, async () => {
  const a = { id: "a" }, b = { id: "b" };
  C.rememberStamp(a, "a", U1); C.rememberStamp(b, "b", U1);
  const n = { id: "n" }, bNew = { id: "b", v: 2 }; // n: NCC mới (agent thêm, vừa đăng web); bNew: bản mới của b do Tìm NCC đăng lại
  assert.deepEqual(C.withFound([a, b], [n]).map((s) => s.id), ["a", "b", "n"]);
  assert.deepEqual(C.withFound([a, b], [bNew]), [a, bNew], "bản Tìm NCC thay bản cũ cùng id");
  const before = await C.stdOfRun([a, b], { io: fixedIo, retryMs: 0 });
  assert.ok(before.std instanceof Map, "quyết định của findPrep (trước khi thêm NCC): dùng được");
  WEB_STAMPS = [{ id: "a", updated_at: U1 }, { id: "b", updated_at: U1 }, { id: "n", updated_at: U2 }];
  stampCalls = 0;
  const after = await C.stdOfRun(C.withFound([a, b], [n]), { io: fixedIo, retryMs: 0 });
  assert.equal(after.std, null);
  assert.match(after.note, /1 nhà cung cấp chưa vào bản chuẩn \(n: mới trên web, chưa có trong bản chuẩn\)/);
  assert.equal(stampCalls, 1, "chỉ NCC chưa biết (vừa thêm) mới đọc updated_at từ web");
});

// ---------- N4 (soát #1305): khoá đột biến M6 (bỏ rememberStamp trong allDocs) và M5 (danh sách biết một phần mà lấy hết từ web) ----------
test("N4/M6: bản ghi đọc qua allDocs mang dấu của lần đọc; web đăng lại sau đó → cổng vẫn so dấu lúc đọc, không gọi web", { timeout: 10000 }, async () => {
  WEB_STAMPS = [{ id: "a", updated_at: U1 }, { id: "b", updated_at: U1 }];
  stampCalls = 0;
  const docs = await C.allDocs("supplier");
  assert.deepEqual(docs.map((d) => d.id), ["a", "b"]);
  assert.equal(stampCalls, 1, "allDocs đọc danh sách dấu một lần");
  assert.deepEqual(docs.map((d) => C.readStampOf(d.data)), [{ id: "a", updated_at: U1 }, { id: "b", updated_at: U1 }]);
  // Sau khi lượt đọc: a được đăng lại (U2) và bản chuẩn dựng lại với a mới.
  WEB_STAMPS = [{ id: "a", updated_at: U2 }, { id: "b", updated_at: U1 }];
  const newer = { ...META, suppliers: { a: { u: U2 }, b: { u: U1 } } };
  const r = await C.stdOfRun(docs.map((d) => d.data), { io: { ...fixedIo, stamp: async () => newer }, retryMs: 0 });
  assert.equal(r.std, null, "lượt dùng a cũ (U1), bản chuẩn có a mới → đường cũ");
  assert.match(r.note, /a: sửa sau lần đăng bản chuẩn/);
  assert.equal(stampCalls, 1, "không đọc lại danh sách dấu từ web");
  const ok = await C.stdOfRun(docs.map((d) => d.data), { io: fixedIo, retryMs: 0 });
  assert.ok(ok.std instanceof Map, "bản chuẩn dựng từ đúng bản ghi lượt đọc → dùng được");
});

test("N4/M5: danh sách biết một phần → chỉ NCC chưa biết lấy dấu từ web; NCC đã biết giữ dấu lúc đọc dù web có bản mới hơn", { timeout: 10000 }, async () => {
  const a = { id: "a" }, b = { id: "b" }, n = { id: "n" };
  C.rememberStamp(a, "a", U1); C.rememberStamp(b, "b", U1);
  // Web: a vừa đăng lại (U2), n mới (U2); bản chuẩn dựng từ đúng trạng thái web đó.
  WEB_STAMPS = [{ id: "a", updated_at: U2 }, { id: "b", updated_at: U1 }, { id: "n", updated_at: U2 }];
  const newer = { ...META, suppliers: { a: { u: U2 }, b: { u: U1 }, n: { u: U2 } } };
  stampCalls = 0;
  const r = await C.stdOfRun([a, b, n], { io: { ...fixedIo, stamp: async () => newer }, retryMs: 0 });
  assert.equal(stampCalls, 1);
  assert.equal(r.std, null, "lấy hết dấu từ web thì a 'khớp' (U2) và lượt dùng nhầm bản chuẩn");
  assert.match(r.note, /1 nhà cung cấp chưa vào bản chuẩn \(a: sửa sau lần đăng bản chuẩn\)/);
});

// ---------- mục 4: số đông, biên "gấp 3 lần" ----------
const S = globalThis.GenbidSpecStd, CAT = globalThis.GenbidCatalog;
const figs = (spec) => spec.flatMap(([x, n], i) => Array.from({ length: n }, (_, k) => [`s${i}-${k}`, x]));
test("số đông (đường cũ, config-bot majorityOf): 6 ↔ 2 thắng (đúng gấp 3); 5 ↔ 2 không; 6 ↔ 2 + 1 phiếu chống không; 3 ↔ 1 thắng; 2 ↔ 0 không (chưa đủ 3)", () => {
  assert.equal(C.majorityOf(figs([[6, 6], [12, 2]]))?.win, 6);
  assert.equal(C.majorityOf(figs([[6, 5], [12, 2]])), null);
  assert.equal(C.majorityOf([...figs([[6, 6], [12, 2]]), ["x", S.BLOCK]]), null, "phiếu BLOCK cộng vào số kề: 6 < 3 × 3");
  assert.equal(C.majorityOf(figs([[6, 3], [12, 1]]))?.win, 6);
  assert.equal(C.majorityOf(figs([[6, 2]])), null);
  assert.equal(C.majorityOf(figs([[6, 9], [12, 3]]))?.win, 6, "9 ↔ 3 đúng gấp 3");
  assert.equal(C.majorityOf(figs([[6, 8], [12, 3]])), null);
});
const it = (value, ids, unit = null) => ({ value, unit, cond: null, missing: [], suppliers: ids.length, ids });
const ids = (p, n) => Array.from({ length: n }, (_, k) => `${p}${k}`);
test("số đông (đường bản chuẩn, stdVotes + voteOf): cùng biên 6 ↔ 2 / 5 ↔ 2 cho xi lanh và dung tích", () => {
  const cyl = (a, b) => { const d = S.stdVotes([it(6, ids("a", a)), it(12, ids("b", b))], S.READ_CYL); return S.voteOf(d.all, "cyl", { geo: d.geo, voter: d.voter, tally: CAT.tally }); };
  assert.equal(cyl(6, 2)?.win, 6);
  assert.equal(cyl(5, 2), null);
  assert.equal(cyl(3, 1)?.win, 6);
  const disp = (a, b) => { const d = S.stdVotes([it(8.9, ids("a", a), "L"), it(8.27, ids("b", b), "L")], S.READ_DISP); return S.voteOf(d.all, "disp", { geo: d.geo, voter: d.voter, tally: CAT.tally }); };
  assert.equal(disp(6, 2)?.win, 8.9);
  assert.equal(disp(5, 2), null);
});

// ---------- mục 4: khoá hành vi cờ TẮT bằng dữ liệu giả cố định ----------
// Kho NCC giả nhỏ (không lấy từ cn/ / bidhist): một động cơ có số đông xi lanh, một động cơ nguồn mâu thuẫn dung tích, một động cơ
// tỉ số nén, một động cơ không có số. Snapshot = (NCC, khoá động cơ, điểm, lý do) của all + top + dropped cho 5 đoạn HSMT.
const H = "| Model | Prime kVA | Prime kW | Engine | Alternator | No. of Cylinder | Displacement (L) | Compression ratio |";
const sup = (id, rows) => ({ id, country: "CN", confidence: "high", specTables: [{ n: 101, title: "Gensets 50Hz", header: [H], rows }] });
const SUPS = [
  sup("f1", ["| F1-A | 500 | 400 | QSZ13-G3 | S5L1D-D41 | 6 | 13 | 16.5:1 |", "| F1-B | 500 | 400 | TAD1341GE | S5L1D-D41 | 6 | 12.78 | 18:1 |"]),
  sup("f2", ["| F2-A | 500 | 400 | QSZ13-G3 | S5L1D-D41 | 6 | 13 | 16.5:1 |", "| F2-B | 500 | 400 | 6LTAA8.9-G2 | S5L1D-D41 | 6 | 8.9 | 17.3:1 |"]),
  sup("f3", ["| F3-A | 500 | 400 | QSZ13-G3 | S5L1D-D41 | 6 | 13 | 16.5:1 |", "| F3-B | 500 | 400 | TAD1341GE | S5L1D-D41 | 6 | 9.36 | 18:1 |"]),
  sup("f4", ["| F4-A | 500 | 400 | QSZ13-G3 | S5L1D-D41 | 6 | 13 | 16.5:1 |", "| F4-B | 500 | 400 | 6LTAA8.9-G2 | S5L1D-D41 | 6 | 8.9 | 17.3:1 |"]),
  sup("f5", ["| F5-A | 500 | 400 | QSZ13-G3 | S5L1D-D41 | 6 | 13 | 16.5:1 |", "| F5-B | 500 | 400 | KTA19-G3A | S5L1D-D41 |  |  |  |"]),
  sup("f6", ["| F6-A | 500 | 400 | QSZ13-G3 | S5L1D-D41 | 6 | 13 | 16.5:1 |", "| F6-B | 500 | 400 | KTA19-G3A | S5L1D-D41 | 12 | 19 | |"]),
  sup("f7", ["| F7-A | 500 | 400 | QSZ13-G3 | S5L1D-D41 | 12 | 13 | 16.5:1 |", "| F7-B | 500 | 400 | 6LTAA8.9-G2 | S5L1D-D41 | 6 | 8.9 | 17.3:1 |"]),
  sup("f8", ["| F8-A | 500 | 400 | QSZ13-G3 | S5L1D-D41 | 12 | 13 | 16.5:1 |", "| F8-B | 500 | 400 | TAD1341GE | S5L1D-D41 | 6 | 12.78 | 18:1 |"]),
];
const free = (text) => ({ ...C.hintsOf(`Chương V. Yêu cầu kỹ thuật\n${text}`), engineMakes: [], altMakes: [], ctrlMakes: [], ctrlModels: [] });
const TEXTS = ["Số xi lanh: ≥ 8\n50 Hz", "Động cơ 6 xy lanh thẳng hàng\n50 Hz", "Dung tích xi lanh ≥ 12 lít\n50 Hz", "Dung tích xi lanh không quá 12,9 lít\n50 Hz", "Tỉ số nén 17,3:1\n50 Hz"];
const snap = (std) => TEXTS.map((t) => {
  const r = C.candidates(CAT.build(SUPS), { value: 500, unit: "kVA" }, free(t), { suppliers: SUPS, ...(std !== undefined ? { std } : {}) });
  return { t, all: r.all.map((x) => `${x.u.supplierId}|${x.e.key}|${x.score}`), top: r.top.map((x) => `${x.u.supplierId}|${x.e.key}`), dropped: r.dropped.map((d) => `${d.u.supplierId}|${d.e?.key ?? ""}|${[].concat(d.ruled || []).join(",")}`).sort() };
});
// Ghi lại snapshot (chỉ khi đổi luật có chủ ý, đọc git diff rồi commit cùng PR): GENBID_REGRESS_UPDATE=1.
const SNAP_FILE = new URL("./fixtures/std-truoc-bat.snap.json", import.meta.url);
if (process.env.GENBID_REGRESS_UPDATE === "1") fs.writeFileSync(SNAP_FILE, JSON.stringify(snap(undefined), null, 1) + "\n");
const SNAP = JSON.parse(fs.readFileSync(SNAP_FILE, "utf8"));
test("cờ TẮT khoá bằng snapshot dữ liệu giả: candidates (không std / std null) ra đúng bản đã chốt từ main 18fce841", () => {
  assert.deepEqual(snap(undefined), SNAP);
  assert.deepEqual(snap(null), SNAP);
  // Snapshot có ích: mỗi đoạn HSMT loại ít nhất một dòng theo một luật số (xi lanh / dung tích / tỉ số nén).
  for (const s of SNAP) assert.ok(s.dropped.some((d) => /\|(cyl|disp|compr|maxDisp)/.test(d)), s.t);
});
