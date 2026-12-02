// Dấu phiên bản chung của bản chuẩn (Q1 bước 5, buoc-5-q1): sinh dấu (spec-stamp.mjs), luật so chung (web/spec-std.js
// stampCheck) và phần thuần phía bot (stamp-gate.mjs). Supabase giả qua `fetch`, không gọi mạng.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { stampOf, knownOf, writingOf, webSuppliers, run, recHash, stable, gitRecords, metaRow, META_ID } from "./spec-stamp.mjs";
import { READERS, readersOf, textHash, gateOf, noteOf, waitGate, WAIT_MS, RETRY_MS, STUCK_MS, stuckOf } from "./stamp-gate.mjs";
import { planOf } from "./spec-standard.mjs";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const S = globalThis.GenbidSpecStd;
const T1 = "2026-11-30T10:00:00.123456+00:00", T2 = "2026-11-30T11:00:00+00:00";

test("READERS có web/spec-std.js (lưu ý #1279) và nằm trọn trong `paths` của workflow supplier-publish.yml", () => {
  assert.ok(READERS.includes("web/spec-std.js"));
  const yml = fs.readFileSync(path.join(ROOT, ".github", "workflows", "supplier-publish.yml"), "utf8");
  for (const f of READERS) assert.ok(yml.includes(`'${f}'`), `thiếu ${f} trong paths`);
  assert.deepEqual(S.WEB_READERS, READERS.filter((f) => f.startsWith("web/")));
  // Bước bắt đầu đứng trước Publish, bước done sau Spec standard.
  const at = (s) => yml.indexOf(`- name: ${s}\n`);
  assert.ok(at("Spec stamp (bắt đầu)") < at("Publish") && at("Spec standard") < at("Spec stamp") && at("Spec stamp") < at("Spec value gate"));
});

test("textHash bỏ CR: checkout Windows (CRLF) và Linux ra cùng số; readersOf đủ mọi tệp, tệp thiếu = missing", () => {
  assert.equal(textHash("a\r\nb\r\n"), textHash("a\nb\n"));
  assert.notEqual(textHash("a\nb"), textHash("a\nc"));
  const r = readersOf(ROOT);
  assert.deepEqual(Object.keys(r), READERS);
  assert.ok(Object.values(r).every((h) => /^[0-9a-f]{16}$/.test(h)));
  assert.equal(readersOf(ROOT, ["khong/co.js"])["khong/co.js"], "missing");
});

test("stampOf: NCC web y git → suppliers; khác git / chưa có ở git → ahead; git chưa lên web → notOnWeb", () => {
  const git = new Map([["a", "ha"], ["b", "hb"], ["d", "hd"]]);
  const web = [{ id: "c", u: T1, h: "hc" }, { id: "b", u: T2, h: "hX" }, { id: "a", u: T1, h: "ha" }];
  const s = stampOf({ commit: "c0", readers: { "web/catalog.js": "1" }, git, web, at: "now" });
  assert.equal(s.state, "done");
  assert.deepEqual(s.suppliers, { a: { u: T1, h: "ha" } });
  assert.deepEqual(s.ahead, [{ id: "b", u: T2, h: "hX", why: "khác git" }, { id: "c", u: T1, h: "hc", why: "chưa có ở git" }]);
  assert.deepEqual(s.notOnWeb, ["d"]);
});

test("recHash theo nội dung, không theo thứ tự khoá (jsonb đổi thứ tự khoá); gitRecords bỏ incomplete", () => {
  assert.equal(recHash({ a: 1, b: { c: [1, 2], d: "x" } }), recHash({ b: { d: "x", c: [1, 2] }, a: 1 }));
  assert.notEqual(recHash({ a: [1, 2] }), recHash({ a: [2, 1] }));
  assert.equal(stable({ b: 1, a: 2 }), '{"a":2,"b":1}');
  const g = gitRecords(path.join(ROOT, "suppliers", "cn"));
  assert.ok(g.size > 100);
  const one = JSON.parse(fs.readFileSync(path.join(ROOT, "suppliers", "cn", fs.readdirSync(path.join(ROOT, "suppliers", "cn")).find((f) => f.endsWith(".json"))), "utf8"));
  assert.equal(g.get(one.id), recHash(one));
});

test("writingOf giữ bộ đệm của dấu cũ; knownOf lấy u / h từ suppliers và ahead", () => {
  const prev = { v: 1, state: "done", suppliers: { a: { u: T1, h: "ha" } }, ahead: [{ id: "b", u: T2, h: "hb", why: "khác git" }] };
  const w = writingOf(prev, "t");
  assert.equal(w.state, "writing");
  assert.deepEqual(w.suppliers, prev.suppliers);
  assert.equal(writingOf(null, "t").state, "writing");
  assert.deepEqual([...knownOf(prev).keys()], ["a", "b"]);
});

// Supabase giả: docs (supplier) + spec_std (meta:current). Ghi lại mọi lần gọi.
function fakeSb({ docs, meta = null }) {
  const calls = [], writes = [];
  const f = async (url, init = {}) => {
    const u = new URL(url);
    calls.push({ path: u.pathname, search: decodeURIComponent(u.search), method: init.method || "GET", headers: init.headers });
    if (u.pathname === "/rest/v1/spec_std" && init.method === "POST") { writes.push(JSON.parse(init.body)); return new Response("", { status: 201 }); }
    if (u.pathname === "/rest/v1/spec_std") return Response.json(meta ? [{ data: meta }] : []);
    if (u.pathname === "/rest/v1/docs") {
      const sel = u.searchParams.get("select");
      const ids = u.searchParams.get("id");
      let rows = docs;
      // in.("a","b\"c"): chuỗi trong ngoặc kép, "\" thoát ký tự kế (cách PostgREST đọc).
      if (ids) { const want = new Set([...ids.matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((m) => m[1].replace(/\\(.)/g, "$1"))); rows = docs.filter((d) => want.has(d.id)); }
      return Response.json(rows.map((d) => (sel === "id,updated_at" ? { id: d.id, updated_at: d.updated_at } : d)));
    }
    return new Response("không có", { status: 404 });
  };
  return { f, calls, writes };
}
const ENV = { SUPABASE_URL: "https://sb.test", SUPABASE_SERVICE_ROLE_KEY: "service" };

test("webSuppliers: chỉ tải data của NCC có updated_at khác dấu cũ (egress); id có ký tự lạ được trích", async () => {
  const docs = [{ id: "a", updated_at: T1, data: { id: "a", x: 1 } }, { id: "b,\"q", updated_at: T2, data: { id: "b,\"q", x: 2 } }];
  const sb = fakeSb({ docs });
  const prev = { suppliers: { a: { u: "2026-11-30T10:00:00.123+00:00", h: "cu" } } }; // cùng thời điểm, khác cách viết µs
  const r = await webSuppliers(ENV.SUPABASE_URL, {}, prev, { fetch: sb.f });
  assert.equal(r.fetched, 1);
  assert.deepEqual(r.web.find((w) => w.id === "a"), { id: "a", u: T1, h: "cu" });
  assert.deepEqual(r.web.find((w) => w.id === "b,\"q"), { id: "b,\"q", u: T2, h: recHash(docs[1].data) });
  assert.equal(sb.calls.filter((c) => c.search.includes("data")).length, 1);
});

test("run begin / done: chỉ ghi khi SPEC_STD_PUBLISH=1; begin giữ dấu cũ ở 'writing'; done ghi dấu đủ, part meta, id meta:current", async () => {
  const rec = { id: "a", x: 1 };
  const docs = [{ id: "a", updated_at: T1, data: rec }, { id: "z", updated_at: T2, data: { id: "z" } }];
  const prev = { v: 1, state: "done", suppliers: {}, ahead: [] };
  const log = () => {};
  let sb = fakeSb({ docs, meta: prev });
  await run("begin", { env: ENV, fetch: sb.f, log });
  assert.equal(sb.writes.length, 0, "chưa bật SPEC_STD_PUBLISH");
  await run("begin", { env: { ...ENV, SPEC_STD_PUBLISH: "1" }, fetch: sb.f, log, dry: true });
  assert.equal(sb.writes.length, 0, "--dry");
  await run("begin", { env: { ...ENV, SPEC_STD_PUBLISH: "1" }, fetch: sb.f, log, now: () => "t1" });
  assert.equal(sb.writes[0][0].id, META_ID);
  assert.equal(sb.writes[0][0].part, "meta");
  assert.equal(sb.writes[0][0].data.state, "writing");
  sb = fakeSb({ docs, meta: prev });
  const out = await run("done", { env: { ...ENV, SPEC_STD_PUBLISH: "1" }, fetch: sb.f, log, commit: "c1", readers: { "web/catalog.js": "r" }, git: new Map([["a", recHash(rec)]]), now: () => "t2" });
  assert.deepEqual(out.suppliers, { a: { u: T1, h: recHash(rec) } });
  assert.deepEqual(out.ahead.map((a) => a.id), ["z"]);
  assert.deepEqual(sb.writes[0][0].data, out);
  assert.equal(sb.writes[0][0].hash, metaRow({ ...out, at: "khác" }).hash, "hash không theo `at`");
  assert.equal(await run("done", { env: {}, log }), null, "không có Supabase thì bỏ qua");
});

test("spec-standard planOf không đánh dấu meta:current là gone", () => {
  const p = planOf([], new Map([[META_ID, "x"], ["engine:C", "9"]]));
  assert.deepEqual(p.gone.map((g) => g.id), ["engine:C"]);
});

// ---------- Luật so chung (stampCheck) + bot (gateOf / waitGate): các ca của thiết kế mục 7.5 ----------
const STAMP = { v: 1, state: "done", readers: { "web/catalog.js": "r1", "suppliers/config-bot.mjs": "r2" }, suppliers: { a: { u: T1, h: "ha" }, b: { u: T1, h: "hb" } }, ahead: [{ id: "c", u: T2, h: "hc", why: "khác git" }] };
const R_OK = { "web/catalog.js": "r1", "suppliers/config-bot.mjs": "r2" };

test("stampCheck: khớp; không dấu; writing; NCC mới / đổi (đăng dở, bản chuẩn cũ) / ahead (Tìm NCC chưa merge); mã đọc khác", () => {
  assert.deepEqual(S.stampCheck(STAMP, { suppliers: [{ id: "a", u: "2026-11-30T10:00:00.123+00:00" }, { id: "b", u: T1 }], readers: R_OK }), { ok: true, reason: null, readers: [], stale: [] });
  assert.equal(S.stampCheck(null).reason, "none");
  assert.equal(S.stampCheck({ ...STAMP, state: "writing" }, { suppliers: [] }).reason, "writing");
  const c = S.stampCheck(STAMP, { suppliers: [{ id: "a", u: T2 }, { id: "c", u: T2 }, { id: "n", u: T1 }, { id: "b", u: undefined }], readers: R_OK });
  assert.equal(c.reason, "suppliers");
  assert.deepEqual(c.stale, [{ id: "a", why: "changed" }, { id: "c", why: "ahead" }, { id: "n", why: "new" }, { id: "b", why: "changed" }]);
  const r = S.stampCheck(STAMP, { suppliers: [{ id: "a", u: T1 }], readers: { ...R_OK, "suppliers/config-bot.mjs": "khac", "web/spec-std.js": "x" } });
  assert.equal(r.reason, "readers");
  assert.deepEqual(r.readers, ["suppliers/config-bot.mjs", "web/spec-std.js"]);
  assert.equal(S.stampCheck(STAMP, { suppliers: [{ id: "constructor", u: T1 }], readers: R_OK }).stale[0].why, "new", "khoá của Object.prototype không khớp nhầm");
});

test("stampCheck A8: bên đọc không đưa được mã đọc (null / {}) hoặc danh sách NCC (thiếu / rỗng) thì LỆCH 'reader-empty', không phải cùng dấu", () => {
  const sup = [{ id: "a", u: T1 }, { id: "b", u: T1 }];
  for (const readers of [null, undefined, {}]) {
    const c = S.stampCheck(STAMP, { suppliers: sup, readers });
    assert.equal(c.ok, false);
    assert.equal(c.reason, "reader-empty");
  }
  for (const suppliers of [[], undefined, null]) {
    const c = S.stampCheck(STAMP, { suppliers, readers: R_OK });
    assert.equal(c.ok, false);
    assert.equal(c.reason, "reader-empty");
  }
  assert.equal(S.stampCheck(STAMP, { suppliers: sup, readers: R_OK }).ok, true);
  // Lý do riêng đứng sau "none" / "writing" (những lý do đó đúng bất kể bên đọc).
  assert.equal(S.stampCheck(null, { suppliers: [], readers: null }).reason, "none");
  assert.equal(S.stampCheck({ ...STAMP, state: "writing" }, { suppliers: [], readers: null }).reason, "writing");
  // Dấu có mã rỗng mà bên đọc có mã thì lệch mã (không phải reader-empty).
  assert.equal(S.stampCheck({ ...STAMP, readers: {} }, { suppliers: sup, readers: R_OK }).reason, "readers");
});

test("A7: --begin thử lại lỗi thoáng qua rồi ghi 'writing'; lỗi mãi thì ném lỗi (workflow: bước đó thất bại nhưng không chặn Publish)", async () => {
  const sleeps = [];
  let fails = 2;
  const sb = fakeSb({ docs: [], meta: { v: 1, state: "done", suppliers: {} } });
  const flaky = async (url, init) => { if (init?.method !== "POST" && fails-- > 0) return new Response("bad gateway", { status: 502 }); return sb.f(url, init); };
  const out = await run("begin", { env: { ...ENV, SPEC_STD_PUBLISH: "1" }, fetch: flaky, log: () => {}, now: () => "t", sleep: async (ms) => { sleeps.push(ms); } });
  assert.equal(out.state, "writing");
  assert.equal(sb.writes.length, 1);
  assert.equal(sleeps.length, 2);
  const dead = async () => new Response("down", { status: 503 });
  sleeps.length = 0;
  await assert.rejects(run("begin", { env: { ...ENV, SPEC_STD_PUBLISH: "1" }, fetch: dead, log: () => {}, sleep: async (ms) => { sleeps.push(ms); } }), /HTTP 503/);
  assert.equal(sleeps.length, 2, "3 lần thử, nghỉ giữa các lần");
});

test("A7 workflow: Publish không phụ thuộc bước bắt đầu; Spec standard / Spec stamp / Spec value gate chỉ chạy khi bước bắt đầu thành công; bước cuối làm lượt đỏ khi nó lỗi", () => {
  const yml = fs.readFileSync(path.join(ROOT, ".github", "workflows", "supplier-publish.yml"), "utf8");
  const block = (name) => { const i = yml.indexOf(`- name: ${name}\n`); assert.ok(i >= 0, name); const j = yml.indexOf("\n      - name:", i + 1); return yml.slice(i, j < 0 ? undefined : j); };
  assert.match(block("Spec stamp (bắt đầu)"), /id: stamp_begin\n\s+continue-on-error: true/);
  assert.doesNotMatch(block("Publish"), /\bif:/);
  assert.doesNotMatch(block("Row flags"), /\bif:/);
  for (const n of ["Spec standard", "Spec stamp", "Spec value gate"]) assert.match(block(n), /if: steps\.stamp_begin\.outcome == 'success'/, n);
  assert.match(block("Spec stamp (kiểm bước bắt đầu)"), /if: always\(\) && steps\.stamp_begin\.outcome == 'failure'[\s\S]*exit 1/);
  // A9: chú thích của bước nằm NGAY trên bước đó.
  assert.match(yml, /# Giá trị sai MỚI[\s\S]*?\n      - name: Spec value gate\n/);
  assert.ok(yml.indexOf("# Giá trị sai MỚI") > yml.indexOf("- name: Spec stamp\n"));
  assert.doesNotMatch(yml.slice(yml.indexOf("# Giá trị sai MỚI"), yml.indexOf("- name: Spec value gate\n")), /- name:/);
});

test("gateOf: chỉ lệch NCC thì có danh sách bỏ (Q1-A b); mã khác / writing / không dấu thì drop = null (không dùng được bản chuẩn)", () => {
  const stamps = [{ id: "a", updated_at: T1 }, { id: "n", updated_at: T1 }];
  const g = gateOf(STAMP, stamps, R_OK);
  assert.deepEqual(g.drop, ["n"]);
  // A1: mỗi lý do một câu đúng sự thật.
  assert.equal(noteOf(g), "Có nhà cung cấp vừa sửa trên web, bản chuẩn chưa tính tới; lượt này chạy không có 1 nhà cung cấp đó: n (mới trên web, chưa có trong bản chuẩn)");
  assert.equal(gateOf(STAMP, stamps, { ...R_OK, "web/catalog.js": "x" }).drop, null);
  assert.match(noteOf(gateOf(STAMP, stamps, { ...R_OK, "web/catalog.js": "x" })), /^Không dùng được bản chuẩn, lượt này chạy đường cũ: máy bot và bản chuẩn khác phiên bản mã \(web\/catalog\.js\)$/);
  assert.equal(gateOf({ ...STAMP, state: "writing" }, stamps, R_OK).drop, null);
  assert.match(noteOf(gateOf({ ...STAMP, state: "writing" }, stamps, R_OK)), /bản chuẩn đang được đăng lại hoặc lần đăng gần nhất chưa xong/);
  assert.match(noteOf(gateOf(null, stamps, R_OK)), /chưa có bản chuẩn$/);
  assert.match(noteOf(gateOf(STAMP, [], R_OK)), /không so được/);
  assert.deepEqual(gateOf(STAMP, [{ id: "a", updated_at: T1 }], R_OK).drop, []);
});

// S5 (soát #1306): vòng chờ không dừng (đột biến M3 / M11) làm test ĐỎ, không treo: đồng hồ ảo quá 3 giờ → ném lỗi.
const guard = (t) => { if (t > 3 * 60 * 60 * 1000) throw new Error("đồng hồ ảo quá 3 giờ: vòng chờ không dừng"); };
function clock() { let t = 0; return { now: () => t, sleep: async (ms) => { t += ms; guard(t); } }; }

test("waitGate: chờ tới khi workflow đăng xong (khớp ở vòng 3), không quá 20 phút (Q1-C)", async () => {
  assert.equal(WAIT_MS, 20 * 60 * 1000);
  const c = clock();
  let n = 0;
  const stamp = () => (++n < 3 ? { ...STAMP, state: "writing" } : STAMP);
  const r = await waitGate({ ...c, stamp: async () => stamp(), stamps: async () => [{ id: "a", updated_at: T1 }], readers: async () => R_OK });
  assert.equal(r.ok, true);
  assert.equal(r.rounds, 3);
  assert.equal(c.now(), 2 * 60 * 1000);
});

test("waitGate: NCC lệch khi dấu đã done / đọc lỗi KHÔNG tự hết → không chờ 20 phút, thử lại MỘT lần sau 1 phút (buoc-5-truoc-khi-bat mục 1)", async () => {
  let c = clock();
  const r = await waitGate({ ...c, stamp: async () => STAMP, stamps: async () => [{ id: "a", updated_at: T2 }], readers: async () => R_OK });
  assert.equal(r.ok, false);
  assert.equal(r.timedOut, false);
  assert.equal(c.now(), 60 * 1000, "chỉ một lần thử lại ngắn");
  assert.equal(r.rounds, 2);
  assert.deepEqual(r.gate.drop, ["a"]);
  assert.match(r.note, /a \(sửa sau lần đăng bản chuẩn\)/);
  c = clock();
  const e = await waitGate({ ...c, stamp: async () => { throw new Error("HTTP 502"); }, stamps: async () => [], readers: async () => R_OK });
  assert.equal(e.gate.drop, null);
  assert.equal(e.gate.error, "HTTP 502");
  assert.equal(e.timedOut, false, "trả kết quả, không ném lỗi, không dừng lượt (quyết định 2 của Khoa 30/11)");
  assert.equal(c.now(), 60 * 1000);
  assert.equal(e.note, "Không dùng được bản chuẩn, lượt này chạy đường cũ: không đọc được dấu phiên bản của bản chuẩn", "không lọt chữ kỹ thuật");
});

// ---------- Bảng lý do → hành vi của cổng (buoc-5-truoc-khi-bat mục 1, 01/12/2026) ----------
// Mỗi lý do: dấu / NCC / mã đọc / lỗi KHÔNG đổi suốt lượt (ca xấu nhất). Chỉ "writing" của lượt đăng đang chạy được chờ đủ 20 phút;
// mọi lý do khác về đường cũ sau MỘT lần thử lại 1 phút.
test("waitGate theo từng lý do: chờ bao lâu, câu ghi chú tiếng Việt không có chữ kỹ thuật", async () => {
  assert.equal(RETRY_MS, 60 * 1000);
  assert.equal(STUCK_MS, 30 * 60 * 1000);
  const now0 = Date.parse("2026-12-01T10:00:00Z");
  const sup = async () => [{ id: "a", updated_at: T1 }, { id: "b", updated_at: T1 }];
  const ok = async () => R_OK;
  const timeout = () => Object.assign(new Error("The operation was aborted due to timeout"), { name: "TimeoutError" });
  const cases = [
    // [lý do, io (stamp, stamps, readers), thời gian chờ mong đợi, câu ghi chú (regex), timedOut]
    ["writing (đang đăng)", { stamp: async () => ({ ...STAMP, state: "writing", at: "2026-12-01T09:59:00Z" }) }, 20 * 60 * 1000, /bản chuẩn đang được đăng lại hoặc lần đăng gần nhất chưa xong; chờ 20 phút vẫn chưa xong$/, true],
    ["writing kẹt (> 30 phút)", { stamp: async () => ({ ...STAMP, state: "writing", at: "2026-12-01T09:00:00Z" }) }, 60 * 1000, /lần đăng bản chuẩn gần nhất dừng giữa chừng \(bắt đầu 2026-12-01 09:00 UTC, quá 30 phút chưa xong\)$/, false],
    ["readers", { readers: async () => ({ ...R_OK, "web/catalog.js": "x" }) }, 60 * 1000, /máy bot và bản chuẩn khác phiên bản mã \(web\/catalog\.js\)$/, false],
    ["none", { stamp: async () => null }, 60 * 1000, /chưa có bản chuẩn$/, false],
    ["reader-empty", { stamps: async () => [] }, 60 * 1000, /không so được mã đọc/, false],
    ["error", { stamp: async () => { throw new Error("kind=specstd-meta: HTTP 502"); } }, 60 * 1000, /: không đọc được dấu phiên bản của bản chuẩn$/, false],
    ["error quá hạn", { stamp: async () => { throw timeout(); } }, 60 * 1000, /không đọc được dấu phiên bản của bản chuẩn \(quá 30 giây không trả lời\)$/, false],
    ["suppliers changed (dấu done)", { stamps: async () => [{ id: "a", updated_at: T2 }, { id: "b", updated_at: T1 }] }, 60 * 1000, /a \(sửa sau lần đăng/, false],
    ["suppliers new (dấu done)", { stamps: async () => [{ id: "a", updated_at: T1 }, { id: "n", updated_at: T1 }] }, 60 * 1000, /n \(mới trên web/, false],
    ["suppliers ahead (dấu done)", { stamps: async () => [{ id: "a", updated_at: T1 }, { id: "c", updated_at: T2 }] }, 60 * 1000, /c \(bản trên web khác bản trong git\)/, false],
  ];
  for (const [name, over, wait, note, timedOut] of cases) {
    let t = now0;
    const r = await waitGate({ now: () => t, sleep: async (ms) => { t += ms; guard(t - now0); }, stamp: async () => STAMP, stamps: sup, readers: ok, ...over });
    assert.equal(r.ok, false, name);
    assert.equal(t - now0, wait, `${name}: thời gian chờ`);
    assert.equal(r.timedOut, timedOut, name);
    assert.match(r.note, note, name);
    assert.doesNotMatch(r.note, /HTTP|kind=|aborted|Error/, `${name}: không lọt chữ kỹ thuật`);
  }
});

test("waitGate: lần thử lại thấy workflow vừa bắt đầu (writing) thì chờ tiếp như thường; khớp thì dùng", async () => {
  let t = 0, n = 0;
  // Vòng 1: mã đọc khác (main vừa merge, workflow chưa tới bước bắt đầu); vòng 2: writing; vòng 4: done với mã mới.
  const NEW = { ...R_OK, "web/catalog.js": "r9" };
  const stamp = async () => { n++; return n === 1 ? STAMP : n < 4 ? { ...STAMP, state: "writing" } : { ...STAMP, readers: NEW }; };
  const r = await waitGate({ now: () => t, sleep: async (ms) => { t += ms; guard(t); }, stamp, stamps: async () => [{ id: "a", updated_at: T1 }], readers: async () => NEW });
  assert.equal(r.ok, true);
  assert.equal(r.rounds, 4);
  assert.equal(r.waitedMs, 2 * 60 * 1000, "thời gian chờ writing không tính lần thử lại");
  assert.equal(t, 3 * 60 * 1000);
});

test("stuckOf: dấu writing có `at` quá 30 phút; không có / không đọc được `at` → chưa coi là kẹt", () => {
  const now = Date.parse("2026-12-01T10:00:00Z");
  assert.equal(stuckOf({ at: "2026-12-01T09:29:59Z" }, now), true);
  assert.equal(stuckOf({ at: "2026-12-01T09:31:00Z" }, now), false);
  assert.equal(stuckOf({ at: "x" }, now), false);
  assert.equal(stuckOf(null, now), false);
});

// B1 (soát #1299): lỗi đọc ghi đúng chỗ lỗi (dấu / danh sách NCC trên web / mã đọc của máy bot), chữ kỹ thuật chỉ ở gate.error.
test("waitGate B1: câu lỗi nêu đúng chỗ đọc lỗi", async () => {
  const ok = { stamp: async () => STAMP, stamps: async () => [{ id: "a", updated_at: T1 }], readers: async () => R_OK };
  const cases = [
    ["stamp", { stamp: async () => { throw new Error("kind=specstd-meta: HTTP 502"); } }, /: không đọc được dấu phiên bản của bản chuẩn$/],
    ["stamps", { stamps: async () => { throw new Error("kind=stamps&coll=supplier: HTTP 502"); } }, /: không đọc được danh sách nhà cung cấp trên web để so với bản chuẩn$/],
    ["readers", { readers: () => { throw new Error("ENOENT web/catalog.js"); } }, /: không đọc được mã đọc trên máy bot để so với bản chuẩn$/],
  ];
  for (const [what, over, note] of cases) {
    const r = await waitGate({ ...clock(), ...ok, ...over });
    assert.equal(r.gate.reason, "error", what);
    assert.equal(r.gate.what, what);
    assert.match(r.note, note, what);
    assert.doesNotMatch(r.note, /HTTP|kind=|ENOENT/, what);
    assert.match(r.gate.error, /HTTP 502|ENOENT/, "chi tiết kỹ thuật giữ ở gate.error (log)");
  }
  const t = await waitGate({ ...clock(), ...ok, stamps: async () => { throw Object.assign(new Error("aborted"), { name: "TimeoutError" }); } }, { timeoutS: 30 });
  assert.match(t.note, /danh sách nhà cung cấp trên web để so với bản chuẩn \(quá 30 giây không trả lời\)$/);
});

// B2 (soát #1299): thời gian chờ "writing" đo bằng đồng hồ, gồm cả thời gian mỗi lần đọc dấu (tới 30 s / yêu cầu), không chỉ đếm sleep.
test("waitGate B2: mỗi vòng đọc mất 30 s → vẫn dừng trong 20 phút thật (trước: ~30 phút)", async () => {
  let t = 0;
  const slow = (v) => async () => { t += 30 * 1000; return v; };
  const r = await waitGate({ now: () => t, sleep: async (ms) => { t += ms; guard(t); }, stamp: slow({ ...STAMP, state: "writing" }), stamps: async () => [{ id: "a", updated_at: T1 }], readers: async () => R_OK });
  assert.equal(r.ok, false);
  assert.equal(r.timedOut, true);
  assert.ok(t <= 20 * 60 * 1000 + 30 * 1000, `đồng hồ ${t / 60000} phút: không quá 20 phút + một lần đọc`);
  assert.ok(r.waitedMs <= 20 * 60 * 1000 && r.waitedMs > 19 * 60 * 1000);
  assert.match(r.note, /chờ (19|20) phút vẫn chưa xong$/);
});

// N4/M12 (soát #1305): số phút làm tròn XUỐNG ở mọi chỗ của câu (B3): làm tròn gần nhất thì 1,5 phút thành "2 phút", câu nói chờ
// lâu hơn thật.
test("noteOf N4/M12: số phút làm tròn xuống (1,5 → 1; 19,9 → 19), không bao giờ nói đã chờ lâu hơn thật", () => {
  const w = gateOf({ ...STAMP, state: "writing" }, [{ id: "a", updated_at: T1 }], R_OK);
  assert.match(noteOf(w, { waitedMs: 90 * 1000 }), /; chờ 1 phút vẫn chưa xong$/);
  assert.match(noteOf(w, { waitedMs: 19.9 * 60 * 1000 }), /; chờ 19 phút vẫn chưa xong$/);
  assert.match(noteOf(w, { waitedMs: 10.6 * 60 * 1000, totalMs: 19.7 * 60 * 1000, budgetMs: 20 * 60 * 1000 }), /; chờ 10 phút vẫn chưa xong \(cả lượt bot đã chờ 19 phút, tối đa 20 phút mỗi lượt bot\)$/);
  assert.match(noteOf(w, { priorMs: 2.5 * 60 * 1000, budgetMs: 20 * 60 * 1000, budgetGone: true }), /đã chờ 2 phút ở gói khác/);
  // Cả lượt bằng đúng thời gian gói này chờ (không gói nào khác chờ): không lặp con số trong ngoặc.
  assert.match(noteOf(w, { waitedMs: 20 * 60 * 1000, totalMs: 20 * 60 * 1000 }), /; chờ 20 phút vẫn chưa xong$/);
});
