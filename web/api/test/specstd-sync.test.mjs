// ?sync=part của api/specstd.js (to-may-hien-ngay; sửa soát #1633): trang giữ doc bộ phận trên máy, chỉ tải doc đổi.
// Con trỏ keyset (updated_at, id); doc tổ máy KHÔNG đồng bộ (tải từng model khi mở).
import { makeDb, installFetch, fresh, mkReq, call, ANON } from "./harness.mjs";
import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { syncQueryOf, syncRowOf, syncPageOf, pgQuote, SYNC_ROWS } from "../specstd.js";

let db, undo, rows, status;
beforeEach(() => {
  db = makeDb(); rows = []; status = 200;
  db.override = async (req) => (req.u.pathname === "/rest/v1/spec_std" ? new Response(JSON.stringify(rows), { status, headers: { "content-type": "application/json" } }) : null);
  undo = installFetch(db);
});
afterEach(() => undo());
const get = async (query, auth = "Bearer member-token") => call(await fresh("specstd.js"), mkReq({ query, headers: auth ? { authorization: auth } : {} }));
const reads = () => db.calls.filter((c) => c.path === "/rest/v1/spec_std");
const T1 = "2026-12-13T09:00:00.123456+00:00", T2 = "2026-12-13T10:00:00.5+00:00";

test("sync: tham số sai thì 400 (cả genset: doc tổ máy không đồng bộ), thiếu token 401, không đọc Supabase", async () => {
  for (const query of [{ sync: "x" }, { sync: "genset" }, { sync: "part", since: "hôm qua" }, { sync: "part", after: "engine:A" }, { sync: "part", since: T1, after: "a\u0001" }, { sync: "part", since: "2026-12-13T09:00:08.85+00:00&x=1" }])
    assert.equal((await get(query)).statusCode, 400, JSON.stringify(query));
  assert.equal((await get({ sync: "part" }, null)).statusCode, 401);
  assert.equal(reads().length, 0);
});

test("sync lần đầu: mọi doc bộ phận (cả gone), theo updated_at rồi id; doc như ?part=&key=; con trỏ = (updated_at, id) dòng cuối", async () => {
  rows = [
    { id: "engine:19,000MAX", part: "engine", hash: "h", updated_at: T1, model: "19,000MAX", make: null, suppliers: ["a"], fields: { cylinders: [{ value: 6, suppliers: 1, raw: "6", ids: ["a"] }] } },
    { id: "controller:X", part: "controller", hash: "gone", updated_at: T1 },
  ];
  const r = await get({ sync: "part" });
  assert.equal(r.statusCode, 200);
  assert.deepEqual(r.jsonBody, { rows: [
    { id: "engine:19,000MAX", hash: "h", at: T1, doc: { id: "engine:19,000MAX", hash: "h", part: "engine", key: "19,000MAX", model: "19,000MAX", make: null, suppliers: ["a"], fields: { cylinders: [{ value: 6, suppliers: 1, ids: ["a"] }] } } }, // doc động cơ giữ ids (man-dong-co-3)
    { id: "controller:X", hash: "gone", at: T1, doc: null }], more: false, cursor: { since: T1, after: "controller:X" } });
  const [c] = reads(), p = new URLSearchParams(c.search);
  assert.equal(p.get("part"), "in.(engine,alternator,controller)");
  assert.equal(p.get("hash"), null, "gone cũng trả (trang xoá)");
  assert.equal(p.get("or"), null);
  assert.equal(p.get("order"), "updated_at.asc,id.asc");
  assert.equal(c.headers.Range, `0-${SYNC_ROWS.part - 1}`);
  assert.equal(c.headers.Authorization, "Bearer member-token");
  assert.equal(c.headers.apikey, ANON);
  assert.equal(r.headers["cache-control"], "no-store");
});

test("sync tiếp: keyset (updated_at > since) hoặc (= since và id > after), id trích ngoặc kép (dấu phẩy, ngoặc kép, gạch chéo ngược)", async () => {
  await get({ sync: "part", since: T1, after: 'engine:19,000"MAX\\' });
  const p = new URLSearchParams(reads()[0].search);
  assert.equal(p.get("or"), `(updated_at.gt."${T1}",and(updated_at.eq."${T1}",id.gt."engine:19,000\\"MAX\\\\"))`);
  assert.equal(p.get("updated_at"), null);
  assert.equal(reads()[0].headers.Range, `0-${SYNC_ROWS.part - 1}`, "không bỏ dòng theo số đếm");
  assert.equal(pgQuote("a,b"), '"a,b"');
});

// Mô phỏng DB thật (mỗi doc MỘT dòng, ghi lại thì dời sang updated_at mới) + đúng luật keyset của syncQueryOf: chạy hai lần đồng bộ.
// Đây là ca soát #1633 lỗi 1 (doc đổi khi đang nằm trong nhóm updated_at cuối của con trỏ cũ).
function dbSync(table, cursor, n) {
  const sorted = [...table.values()].sort((a, b) => (a.updated_at < b.updated_at ? -1 : a.updated_at > b.updated_at ? 1 : a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const left = !cursor ? sorted : sorted.filter((x) => x.updated_at > cursor.since || (x.updated_at === cursor.since && x.id > cursor.after));
  const page = left.slice(0, n);
  return syncPageOf(page.map((x) => syncRowOf(x)), { since: cursor?.since ?? null, after: cursor?.after ?? null }, page.length >= n);
}
function runSync(table, store, cursor, n) {
  for (;;) {
    const p = dbSync(table, cursor, n);
    for (const r of p.rows) if (r.doc) store.set(r.id, r.hash); else store.delete(r.id);
    cursor = p.cursor || cursor;
    if (!p.more) return cursor;
  }
}
test("soát #1633 lỗi 1: doc đổi ở nhóm updated_at CUỐI (và đầu, giữa) của con trỏ cũ vẫn được tải; gone rời kho", () => {
  for (const pos of [0, 2, 4]) for (const n of [2, 3, 10]) {
    const table = new Map(["a", "b", "c", "d", "e"].map((k, i) => [`engine:${k}`, { id: `engine:${k}`, part: "engine", hash: "h1", updated_at: i < 3 ? T1 : "2026-12-13T09:30:00+00:00", fields: {} }]));
    const store = new Map();
    let cur = runSync(table, store, null, n);
    assert.equal(store.size, 5);
    const id = [...table.keys()][pos];
    table.set(id, { ...table.get(id), hash: "h2", updated_at: T2 });
    cur = runSync(table, store, cur, n);
    assert.equal(store.get(id), "h2", `vị trí ${pos}, lượt ${n} dòng`);
    assert.deepEqual([...store.values()].filter((h) => h === "h2").length, 1);
    // Lần nữa không đổi gì: không tải lại gì ngoài con trỏ.
    assert.equal(dbSync(table, cur, n).rows.length, 0);
    table.set("engine:a", { ...table.get("engine:a"), hash: "gone", updated_at: "2026-12-13T11:00:00+00:00" });
    runSync(table, store, cur, n);
    assert.equal(store.has("engine:a"), false);
  }
});

test("cắt theo byte: luôn ít nhất một dòng, more khi còn", () => {
  const big = (id) => ({ id, hash: "h", at: T1, doc: { model: "x".repeat(400) } });
  let p = syncPageOf([big("engine:a"), big("engine:b"), big("engine:c")], { since: null, after: null }, false, 800);
  assert.deepEqual(p.rows.map((r) => r.id), ["engine:a"]);
  assert.equal(p.more, true);
  assert.deepEqual(p.cursor, { since: T1, after: "engine:a" });
  p = syncPageOf([big("engine:a")], { since: null, after: null }, false, 10);
  assert.equal(p.rows.length, 1);
  assert.deepEqual(syncPageOf([], { since: T1, after: "engine:z" }, false), { rows: [], more: false, cursor: { since: T1, after: "engine:z" } });
});

test("Supabase 401 / 403 giữ mã (trang xoá kho), lỗi khác 502", async () => {
  status = 401;
  assert.equal((await get({ sync: "part" })).statusCode, 401);
  status = 403;
  assert.equal((await get({ sync: "part" })).statusCode, 403);
  status = 500;
  assert.equal((await get({ sync: "part" })).statusCode, 502);
});
