// ?sync=genset|part của api/specstd.js (to-may-hien-ngay, điều phối 13/12/2026): trang giữ bản chuẩn trên máy, chỉ tải doc đổi.
import { makeDb, installFetch, fresh, mkReq, call, ANON } from "./harness.mjs";
import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { syncQueryOf, syncRowOf, syncPageOf, SYNC_ROWS } from "../specstd.js";

let db, undo, rows, status;
beforeEach(() => {
  db = makeDb(); rows = []; status = 200;
  db.override = async (req) => (req.u.pathname === "/rest/v1/spec_std" ? new Response(JSON.stringify(rows), { status, headers: { "content-type": "application/json" } }) : null);
  undo = installFetch(db);
});
afterEach(() => undo());
const get = async (query, auth = "Bearer member-token") => call(await fresh("specstd.js"), mkReq({ query, headers: auth ? { authorization: auth } : {} }));
const reads = () => db.calls.filter((c) => c.path === "/rest/v1/spec_std");

test("sync: tham số sai thì 400, thiếu token 401, không đọc Supabase", async () => {
  for (const query of [{ sync: "x" }, { sync: "genset", since: "hôm qua" }, { sync: "part", skip: "-1" }, { sync: "part", skip: "1.5" }, { sync: "part", since: "2026-12-13T09:00:08.85+00:00&x=1" }])
    assert.equal((await get(query)).statusCode, 400, JSON.stringify(query));
  assert.equal((await get({ sync: "genset" }, null)).statusCode, 401);
  assert.equal(reads().length, 0);
});

test("sync genset lần đầu: mọi doc (cả gone), theo updated_at rồi id, 20 dòng một lượt; mỗi model cắt như ?part=genset&key=", async () => {
  rows = [
    { id: "genset:a", hash: "h1", updated_at: "2026-12-13T09:00:00+00:00", models: { M1: { model: "M-1", fields: { power: [{ value: { kva: 10 }, suppliers: 1, raw: "10 kVA", src: { supplierId: "a", n: 101, table: 0, row: 3, line: "x" } }] } } } },
    { id: "genset:b", hash: "gone", updated_at: "2026-12-13T09:00:00+00:00", models: null },
  ];
  const r = await get({ sync: "genset" });
  assert.equal(r.statusCode, 200);
  assert.deepEqual(r.jsonBody, { rows: [
    { id: "genset:a", hash: "h1", at: "2026-12-13T09:00:00+00:00", doc: { models: { M1: { model: "M-1", fields: { power: [{ value: { kva: 10 }, suppliers: 1, src: { n: 101, table: 0, row: 3 } }] } } } } },
    { id: "genset:b", hash: "gone", at: "2026-12-13T09:00:00+00:00", doc: null }], more: false, cursor: { since: "2026-12-13T09:00:00+00:00", skip: 2 } });
  const [c] = reads(), p = new URLSearchParams(c.search);
  assert.equal(p.get("select"), "id,hash,updated_at,models:data->models");
  assert.equal(p.get("part"), "eq.genset");
  assert.equal(p.get("hash"), null, "gone cũng trả (trang xoá)");
  assert.equal(p.get("updated_at"), null);
  assert.equal(p.get("order"), "updated_at.asc,id.asc");
  assert.equal(c.headers.Range, `0-${SYNC_ROWS.genset - 1}`);
  assert.equal(c.headers.Authorization, "Bearer member-token");
  assert.equal(c.headers.apikey, ANON);
  assert.equal(r.headers["cache-control"], "no-store");
});

test("sync part tiếp từ con trỏ: updated_at >= since, bỏ skip dòng đã nhận; doc như ?part=&key=", async () => {
  rows = [{ id: "engine:19,000MAX", part: "engine", hash: "h", updated_at: "2026-12-13T10:00:00+00:00", model: "19,000MAX", make: null, suppliers: ["a"], fields: { cylinders: [{ value: 6, suppliers: 1, raw: "6", ids: ["a"] }] } }];
  const r = await get({ sync: "part", since: "2026-12-13T09:00:00+00:00", skip: "3" });
  assert.deepEqual(r.jsonBody.rows, [{ id: "engine:19,000MAX", hash: "h", at: "2026-12-13T10:00:00+00:00", doc: { id: "engine:19,000MAX", hash: "h", part: "engine", key: "19,000MAX", model: "19,000MAX", make: null, suppliers: ["a"], fields: { cylinders: [{ value: 6, suppliers: 1 }] } } }]);
  assert.deepEqual(r.jsonBody.cursor, { since: "2026-12-13T10:00:00+00:00", skip: 1 });
  const [c] = reads(), p = new URLSearchParams(c.search);
  assert.equal(p.get("part"), "in.(engine,alternator,controller)");
  assert.equal(p.get("updated_at"), "gte.2026-12-13T09:00:00+00:00");
  assert.equal(c.headers.Range, `3-${3 + SYNC_ROWS.part - 1}`);
});

test("lượt đầy / cắt theo byte: more = true, con trỏ đếm tiếp cùng updated_at; luôn ít nhất một dòng", () => {
  const q = syncQueryOf({ sync: "genset", since: "T1", skip: "2" });
  assert.equal(q.error, "since");
  const q2 = syncQueryOf({ sync: "genset", since: "2026-12-13T09:00:00Z", skip: "2" });
  const t = "2026-12-13T09:00:00Z", big = (id, at) => ({ id, hash: "h", at, doc: { models: { X: { model: "x".repeat(400), fields: {} } } } });
  // Cùng updated_at với since: skip cộng dồn.
  let p = syncPageOf([big("genset:a", t), big("genset:b", t), big("genset:c", t)], q2, false, 1200);
  assert.deepEqual(p.rows.map((r) => r.id), ["genset:a", "genset:b"]);
  assert.equal(p.more, true);
  assert.deepEqual(p.cursor, { since: t, skip: 4 });
  // updated_at mới: skip đếm lại từ 0.
  p = syncPageOf([big("genset:a", t), big("genset:b", "2026-12-13T10:00:00Z")], q2, true, 1e9);
  assert.deepEqual(p.cursor, { since: "2026-12-13T10:00:00Z", skip: 1 });
  assert.equal(p.more, true, "PostgREST trả đủ một lượt → còn nữa");
  // Một dòng lớn hơn trần vẫn trả (không kẹt).
  p = syncPageOf([big("genset:a", t)], q2, false, 10);
  assert.equal(p.rows.length, 1);
  assert.equal(p.more, false);
  // Rỗng: giữ con trỏ.
  assert.deepEqual(syncPageOf([], q2, false), { rows: [], more: false, cursor: { since: t, skip: 2 } });
  assert.deepEqual(syncRowOf({ id: "controller:X", part: "controller", hash: "gone", updated_at: t }, "part"), { id: "controller:X", hash: "gone", at: t, doc: null });
});

test("Supabase 401 → 401, lỗi khác → 502", async () => {
  status = 401;
  assert.equal((await get({ sync: "part" })).statusCode, 401);
  status = 500;
  assert.equal((await get({ sync: "part" })).statusCode, 502);
});
