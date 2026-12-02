// node --test suppliers/std-don-sau-soat.test.mjs — dọn sau soát #1306 (S4, S5): câu lý do "đường cũ" của cổng trong kết quả đã lưu,
// và test giết các đột biến M2 / M3 / M12 / M13 / M14 của std-engine.mjs / stamp-gate.mjs. Không gọi mạng; đồng hồ ảo.
import test from "node:test";
import assert from "node:assert/strict";
import { stdOfRun } from "./config-bot.mjs";
import * as SE from "./std-engine.mjs";
import { waitGate, gateOf } from "./stamp-gate.mjs";

const T1 = "2026-12-01T00:00:00Z", T2 = "2026-12-01T01:00:00Z";
const R_OK = { "web/catalog.js": "r1" };
const STAMP = { v: 1, state: "done", commit: "c", at: "s1", readers: R_OK, suppliers: { a: { u: T1 }, b: { u: T1 } }, ahead: [] };
const BAD_READERS = { ...STAMP, readers: { "web/catalog.js": "khac" } };
const SUPS = [{ id: "a" }, { id: "b" }];
const STD = new Map([["K", { cyl: [{ value: 6, ids: ["a"] }], compr: null, disp: null }]]);
const HANG = 3 * 60 * 60 * 1000;
// Đồng hồ ảo: vòng chờ không dừng (đột biến M3) ném lỗi → test ĐỎ, không treo.
function fakeIo(over = {}) {
  let t = 0;
  return { now: () => t, sleep: async (ms) => { t += ms; if (t > HANG) throw new Error("đồng hồ ảo quá 3 giờ: vòng chờ không dừng"); },
    stamp: async () => STAMP, head: async () => ({ state: "done", at: "s1", commit: "c" }), stamps: async () => [{ id: "a", updated_at: T1 }, { id: "b", updated_at: T1 }],
    readers: async () => R_OK, load: async () => STD, elapsed: () => t, ...over };
}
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
      if (t > HANG) throw new Error("đồng hồ ảo quá 3 giờ: vòng chờ không dừng");
      x.r();
    }
    throw new Error("vclock: không xong");
  }
  return { now: () => t, sleep, run };
}

test("S4: withGateNote — mỗi kết quả chỉ giữ MỘT câu lý do của cổng; dùng được bản chuẩn thì gỡ câu cũ; câu khác số phút không cộng dồn", () => {
  const OLD1 = "Không dùng được bản chuẩn, lượt này chạy đường cũ: bản chuẩn đang được đăng lại hoặc lần đăng gần nhất chưa xong; chờ 5 phút vẫn chưa xong";
  const OLD2 = "Không dùng được bản chuẩn, lượt này chạy đường cũ: bản chuẩn đang được đăng lại hoặc lần đăng gần nhất chưa xong; chờ 20 phút vẫn chưa xong";
  const OTHER = ["Tìm NCC lúc 2026-12-01 10:00 UTC: thêm 1 cấu hình", "Đã đối chiếu 2 cấu hình mới với 9 yêu cầu"];
  const stored = [OTHER[0], OLD1, OTHER[1]];
  assert.deepEqual(SE.withGateNote(stored, ""), OTHER, "nay dùng được bản chuẩn: câu cũ biến mất, câu khác giữ thứ tự");
  assert.deepEqual(stored, [OTHER[0], OLD1, OTHER[1]], "không sửa mảng đầu vào");
  assert.deepEqual(SE.withGateNote(stored, OLD2), [...OTHER, OLD2], "số phút khác: thay, không cộng dồn");
  let n = stored;
  for (let i = 0; i < 3; i++) n = SE.withGateNote(n, OLD2);
  assert.equal(n.filter(SE.isGateNote).length, 1);
  assert.deepEqual(SE.withGateNote(undefined, ""), []);
  assert.deepEqual(SE.withGateNote(null, OLD1), [OLD1]);
});

test("S4: mọi câu thật của stdOfRun đều được nhận ra; lượt sau đường cũ vì lý do khác → thay; lượt sau dùng được bản chuẩn → gỡ", async () => {
  const bads = [
    fakeIo({ stamp: async () => null }), fakeIo({ stamp: async () => BAD_READERS }), fakeIo({ stamps: async () => [{ id: "a", updated_at: T1 }, { id: "b", updated_at: T2 }] }),
    fakeIo({ stamp: async () => { throw new Error("HTTP 502"); } }), fakeIo({ load: async () => { throw new Error("HTTP 500"); } }),
    fakeIo({ stamp: async () => ({ ...STAMP, state: "writing" }) }),
  ];
  let stored = ["Tìm NCC: thêm 1 cấu hình"];
  for (const io of bads) {
    const r = await stdOfRun(SUPS, { io });
    assert.equal(r.std, null);
    assert.ok(SE.isGateNote(r.note), `câu không có tiền tố cổng: ${r.note}`);
    stored = SE.withGateNote(stored, r.note);
    assert.equal(stored.filter(SE.isGateNote).length, 1, "mỗi lượt tối đa một câu lý do của cổng");
    assert.equal(stored.at(-1), r.note);
  }
  const ok = await stdOfRun(SUPS, { io: fakeIo() });
  assert.equal(ok.note, "");
  assert.deepEqual(SE.withGateNote(stored, ok.note), ["Tìm NCC: thêm 1 cấu hình"]);
});

test("M2: memo.retried chỉ ghi khi THẬT SỰ đã thử lại; 'writing' hết hạn (không thử lại) không làm gói sau mất lần thử lại", async () => {
  const memo = SE.runMemo();
  let bad = false;
  const io = fakeIo({ stamp: async () => (bad ? BAD_READERS : { ...STAMP, state: "writing", at: new Date(io.elapsed()).toISOString() }) });
  const r1 = await stdOfRun(SUPS, { io, memo, waitMs: 3 * 60 * 1000 });
  assert.equal(r1.std, null);
  assert.equal(memo.retried.size, 0, "gói 1 chỉ chờ writing, không thử lại 1 phút");
  bad = true;
  const t0 = io.elapsed();
  const r2 = await stdOfRun(SUPS, { io, memo, waitMs: 3 * 60 * 1000 });
  assert.equal(r2.std, null);
  assert.equal(io.elapsed() - t0, 60 * 1000, "gói 2 vẫn được thử lại 1 phút");
  assert.equal(memo.retried.size, 1, "sau khi thật sự thử lại mới ghi");
});

test("M13: thử lại 1 phút rồi gặp 'writing' hết hạn → retried: true và khoá được nhớ là đã thử lại", async () => {
  let t = 0, n = 0;
  const io = { now: () => t, sleep: async (ms) => { t += ms; if (t > HANG) throw new Error("treo"); },
    stamp: async () => (++n === 1 ? BAD_READERS : { ...STAMP, state: "writing", at: new Date(t).toISOString() }),
    stamps: async () => [{ id: "a", updated_at: T1 }, { id: "b", updated_at: T1 }], readers: async () => R_OK };
  const w = await waitGate(io, { waitMs: 3 * 60 * 1000, retryMs: 60 * 1000 });
  assert.equal(w.ok, false);
  assert.equal(w.timedOut, true, "hết hạn chờ writing");
  assert.equal(w.retried, true, "đã ngủ thử lại 1 phút ở vòng đầu");
  // Qua stdOfRun + memo: gói sau cùng khoá (lý do không tự hết) không ngủ thử lại nữa.
  const memo = SE.runMemo();
  let c = 0, later = false;
  const io3 = fakeIo({ stamp: async () => (later ? BAD_READERS : ++c === 1 ? BAD_READERS : { ...STAMP, state: "writing", at: new Date(io3.elapsed()).toISOString() }) });
  const r = await stdOfRun(SUPS, { io: io3, memo, waitMs: 3 * 60 * 1000 });
  assert.equal(r.std, null);
  assert.equal(memo.retried.size, 1, "khoá đã thử lại được nhớ dù kết thúc bằng 'writing' hết hạn");
  later = true;
  const t0 = io3.elapsed();
  await stdOfRun(SUPS, { io: io3, memo, waitMs: 3 * 60 * 1000 });
  assert.equal(io3.elapsed() - t0, 0, "gói sau cùng khoá không ngủ thử lại");
});

test("M12: NCC của lượt thiếu dấu mà bản chuẩn đã ghi 'ahead' → lý do giữ 'ahead', 'nostamp' không đè", async () => {
  const stamp = { ...STAMP, ahead: [{ id: "c", u: T2, h: "hc", why: "khác git" }] };
  const g = gateOf(stamp, [{ id: "a", updated_at: T1 }, { id: "b", updated_at: T1 }, { id: "c", updated_at: null }], R_OK);
  assert.deepEqual(g.stale, [{ id: "c", why: "ahead" }]);
  const g2 = gateOf(stamp, [{ id: "a", updated_at: T1 }, { id: "b", updated_at: T1 }, { id: "d", updated_at: null }], R_OK);
  assert.deepEqual(g2.stale, [{ id: "d", why: "nostamp" }], "NCC thiếu dấu không nằm trong ahead vẫn là nostamp");
  const r = await stdOfRun([...SUPS, { id: "c" }], { io: fakeIo({ stamp: async () => stamp }) });
  assert.equal(r.std, null);
  assert.match(r.note, /c: bản trên web khác bản trong git/);
  assert.doesNotMatch(r.note, /không có trong danh sách nhà cung cấp trên web/);
});

test("M14: 'cả lượt bot đã chờ N phút' lấy đồng hồ của ngân sách (totalMs), không phải prior + waited", async () => {
  // A chờ writing từ phút 0. B (khoá khác) gặp mã đọc khác ở vòng đầu, ngủ thử lại 1 phút rồi mới gặp writing: B chờ 19 phút nhưng
  // cả lượt đã chờ 20 phút (A chờ song song trong phút thử lại). prior (0) + waited (19) = 19 ≠ 20.
  const vc = vclock(), memo = SE.runMemo();
  const writing = () => ({ ...STAMP, state: "writing", at: new Date(vc.now()).toISOString() });
  let nb = 0;
  const ioA = fakeIo({ now: vc.now, sleep: vc.sleep, stamp: async () => writing() });
  const ioB = fakeIo({ now: vc.now, sleep: vc.sleep, stamp: async () => (++nb === 1 ? BAD_READERS : writing()), stamps: async () => [{ id: "a", updated_at: T2 }, { id: "b", updated_at: T2 }] });
  const [ra, rb] = await vc.run(Promise.all([stdOfRun(SUPS, { io: ioA, memo }), stdOfRun(SUPS, { io: ioB, memo })]));
  assert.equal(ra.std, null);
  assert.equal(rb.std, null);
  assert.equal(vc.now(), 20 * 60 * 1000);
  assert.match(rb.note, /; chờ 19 phút vẫn chưa xong \(cả lượt bot đã chờ 20 phút, tối đa 20 phút mỗi lượt bot\)$/);
});

test("M3: vòng chờ 'writing' luôn dừng trong hạn 20 phút", async () => {
  const io = fakeIo({ stamp: async () => ({ ...STAMP, state: "writing", at: new Date(io.elapsed()).toISOString() }) });
  const r = await stdOfRun(SUPS, { io });
  assert.equal(r.std, null);
  assert.ok(io.elapsed() >= 19 * 60 * 1000 && io.elapsed() <= 20 * 60 * 1000, `chờ ${io.elapsed()} ms`);
  assert.match(r.note, /chờ (19|20) phút vẫn chưa xong/);
});

test("M9: bản chuẩn đăng lại (đầu dấu vẫn 'done' nhưng `at` khác) trong lúc tải → đường cũ, không trộn", async () => {
  const r = await stdOfRun(SUPS, { io: fakeIo({ head: async () => ({ state: "done", at: "s2", commit: "c" }) }) });
  assert.equal(r.std, null);
  assert.match(r.note, /bản chuẩn được đăng lại trong lúc máy bot đang tải$/);
  const ok = await stdOfRun(SUPS, { io: fakeIo() });
  assert.equal(ok.std, STD, "cùng `at` thì dùng");
});
