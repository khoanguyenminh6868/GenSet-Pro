// Các đường LỖI của api/specstd.js (đọc bản chuẩn / dấu phiên bản): Supabase 500 / 401 / 403, mạng đứt, thân JSON hỏng, mảng
// rỗng, người chưa đăng nhập. Màn Thông số dựa vào mã trả về (HTTP != 200 → shim ném → đường cũ), nên mã phải ổn định và
// KHÔNG lộ dữ liệu / lỗi nội bộ. Cùng khung với specstd.test.mjs.
import { makeDb, installFetch, fresh, mkReq, call, SERVICE, ANON, SB, INGEST, GH_TOKEN } from "./harness.mjs";
import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";

let db, undo, reply;
beforeEach(() => {
  db = makeDb(); reply = () => new Response("[]", { status: 200 });
  db.override = async (req) => (req.u.pathname === "/rest/v1/spec_std" ? reply(req) : null);
  undo = installFetch(db);
});
afterEach(() => undo());
const get = async (query, auth = "Bearer member-token") => call(await fresh("specstd.js"), mkReq({ query, headers: auth ? { authorization: auth } : {} }));
const ENGINE = { part: "engine", fields: "cylinders" };
const QUERIES = { "bản chuẩn": ENGINE, "dấu đầy đủ": { meta: "1" }, "dấu phần đầu": { meta: "head" } };

test("Supabase 500 / 502 / 503 / 403 → 502 (kèm mã Supabase), 401 → 401; mọi đường (nhóm, dấu, dấu phần đầu)", async () => {
  for (const [name, q] of Object.entries(QUERIES)) {
    for (const [sb, want] of [[500, 502], [502, 502], [503, 502], [403, 502], [404, 502], [401, 401]]) {
      reply = () => new Response(JSON.stringify({ message: "x" }), { status: sb });
      const r = await get(q);
      assert.equal(r.statusCode, want, `${name} ← ${sb}`);
      assert.equal(r.jsonBody.error, `read ${sb}`, `${name} ← ${sb}`);
      assert.equal(r.headers["cache-control"], undefined, "lỗi không đặt Cache-Control: no-store như dữ liệu (không có dữ liệu để giữ)");
    }
  }
});

test("Mạng tới Supabase đứt (fetch ném) → 502 { error: 'read …' }, không ném ra ngoài handler", async () => {
  for (const [name, q] of Object.entries(QUERIES)) {
    reply = () => { throw new TypeError("fetch failed"); };
    const r = await get(q);
    assert.equal(r.statusCode, 502, name);
    assert.match(r.jsonBody.error, /^read fetch failed/, name);
  }
});

test("Thân 200 mà không phải JSON / không phải mảng → 502 'read body' (không trả 200 rỗng như bản chuẩn trống)", async () => {
  for (const [name, q] of Object.entries(QUERIES)) {
    for (const body of ["<html>Bad gateway</html>", "", '{"message":"x"}', "null", '"s"']) {
      reply = () => new Response(body, { status: 200 });
      const r = await get(q);
      assert.equal(r.statusCode, 502, `${name}: ${JSON.stringify(body)}`);
      assert.equal(r.jsonBody.error, "read body", name);
    }
  }
});

test("Mảng rỗng: nhóm → 200 []; dấu → 200 null (chưa có dấu), không phải lỗi", async () => {
  reply = () => new Response("[]", { status: 200 });
  let r = await get(ENGINE);
  assert.equal(r.statusCode, 200); assert.deepEqual(r.jsonBody, []);
  for (const m of ["1", "head"]) { r = await get({ meta: m }); assert.equal(r.statusCode, 200, m); assert.equal(r.jsonBody, null, m); }
});

test("Dòng dấu có data = null hoặc thiếu trường → null / null-trường, không ném", async () => {
  reply = () => new Response(JSON.stringify([{ data: null }]), { status: 200 });
  assert.equal((await get({ meta: "1" })).jsonBody, null);
  reply = () => new Response(JSON.stringify([{}]), { status: 200 });
  assert.deepEqual((await get({ meta: "head" })).jsonBody, { state: null, at: null, commit: null });
});

test("Người chưa đăng nhập / token sai dạng: 401 'token' TRƯỚC khi gọi Supabase (mọi đường); token có dạng Bearer thì chuyển cho Supabase quyết", async () => {
  for (const [name, q] of Object.entries(QUERIES)) {
    for (const auth of [null, "", "Bearer", "Bearer ", "Basic abc", "token-khong-co-bearer"]) {
      const r = await get(q, auth);
      assert.equal(r.statusCode, 401, `${name}: ${JSON.stringify(auth)}`);
      assert.equal(r.jsonBody.error, "token");
    }
  }
  assert.equal(db.calls.filter((c) => c.path === "/rest/v1/spec_std").length, 0, "không đọc Supabase khi thiếu token");
  // Token hết hạn: Supabase (PostgREST) trả 401 → 401 cho trang; RLS chặn người ngoài thì ra mảng rỗng (không lộ bản chuẩn).
  reply = () => new Response(JSON.stringify({ code: "PGRST301", message: "JWT expired" }), { status: 401 });
  assert.equal((await get(ENGINE, "Bearer het-han")).statusCode, 401);
  reply = () => new Response("[]", { status: 200 });
  assert.deepEqual((await get(ENGINE, "Bearer khong-la-thanh-vien")).jsonBody, []);
});

test("Lỗi 502 / 401 không lộ khoá, token, URL Supabase hay thân lỗi của Supabase trong thân trả về", async () => {
  // Khoá giả đã cấp cho handler (harness.mjs) + token của người gọi + thân lỗi Supabase cố ý chứa chúng: trả về chỉ có `read <mã>`.
  const secrets = [SERVICE, ANON, SB, "testref.supabase.co", INGEST, GH_TOKEN, "member-token"];
  const leaky = JSON.stringify({ message: `apikey ${ANON} service ${SERVICE} url ${SB} token member-token` });
  for (const [name, q] of Object.entries(QUERIES)) {
    for (const sbStatus of [500, 401, 403]) {
      reply = () => new Response(leaky, { status: sbStatus });
      const r = await get(q);
      const s = JSON.stringify(r.jsonBody) + JSON.stringify(r.headers);
      for (const k of secrets) assert.ok(!s.includes(k), `${name} ← ${sbStatus}: lộ ${k}`);
    }
    reply = () => new Response(leaky, { status: 200 }); // thân 200 không phải mảng
    const r200 = await get(q);
    const s200 = JSON.stringify(r200.jsonBody) + JSON.stringify(r200.headers);
    for (const k of secrets) assert.ok(!s200.includes(k), `${name} ← 200 hỏng: lộ ${k}`);
  }
});

// Đường của bot: api/requests.js ?kind=specstd-meta (token ingest, khoá dịch vụ). Bot coi 502 là "không đọc được dấu", khác
// null ("chưa có dấu"): lỗi KHÔNG được biến thành null.
test("kind=specstd-meta (bot): Supabase 500 / 401 / mạng đứt / thân hỏng → 502 (không thành null = chưa có dấu); sai token → 401 không đọc", async () => {
  const { INGEST } = await import("./harness.mjs");
  const h = await fresh("requests.js");
  const bot = (q, token = INGEST) => call(h, mkReq({ query: q, token }));
  for (const sb of [500, 401, 403, 503]) {
    reply = () => new Response("{}", { status: sb });
    for (const q of [{ kind: "specstd-meta" }, { kind: "specstd-meta", head: "1" }]) { const r = await bot(q); assert.equal(r.statusCode, 502, `${sb}`); assert.equal(r.jsonBody.error, `read ${sb}`); }
  }
  reply = () => { throw new TypeError("fetch failed"); };
  assert.equal((await bot({ kind: "specstd-meta" })).statusCode, 502);
  for (const body of ["<html>", "", "null"]) { reply = () => new Response(body, { status: 200 }); assert.equal((await bot({ kind: "specstd-meta" })).statusCode, 502, JSON.stringify(body)); }
  const n = db.calls.length;
  assert.equal((await bot({ kind: "specstd-meta" }, INGEST.replace(/.$/, "x"))).statusCode, 401);
  assert.equal(db.calls.length, n);
});
