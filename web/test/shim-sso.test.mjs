// Đăng nhập một lần với admin.247power.store (khối `sso` của web/shim.js THẬT): nạp shim.js trong `vm`, không gọi mạng.
// `node --test web/test/shim-sso.test.mjs`.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const SRC = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "shim.js"), "utf8");
const tick = () => new Promise((r) => setTimeout(r, 20));

async function open({ signedIn = false, member = true, cookie = "", hash = "", session = {}, host = "bidding.247power.store", lateBody = false } = {}) {
  const seen = { oauth: [], gates: [], urls: [], reloads: 0, wipes: 0, cookies: [] };
  const storage = (init) => {
    const m = new Map(Object.entries(init));
    return { m, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
  };
  const ss = storage(session), clicks = {};
  const query = { select: () => query, eq: () => query, then: (a, b) => Promise.resolve({ data: member ? [{ email: "a@b.c", role: "member" }] : [] }).then(a, b) };
  const win = {};
  const body = { appendChild: (e) => seen.gates.push(e.innerHTML) };
  const onLoaded = [];
  const document = { readyState: lateBody ? "loading" : "complete", addEventListener: (_, fn) => onLoaded.push(fn), getElementById: () => null,
    get cookie() { return cookie; }, set cookie(v) { seen.cookies.push(v); },
    createElement: () => ({ innerHTML: "", querySelector: (q) => ({ textContent: "", addEventListener: (_, fn) => { clicks[q] = fn; } }) }),
    body: lateBody ? null : body };
  const ctx = vm.createContext({ window: win,
    supabase: { createClient: () => ({ from: () => query, rpc: () => Promise.resolve(), auth: {
      getSession: async () => ({ data: { session: signedIn ? { access_token: "t", user: { email: "a@b.c" } } : null } }),
      signInWithOAuth: async (o) => { seen.oauth.push(o); return { error: null }; }, signOut: async () => {},
    } }) },
    fetch: async () => new Response(JSON.stringify({ url: "https://x.supabase.co", anonKey: "k" })),
    localStorage: storage({}), sessionStorage: ss, document,
    history: { replaceState: (a, b, u) => seen.urls.push(u) },
    navigator: { userAgent: "node", storage: {} },
    location: { origin: "https://" + host, hostname: host, pathname: "/", hash, reload() { seen.reloads++; } },
    indexedDB: { open() { throw new Error("không có IndexedDB"); }, deleteDatabase: () => { seen.wipes++; } },
    console, crypto: globalThis.crypto, TextEncoder, Response, setTimeout, clearTimeout, AbortController, Intl, URL, URLSearchParams, JSON });
  vm.runInContext(SRC, ctx);
  await tick();
  const bodyReady = async () => { document.body = body; document.readyState = "interactive"; onLoaded.forEach((fn) => fn()); await tick(); };
  return { seen, win, clicks, ss: ss.m, bodyReady };
}

test("kiểm phiên xong trước khi trang có <body> → chờ rồi vẫn hiện nút đăng nhập (không để trang trống)", async () => {
  const { seen, bodyReady } = await open({ lateBody: true, session: { gbSsoAt: Date.now() } });
  assert.equal(seen.gates.length, 0);
  await bodyReady();
  assert.match(seen.gates[0], /Đăng nhập bằng Google/);
});

test("chưa đăng nhập → hỏi Google ngầm, kèm email gợi ý; không hiện nút, không xoá bản trên máy", async () => {
  const { seen } = await open({ cookie: "x=1; tq_google=a%40b.c", hash: "#goi/IB1" });
  assert.equal(seen.oauth.length, 1);
  assert.deepEqual({ ...seen.oauth[0].options.queryParams }, { prompt: "none", login_hint: "a@b.c" });
  assert.equal(seen.oauth[0].options.redirectTo, "https://bidding.247power.store/");
  assert.deepEqual([seen.gates.length, seen.wipes], [0, 0]);
});

test("Google không xác nhận được → hiện nút, không hỏi lại thành vòng, địa chỉ trả về link đã mở", async () => {
  const { seen } = await open({ hash: "#error=interaction_required", session: { gbSsoAt: Date.now(), gbSsoHash: "#goi/IB1" } });
  assert.equal(seen.oauth.length, 0);
  assert.match(seen.gates[0], /Đăng nhập bằng Google/);
  assert.deepEqual(seen.urls, ["/#goi/IB1"]);
  assert.equal(seen.reloads, 0);
});

test("Google xác nhận → tải lại đúng link đã mở; không có link thì vào luôn", async () => {
  const a = await open({ signedIn: true, session: { gbSsoAt: Date.now(), gbSsoHash: "#goi/IB1" } });
  assert.deepEqual([a.seen.urls, a.seen.reloads], [["/#goi/IB1"], 1]);
  assert.equal(a.ss.has("gbSsoHash"), false);
  const b = await open({ signedIn: true, session: { gbSsoAt: Date.now(), gbSsoHash: "#" } });
  assert.equal(b.seen.reloads, 0);
  assert.equal(b.win.genbidEmail, "a@b.c");
});

test("thành viên vào được → ghi email gợi ý cho trang admin; không phải thành viên hoặc tên miền khác thì không ghi", async () => {
  const ok = await open({ signedIn: true });
  assert.equal(ok.seen.cookies.length, 1);
  assert.match(ok.seen.cookies[0], /^tq_google=a%40b\.c; Domain=247power\.store; .*Secure; SameSite=Lax$/);
  assert.equal((await open({ signedIn: true, member: false })).seen.cookies.length, 0);
  assert.equal((await open({ signedIn: true, host: "genset-pro-web.vercel.app" })).seen.cookies.length, 0);
  assert.equal((await open({ signedIn: true, host: "x247power.store" })).seen.cookies.length, 0);
});

test("bấm Đăng xuất → lượt tải sau không tự đăng nhập lại", async () => {
  const { clicks, ss } = await open({ signedIn: true, member: false });
  await clicks["#gOut"]();
  const next = await open({ session: Object.fromEntries(ss) });
  assert.equal(next.seen.oauth.length, 0);
  assert.match(next.seen.gates[0], /Đăng nhập bằng Google/);
});
