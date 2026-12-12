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
function load(fetchImpl, { token = "tok-1", scripts = ["/catalog.js", "/spec-std.js"] } = {}) {
  const store = new Map();
  const ls = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
  const supabase = { createClient: () => ({
    auth: { getSession: async () => ({ data: { session: token === null ? null : { access_token: token, user: { email: "a@b.c" } } } }) },
    from: () => ({ select: () => ({ eq: async () => ({ data: [{ email: "a@b.c", role: "member" }] }) }) }),
    rpc: () => Promise.resolve(),
  }) };
  const win = {};
  const ctx = vm.createContext({ window: win, supabase, fetch: async (u, o) => (u === "/api/config" ? new Response(JSON.stringify({ url: "https://x.supabase.co", anonKey: "k" })) : fetchImpl(u, o)),
    localStorage: ls, sessionStorage: { getItem: () => "1", setItem() {} }, document: { readyState: "complete", addEventListener() {}, getElementById: () => null, createElement: () => ({}), querySelectorAll: () => scripts.map((p) => ({ src: `http://x${p}` })) },
    navigator: { userAgent: "node", storage: {} }, location: { origin: "http://x", href: "http://x/", pathname: "/" }, indexedDB: undefined, console, crypto: globalThis.crypto, TextEncoder, Response, setTimeout, clearTimeout, AbortController,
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
  // 12/12/2026: trang không có <script> cho spec-norm.js nên force-cache trả mãi bản của lần mở đầu → phải hỏi lại máy chủ.
  opts.length = 0;
  await win.genbidReaderHashes(["web/catalog.js", "web/spec-norm.js"]);
  assert.deepEqual(opts, [["/catalog.js", "force-cache"], ["/spec-norm.js", "no-cache"]]);
  const w404 = load(async () => ok("x", 404));
  assert.equal(await msgOf(w404.genbidReaderHashes(["web/catalog.js"])), "web/catalog.js: HTTP 404");
  const wNet = load(async () => { throw new TypeError("Failed to fetch"); });
  assert.equal(await msgOf(wNet.genbidReaderHashes(["web/catalog.js"])), "Failed to fetch");
});

// ---------- hạn chờ MỖI yêu cầu (GENBID_SPECSTD_TIMEOUT_MS; test rút ngắn) ----------
const never = () => new Promise(() => {}); // fetch không bao giờ trả (cũng không nghe signal)
const later = (ms, make) => new Promise((res) => setTimeout(() => res(make()), ms));
const errOf = async (p) => { try { await p; return null; } catch (e) { return e; } };

test("hạn mặc định là 30 giây (hằng window.GENBID_SPECSTD_TIMEOUT_MS)", () => {
  assert.equal(load(never).GENBID_SPECSTD_TIMEOUT_MS, 30000);
});

test("genbidSpecStd: fetch không bao giờ trả → ném { timeout: true } sau hạn, không treo mãi", async () => {
  const win = load(never);
  win.GENBID_SPECSTD_TIMEOUT_MS = 60;
  const t0 = Date.now();
  const e = await errOf(win.genbidSpecStd("engine", ["cylinders"], "cylinders"));
  assert.equal(e?.timeout, true);
  assert.match(e.message, /^specstd engine: quá 0\.06 giây$/);
  assert.ok(Date.now() - t0 < 2000);
});

test("genbidSpecStd: hạn là của TỪNG yêu cầu, không của cả lượt tải (hai trang, mỗi trang dưới hạn, tổng trên hạn → vẫn xong)", async () => {
  let n = 0;
  const win = load(() => later(120, () => (n++ === 0 ? ok(Array.from({ length: 1000 }, (_, i) => ({ key: `k${i}` }))) : ok([{ key: "last" }]))));
  win.GENBID_SPECSTD_TIMEOUT_MS = 200;
  const t0 = Date.now();
  const rows = await win.genbidSpecStd("engine", ["cylinders"], "cylinders");
  assert.equal(rows.length, 1001);
  assert.ok(Date.now() - t0 > 200, "tổng thời gian vượt hạn mà không lỗi");
});

test("genbidSpecStd: trang 2 treo → ném timeout, KHÔNG trả 1000 dòng đầu", async () => {
  let n = 0;
  const win = load(() => (n++ === 0 ? Promise.resolve(ok(Array.from({ length: 1000 }, (_, i) => ({ key: `k${i}` })))) : never()));
  win.GENBID_SPECSTD_TIMEOUT_MS = 60;
  assert.equal((await errOf(win.genbidSpecStd("engine", ["cylinders"], "cylinders")))?.timeout, true);
  assert.equal(n, 2);
});

test("genbidSpecStd: thân phản hồi treo (đã có đầu phản hồi, r.json() không xong) cũng quá hạn", async () => {
  const hungBody = { ok: true, status: 200, json: never };
  const win = load(async () => hungBody);
  win.GENBID_SPECSTD_TIMEOUT_MS = 60;
  assert.equal((await errOf(win.genbidSpecStd("engine", ["cylinders"], "cylinders")))?.timeout, true);
});

test("genbidSpecStdMeta: fetch không bao giờ trả (cả ?meta=1 lẫn ?meta=head) → ném timeout", async () => {
  const win = load(never);
  win.GENBID_SPECSTD_TIMEOUT_MS = 60;
  for (const head of [false, true]) {
    const e = await errOf(win.genbidSpecStdMeta(head));
    assert.equal(e?.timeout, true, String(head));
    assert.match(e.message, /^specstd meta: quá /);
  }
});

test("genbidReaderHashes: tệp thứ hai treo → ném timeout (hạn theo từng tệp)", async () => {
  let n = 0;
  const win = load(() => (n++ === 0 ? Promise.resolve(ok("a")) : never()));
  win.GENBID_SPECSTD_TIMEOUT_MS = 60;
  const e = await errOf(win.genbidReaderHashes(["web/catalog.js", "web/spec-std.js"]));
  assert.equal(e?.timeout, true);
  assert.match(e.message, /^web\/spec-std\.js: quá /);
});

test("lỗi HTTP mang `status` (trang in mã), lỗi mạng không có; không lỗi nào là timeout", async () => {
  const w5 = load(async () => ok({ error: "x" }, 502));
  const e5 = await errOf(w5.genbidSpecStd("engine", ["cylinders"], "cylinders"));
  assert.equal(e5.status, 502); assert.equal(e5.timeout, undefined);
  assert.equal((await errOf(w5.genbidSpecStdMeta(false))).status, 502);
  assert.equal((await errOf(w5.genbidReaderHashes(["web/catalog.js"]))).status, 502);
  const wNet = load(async () => { throw new TypeError("Failed to fetch"); });
  const eNet = await errOf(wNet.genbidSpecStd("engine", ["cylinders"], "cylinders"));
  assert.equal(eNet.status, undefined); assert.equal(eNet.timeout, undefined);
});

test("genbidSpecStdGenset (tab Tổ máy): một model của một NCC, token thành viên, mã hoá khoá; lỗi HTTP ném có status; quá hạn ném timeout", async () => {
  const urls = [];
  let win = load(async (u, o) => { urls.push([u, o.headers.Authorization]); return ok({ id: "genset:a-b", key: "X/1", fields: {} }); });
  assert.deepEqual({ ...(await win.genbidSpecStdGenset("a-b", "X/1")) }, { id: "genset:a-b", key: "X/1", fields: {} });
  assert.deepEqual(urls, [["/api/specstd?part=genset&sid=a-b&key=X%2F1", "Bearer tok-1"]]);
  win = load(async () => ok("null"));
  assert.equal(await win.genbidSpecStdGenset("a", "b"), null);
  win = load(async () => ok({ error: "x" }, 502));
  let err = null; try { await win.genbidSpecStdGenset("a", "b"); } catch (e) { err = e; }
  assert.equal(err.status, 502);
  win = load(() => later(150, () => ok({})));
  win.GENBID_SPECSTD_TIMEOUT_MS = 30;
  err = null; try { await win.genbidSpecStdGenset("a", "b"); } catch (e) { err = e; }
  assert.equal(err.timeout, true);
});

test("hạn chỉ áp cho ba hàm bản chuẩn: genbidApi / genbidFetch không đặt hạn (không đụng đường tải khác)", async () => {
  const win = load(() => later(150, () => ok({ ok: 1 })));
  win.GENBID_SPECSTD_TIMEOUT_MS = 30;
  assert.deepEqual({ ...(await win.genbidApi("/api/x", {})) }, { ok: 1 });
});
