// Ba hàm tải bản chuẩn của web/shim.js THẬT (genbidSpecStd, genbidSpecStdMeta, genbidReaderHashes) với fetch giả: mọi đường
// lỗi của /api/specstd (500 / 401 / 403, mạng đứt, JSON hỏng, mảng rỗng, tải từng phần) phải ném { message } (để màn Thông số
// rơi về đường cũ) hoặc trả đúng dữ liệu, KHÔNG trả nửa vời. Màn hình dùng fake-shim.js nên không chạm các hàm này; test này
// nạp shim.js trong `vm` với Supabase / fetch giả, không gọi mạng. `node --test web/test/shim-specstd.test.mjs`.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const SRC = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "shim.js"), "utf8");

// Nạp shim.js với `fetch` do ca đưa; trả về window sau khi các hàm đã đăng ký.
function load(fetchImpl, { token = "tok-1" } = {}) {
  const store = new Map();
  const ls = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
  const supabase = { createClient: () => ({
    auth: { getSession: async () => ({ data: { session: token === null ? null : { access_token: token, user: { email: "a@b.c" } } } }) },
    from: () => ({ select: () => ({ eq: async () => ({ data: [{ email: "a@b.c", role: "member" }] }) }) }),
    rpc: () => Promise.resolve(),
  }) };
  const win = {};
  const ctx = vm.createContext({ window: win, supabase, fetch: async (u, o) => (u === "/api/config" ? new Response(JSON.stringify({ url: "https://x.supabase.co", anonKey: "k" })) : fetchImpl(u, o)),
    localStorage: ls, sessionStorage: { getItem: () => "1", setItem() {} }, document: { readyState: "complete", addEventListener() {}, getElementById: () => null, createElement: () => ({}) },
    navigator: { userAgent: "node", storage: {} }, location: { origin: "http://x", pathname: "/" }, indexedDB: undefined, console, crypto: globalThis.crypto, TextEncoder, Response, setTimeout, clearTimeout,
    Intl, URL, URLSearchParams, JSON });
  vm.runInContext(SRC, ctx);
  return win;
}
const ok = (body, status = 200) => new Response(typeof body === "string" ? body : JSON.stringify(body), { status });
const msgOf = async (p) => { try { await p; return null; } catch (e) { return e && e.message; } };

test("genbidSpecStd: gửi token của thành viên, trang theo 1000 dòng tới khi trang cuối ngắn hơn 1000", async () => {
  const urls = [];
  const win = load(async (u, o) => {
    urls.push([u, o.headers.Authorization]);
    const from = Number(new URL(u, "http://x").searchParams.get("from"));
    return ok(Array.from({ length: from === 0 ? 1000 : 3 }, (_, i) => ({ key: `k${from + i}` })));
  });
  const rows = await win.genbidSpecStd("engine", ["cylinders", "cyl_layout"], "cylinders", true);
  assert.equal(rows.length, 1003);
  assert.equal(urls.length, 2);
  assert.equal(urls[0][0], "/api/specstd?part=engine&fields=cylinders,cyl_layout&has=cylinders&sup=1&from=0");
  assert.equal(urls[1][0], "/api/specstd?part=engine&fields=cylinders,cyl_layout&has=cylinders&sup=1&from=1000");
  assert.equal(urls[0][1], "Bearer tok-1");
});

test("genbidSpecStd: mảng rỗng là bản chuẩn rỗng hợp lệ (không phải lỗi)", async () => {
  const win = load(async () => ok([]));
  assert.deepEqual([...(await win.genbidSpecStd("engine", ["cylinders"], "cylinders"))], []);
});

test("genbidSpecStd: 500 / 502 / 401 / 403 → ném { message } có mã HTTP, không trả mảng", async () => {
  for (const status of [500, 502, 401, 403, 400]) {
    const win = load(async () => ok({ error: "x" }, status));
    assert.equal(await msgOf(win.genbidSpecStd("engine", ["cylinders"], "cylinders")), `specstd engine: HTTP ${status}`, String(status));
  }
});

test("genbidSpecStd: mạng đứt (fetch ném) → ném, không nuốt", async () => {
  const win = load(async () => { throw new TypeError("Failed to fetch"); });
  assert.equal(await msgOf(win.genbidSpecStd("engine", ["cylinders"], "cylinders")), "Failed to fetch");
});

test("genbidSpecStd: JSON hỏng (200 mà thân không phải JSON) → ném, không trả nửa vời", async () => {
  const win = load(async () => ok("<html>Bad gateway"));
  assert.notEqual(await msgOf(win.genbidSpecStd("engine", ["cylinders"], "cylinders")), null);
});

test("genbidSpecStd: tải từng phần (trang 1 đủ 1000, trang 2 lỗi) → ném, KHÔNG trả 1000 dòng đầu như bản chuẩn đủ", async () => {
  let n = 0;
  const win = load(async () => (n++ === 0 ? ok(Array.from({ length: 1000 }, (_, i) => ({ key: `k${i}` }))) : ok({ error: "x" }, 500)));
  assert.equal(await msgOf(win.genbidSpecStd("engine", ["cylinders"], "cylinders")), "specstd engine: HTTP 500");
  assert.equal(n, 2);
});

test("genbidSpecStdMeta: ?meta=1 / ?meta=head; chưa có dấu → null; lỗi HTTP / JSON hỏng → ném", async () => {
  const seen = [];
  let resp = () => ok({ state: "done" });
  const win = load(async (u, o) => { seen.push([u, o.headers.Authorization]); return resp(); });
  assert.deepEqual({ ...(await win.genbidSpecStdMeta(false)) }, { state: "done" });
  await win.genbidSpecStdMeta(true);
  assert.deepEqual(seen.map((s) => s[0]), ["/api/specstd?meta=1", "/api/specstd?meta=head"]);
  assert.equal(seen[0][1], "Bearer tok-1");
  resp = () => ok("null");
  assert.equal(await win.genbidSpecStdMeta(false), null);
  for (const status of [500, 401, 403]) { resp = () => ok({ error: "x" }, status); assert.equal(await msgOf(win.genbidSpecStdMeta(false)), `specstd meta: HTTP ${status}`); }
  resp = () => ok("<html>");
  assert.notEqual(await msgOf(win.genbidSpecStdMeta(false)), null);
  resp = () => { throw new TypeError("Failed to fetch"); };
  assert.equal(await msgOf(win.genbidSpecStdMeta(true)), "Failed to fetch");
});

test("không đăng nhập (không có phiên): token rỗng → API trả 401 → hàm ném, không trả dữ liệu", async () => {
  const auth = [];
  const win = load(async (u, o) => { auth.push(o.headers.Authorization); return ok({ error: "token" }, 401); }, { token: "" });
  assert.equal(await msgOf(win.genbidSpecStd("engine", ["cylinders"], "cylinders")), "specstd engine: HTTP 401");
  assert.equal(await msgOf(win.genbidSpecStdMeta(false)), "specstd meta: HTTP 401");
  assert.deepEqual(auth, ["Bearer ", "Bearer "]);
});

test("genbidReaderHashes: băm đúng sha256 (16 hex đầu) sau khi đổi CRLF → LF; tệp lỗi → ném; mạng đứt → ném", async () => {
  const sha = async (s) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 16);
  const opts = [];
  const win = load(async (u, o) => { opts.push([u, o.cache]); return ok("a\r\nb\r\n"); });
  assert.deepEqual({ ...(await win.genbidReaderHashes(["web/catalog.js", "web/spec-std.js"])) }, { "web/catalog.js": await sha("a\nb\n"), "web/spec-std.js": await sha("a\nb\n") });
  assert.deepEqual(opts, [["/catalog.js", "force-cache"], ["/spec-std.js", "force-cache"]]);
  const w404 = load(async () => ok("x", 404));
  assert.equal(await msgOf(w404.genbidReaderHashes(["web/catalog.js"])), "web/catalog.js: HTTP 404");
  const wNet = load(async () => { throw new TypeError("Failed to fetch"); });
  assert.equal(await msgOf(wNet.genbidReaderHashes(["web/catalog.js"])), "Failed to fetch");
});
