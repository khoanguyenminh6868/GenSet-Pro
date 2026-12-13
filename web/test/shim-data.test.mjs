// Đường dữ liệu của web/shim.js THẬT (rà soát nội bộ R098, R099, R100): nạp shim.js trong `vm` với Supabase / fetch /
// IndexedDB giả, không gọi mạng. Màn hình dùng fake-shim.js nên Playwright không chạm các nhánh này.
// `node --test web/test/shim-data.test.mjs`.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const SRC = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "shim.js"), "utf8");
const tick = () => new Promise((r) => setTimeout(r, 20));

// Supabase giả: bảng `docs` là mảng { coll, id, data, updated_at }; `members` trả `member` ({ data, error }).
// `docsErr(q)` trả lỗi cho một truy vấn docs (q: { cols, eq, single }); `onRead(q)` chạy ngay trước khi trả kết quả.
function load({ member = { data: [{ email: "a@b.c", role: "member" }] }, docs = [], docsErr = () => null, onRead = () => {}, lite = [], gone = false } = {}) {
  const seen = { wipes: [], gates: [], upserts: [], handler: null };
  const query = (table) => {
    const q = { table, cols: "", eq: {}, single: false };
    const run = async () => {
      if (table === "members") return member;
      const err = docsErr(q);
      let rows = docs.filter((r) => Object.entries(q.eq).every(([k, v]) => r[k] === v) && (!q.in || q.in.includes(r.id)));
      rows = rows.map((r) => ({ ...r }));
      await onRead(q);
      if (err) return { data: null, error: err };
      if (q.single) return { data: gone ? null : rows[0] || null, error: null };
      return { data: rows, error: null };
    };
    const b = {
      select(c) { q.cols = c; return b; }, eq(k, v) { q.eq[k] = v; return b; }, order() { return b; }, range() { return b; },
      in(k, ids) { q.in = ids; return b; }, limit() { return b; }, abortSignal() { return b; },
      maybeSingle() { q.single = true; return run(); }, then(res, rej) { return run().then(res, rej); },
      upsert(row) { seen.upserts.push(row); return Promise.resolve({ error: null }); },
    };
    return b;
  };
  const supabase = { createClient: () => ({
    auth: { getSession: async () => ({ data: { session: { access_token: "t", user: { email: "a@b.c" } } } }), signOut: async () => {} },
    from: query, rpc: () => Promise.resolve(),
    channel: () => { const ch = { on(e, f, fn) { seen.handler = fn; return ch; }, subscribe() { return ch; } }; return ch; },
  }) };
  const el = () => ({ innerHTML: "", querySelector: () => ({ textContent: "", addEventListener() {} }) });
  const win = {};
  const store = new Map();
  const ls = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
  const ctx = vm.createContext({ window: win, supabase,
    fetch: async (u) => (u === "/api/config" ? new Response(JSON.stringify({ url: "https://x.supabase.co", anonKey: "k" })) : new Response(JSON.stringify(lite))),
    localStorage: ls, sessionStorage: { getItem: () => "1", setItem() {} },
    document: { readyState: "complete", addEventListener() {}, getElementById: () => null, createElement: () => el(), body: { appendChild: (e) => seen.gates.push(e.innerHTML) } },
    navigator: { userAgent: "node", storage: {} }, location: { origin: "http://x", pathname: "/", reload() {} },
    indexedDB: { open() { throw new Error("không có IndexedDB"); }, deleteDatabase: (n) => seen.wipes.push(n) },
    console, crypto: globalThis.crypto, TextEncoder, Response, setTimeout, clearTimeout, AbortController, Intl, URL, URLSearchParams, JSON });
  vm.runInContext(SRC, ctx);
  return { win, seen };
}

test("R100: tra quyền thành viên lỗi → không xoá bản trên máy, không báo 'chưa được cấp quyền', có nút Thử lại", async () => {
  const { win, seen } = load({ member: { data: null, error: { message: "network", code: "" } } });
  let done = false;
  win.claude.use("db").then(() => { done = true; });
  await tick();
  assert.deepEqual(seen.wipes, []);
  assert.equal(seen.gates.length, 1);
  assert.match(seen.gates[0], /Thử lại/);
  assert.doesNotMatch(seen.gates[0], /chưa được cấp quyền/);
  assert.equal(done, false);
});

test("R100: không phải thành viên (truy vấn thành công, không dòng) → vẫn xoá bản trên máy và báo chưa được cấp quyền", async () => {
  const { win, seen } = load({ member: { data: [], error: null } });
  win.claude.use("db");
  await tick();
  // #1633: kho bản chuẩn trên máy ("genbid-specstd") cũng bị xoá (web/shim.js `wipe`).
  assert.deepEqual(seen.wipes, ["genbid-docs", "genbid-catalog", "genbid-specstd"]);
  assert.match(seen.gates[0], /chưa được cấp quyền/);
});

const LITE_ROW = { id: "K", data: { _lite: true, result: { a: 1 } }, updated_at: "t1" };
async function liteDb(opts) {
  const r = load({ docs: [{ coll: "analysis", id: "K", data: { result: { a: 1, specs: [1, 2, 3] } }, updated_at: "t1" }], lite: [LITE_ROW], ...opts });
  const db = await r.win.claude.use("db");
  await new Promise((res) => db.collection("analysis").onSnapshot(res));
  return { db, seen: r.seen };
}

test("R098: đọc bản đầy đủ lỗi → full() và get() ném, update() không ghi bản rút gọn đè bản đầy đủ", async () => {
  const { db, seen } = await liteDb({ docsErr: (q) => (q.single ? { message: "timeout", code: "57014" } : null) });
  await assert.rejects(db.full("analysis/K"));
  await assert.rejects(db.doc("analysis/K").get());
  await assert.rejects(db.doc("analysis/K").update({ note: "x" }));
  assert.deepEqual(seen.upserts, []);
});

test("R098: đọc bản đầy đủ được → get() trả bản đầy đủ", async () => {
  const { db } = await liteDb({});
  const snap = await db.doc("analysis/K").get();
  assert.deepEqual(snap.data(), { result: { a: 1, specs: [1, 2, 3] } });
});

test("R098: tài liệu đã xoá trên máy chủ → bỏ bản rút gọn, get() trả không tồn tại", async () => {
  // Xoá trên máy chủ sau khi danh sách đã nạp bản rút gọn: lượt đọc một tài liệu không còn dòng.
  const { db } = await liteDb({ gone: true });
  const snap = await db.doc("analysis/K").get();
  assert.equal(snap.exists, false);
});

test("R099: thay đổi realtime đến lúc collection đang tải lần đầu không bị mất", async () => {
  let fired = false, seenRef;
  const r = load({
    docs: [{ coll: "seen", id: "a", data: { v: 1 }, updated_at: "t1" }],
    // Trang đã đọc xong (v: 1) rồi mới có sự kiện v: 2, trước khi readAll trả về.
    onRead: async (q) => {
      if (q.eq.coll !== "seen" || fired) return;
      fired = true;
      await seenRef.handler({ eventType: "UPDATE", new: { coll: "seen", id: "a", data: { v: 2 }, updated_at: "t2" } });
    },
  });
  seenRef = r.seen;
  const db = await r.win.claude.use("db");
  const snap = await new Promise((res) => db.collection("seen").onSnapshot(res));
  assert.equal(fired, true);
  assert.deepEqual(snap.docs.find((d) => d.id === "a").data(), { v: 2 });
});
