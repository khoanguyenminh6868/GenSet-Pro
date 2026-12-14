import { INGEST, SB, makeDb, installFetch, fresh, mkReq, call, sbDocsWrites } from "./harness.mjs";
import { test, mock, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";

let db, undo;
beforeEach(() => { db = makeDb(); undo = installFetch(db); mock.method(console, "warn", () => {}); });
afterEach(() => { undo(); mock.restoreAll(); mock.timers.reset(); });

const get = (h, query, token = INGEST) => call(h, mkReq({ query, token }));
const reqDoc = (coll, id, data) => db.put(coll, id, data);
const viewCalls = () => db.where((c) => c.path === "/rest/v1/pending_requests");
const marksCalls = () => db.where((c) => c.path === "/rest/v1/docs" && c.search.includes("data-%3E%3E") || c.search.includes("data->>"));

test("Chỉ nhận GET, thiếu token hoặc sai token thì 401", async () => {
  const h = await fresh("requests.js");
  assert.equal((await call(h, mkReq({ method: "POST", token: INGEST }))).statusCode, 405);
  assert.equal((await call(h, mkReq({ query: { kind: "all" } }))).statusCode, 401);
  assert.equal((await get(h, { kind: "all" }, INGEST.replace(/.$/, "x"))).statusCode, 401);
  assert.equal(db.calls.length, 0, "không đụng Supabase khi chưa qua token");
});

test("Bot không được đọc bộ sưu tập ngoài danh sách (botstatus, quote, members, activity_log)", async () => {
  const h = await fresh("requests.js");
  for (const coll of ["botstatus", "quote", "members", "activity_log", ""]) {
    const r = await get(h, { kind: "docs", coll });
    assert.equal(r.statusCode, 400, coll);
  }
  for (const coll of ["bcdg", "lamro", "bidhist", "specmatch", "supexcl", "supdeleted", "supplier", "analysis", "reqtext", "investor", "investorround"]) {
    assert.equal((await get(h, { kind: "docs", coll })).statusCode, 200, coll);
  }
});

test("kind=stamps trả [{id, updated_at}] của mọi tài liệu, không kèm data", async () => {
  db.put("analysis", "IB1", { status: "done", big: "x".repeat(1000) }, "2026-11-01T00:00:00.000Z");
  db.put("analysis", "IB2", { status: "done" }, "2026-11-02T00:00:00.000Z");
  const r = await get(await fresh("requests.js"), { kind: "stamps", coll: "analysis" });
  assert.deepEqual(r.jsonBody, [{ id: "IB1", updated_at: "2026-11-01T00:00:00.000Z" }, { id: "IB2", updated_at: "2026-11-02T00:00:00.000Z" }]);
  assert.equal(r.headers["cache-control"], "no-store");
});

test("kind=stamps phân trang 1000 dòng: 2300 tài liệu đều về đủ, theo thứ tự id", async () => {
  for (let i = 0; i < 2300; i++) db.put("hsmt", "K" + String(i).padStart(5, "0"), {});
  const r = await get(await fresh("requests.js"), { kind: "stamps", coll: "hsmt" });
  assert.equal(r.jsonBody.length, 2300);
  const ids = r.jsonBody.map((x) => x.id);
  assert.deepEqual(ids, [...ids].sort());
  const pages = db.where((c) => c.path === "/rest/v1/docs").map((c) => c.headers.Range);
  assert.deepEqual(pages, ["0-999", "1000-1999", "2000-2999"]);
  assert.ok(db.calls.every((c) => c.search.includes("order=id")), "mọi truy vấn phân trang có order");
});

test("kind=docs&ids= chỉ trả các tài liệu được hỏi; ids quá 100 hoặc rỗng thì 400", async () => {
  for (const id of ["A", "B", "C"]) db.put("analysis", id, { v: id });
  const h = await fresh("requests.js");
  const r = await get(h, { kind: "docs", coll: "analysis", ids: "A,C,Z" });
  assert.deepEqual(r.jsonBody.map((d) => d.id), ["A", "C"]);
  assert.equal((await get(h, { kind: "docs", coll: "analysis", ids: Array.from({ length: 101 }, (_, i) => "i" + i).join(",") })).statusCode, 400);
  assert.equal((await get(h, { kind: "docs", coll: "analysis", ids: "," })).statusCode, 400);
  assert.equal((await get(h, { kind: "docs", coll: "analysis", ids: Array.from({ length: 100 }, (_, i) => "i" + i).join(",") })).statusCode, 200, "đúng 100 là còn được (biên)");
});

test("kind=docs&id= đọc một tài liệu", async () => {
  db.put("analysis", "A", { v: 1 }).put("analysis", "B", { v: 2 });
  const r = await get(await fresh("requests.js"), { kind: "docs", coll: "analysis", id: "B" });
  assert.deepEqual(r.jsonBody, [{ id: "B", data: { v: 2 } }]);
});

test("NCC xoá mềm (supdeleted) và NCC loại trừ (supexcl on:true) bị bỏ khỏi supplier — cả docs lẫn stamps", async () => {
  for (const id of ["a", "b", "c", "d"]) db.put("supplier", id, { name: id });
  db.put("supdeleted", "a", { at: "x" });
  db.put("supexcl", "b", { on: true });
  db.put("supexcl", "c", { on: false }); // đã bỏ loại trừ: vẫn đọc được
  const h = await fresh("requests.js");
  assert.deepEqual((await get(h, { kind: "docs", coll: "supplier" })).jsonBody.map((d) => d.id), ["c", "d"]);
  assert.deepEqual((await get(h, { kind: "stamps", coll: "supplier" })).jsonBody.map((d) => d.id), ["c", "d"]);
});

test("Bộ lọc NCC chỉ áp cho coll=supplier; supexcl on kiểu chuỗi 'true' không phải loại trừ (so sánh chặt)", async () => {
  db.put("supplier", "a", {}).put("supexcl", "a", { on: "true" });
  db.put("suppliermatch", "a", {}).put("supdeleted", "zz", {});
  const h = await fresh("requests.js");
  assert.equal((await get(h, { kind: "docs", coll: "supplier" })).jsonBody.length, 1, "on:'true' không loại (khoá hành vi: web ghi boolean)");
  assert.equal((await get(h, { kind: "docs", coll: "suppliermatch" })).jsonBody.length, 1, "suppliermatch không bị lọc");
});

test("tracked: bỏ note và bidPrice (giữ trên web), giữ các trường khác; stamps không đổi", async () => {
  db.put("tracked", "IB1", { stage: "submitted", note: "ghi chú riêng", bidPrice: 123, tender: { notifyNo: "IB1" } });
  const h = await fresh("requests.js");
  const d = (await get(h, { kind: "docs", coll: "tracked" })).jsonBody;
  assert.deepEqual(d, [{ id: "IB1", data: { stage: "submitted", tender: { notifyNo: "IB1" } } }]);
  assert.deepEqual((await get(h, { kind: "stamps", coll: "tracked" })).jsonBody.map((x) => Object.keys(x).sort()), [["id", "updated_at"]]);
});

test("Lỗi đọc Supabase → 502 kèm 'read <mã>'", async () => {
  db.failDocsRead = true;
  const r = await get(await fresh("requests.js"), { kind: "docs", coll: "analysis" });
  assert.equal(r.statusCode, 502);
  assert.equal(r.jsonBody.error, "read 500");
});

// ---------- kind=all ----------
const T = (s) => `2026-11-${s}:00.000Z`;
function seedReqs() {
  reqDoc("hsmtreq", "OLD", { notifyNo: "IB-OLD", requestedAt: "2020-01-01T00:00:00.000Z", sourceUrl: "https://x", bidName: "Gói cũ", extra: "bỏ" });
  reqDoc("hsmtreq", "NEW", { requestedAt: T("12T08:00") });
  reqDoc("hsmtreq", "DONE", { requestedAt: T("12T07:00"), doneAt: T("12T07:30") });
  reqDoc("hsmtreq", "EQ", { requestedAt: T("12T07:00"), doneAt: T("12T07:00") });
  reqDoc("hsmtreq", "AGAIN", { requestedAt: T("12T09:00"), doneAt: T("12T08:00") });
  reqDoc("analysisreq", "A1", { notifyNo: "IB-A1", requestedAt: T("11T01:00") });
  reqDoc("configreq", "C1", { requestedAt: T("11T02:00"), origin: "g7", extra: "yêu cầu khác" });
  reqDoc("specreq", "S1", { requestedAt: T("11T03:00"), spec: true });
}

test("kind=all KHÔNG lọc theo thời gian: yêu cầu từ 2020 chưa xong vẫn trả về; xong (doneAt ≥ requestedAt) thì không", async () => {
  seedReqs();
  const r = await get(await fresh("requests.js"), { kind: "all" });
  assert.deepEqual(Object.keys(r.jsonBody).sort(), ["analysis", "bidprice", "compare", "config", "files", "find", "hsdt", "settings", "spec", "supplier", "sync", "tlkt", "translation"], "có nhịp tim thì kèm settings");
  const keys = r.jsonBody.files.map((f) => f.key);
  assert.deepEqual(keys, ["OLD", "NEW", "AGAIN"], "sắp theo requestedAt tăng dần");
  assert.ok(!keys.includes("DONE") && !keys.includes("EQ"));
});

test("kind=all: dạng từng loại yêu cầu (files chỉ giữ trường bot cần; loại khác giữ cả data + key + notifyNo)", async () => {
  seedReqs();
  const r = (await get(await fresh("requests.js"), { kind: "all" })).jsonBody;
  assert.deepEqual(r.files.find((f) => f.key === "OLD"), { notifyNo: "IB-OLD", key: "OLD", sourceUrl: "https://x", bidName: "Gói cũ", requestedAt: "2020-01-01T00:00:00.000Z" });
  assert.equal(r.files.find((f) => f.key === "NEW").notifyNo, "NEW", "thiếu notifyNo thì lấy id");
  assert.deepEqual(r.analysis, [{ key: "A1", notifyNo: "IB-A1", requestedAt: T("11T01:00") }]);
  assert.deepEqual(r.config, [{ requestedAt: T("11T02:00"), origin: "g7", extra: "yêu cầu khác", key: "C1", notifyNo: "C1" }]);
  assert.deepEqual(r.spec.map((x) => x.key), ["S1"]);
  assert.deepEqual(r.find, []);
});

test("kind=all: sync — không có dòng syncreq thì pending=false; có yêu cầu mới hơn doneAt thì pending + mode", async () => {
  const h = await fresh("requests.js");
  assert.deepEqual((await get(h, { kind: "all" })).jsonBody.sync, { pending: false, requestedAt: null, mode: "" });
  reqDoc("syncreq", "current", { requestedAt: T("12T10:00"), doneAt: T("12T09:00"), mode: "new" });
  assert.deepEqual((await get(h, { kind: "all" })).jsonBody.sync, { pending: true, requestedAt: T("12T10:00"), mode: "new" });
  reqDoc("syncreq", "current", { requestedAt: T("12T10:00"), doneAt: T("12T10:00") });
  assert.equal((await get(h, { kind: "all" })).jsonBody.sync.pending, false);
});

test("beat=0: KHÔNG ghi botstatus; thiếu beat (bot cũ) thì ghi mỗi lượt, running theo ?running=1", async () => {
  const h = await fresh("requests.js");
  await get(h, { kind: "all", beat: "0" });
  assert.equal(sbDocsWrites(db).length, 0);
  assert.equal(db.get("botstatus", "current"), undefined);
  await get(h, { kind: "all" });
  assert.equal(sbDocsWrites(db).length, 1);
  assert.equal(db.get("botstatus", "current").data.running, false);
  await get(h, { kind: "all", running: "1" });
  assert.equal(db.get("botstatus", "current").data.running, true);
  await get(h, { kind: "all", beat: "1" });
  assert.equal(sbDocsWrites(db).length, 3, "chỉ beat=0 mới bỏ ghi");
});

test("Cấu hình hệ thống: nhịp tim trả settings/ai (null khi chưa có), beat=0 không kèm; ?api ghi vào botstatus, sai dạng thì bỏ", async () => {
  const h = await fresh("requests.js");
  assert.equal((await get(h, { kind: "all" })).jsonBody.settings, null);
  db.put("settings", "ai", { use: { analysis: "plan" }, switchAtUsd: 98 });
  assert.deepEqual((await get(h, { kind: "all" })).jsonBody.settings, { use: { analysis: "plan" }, switchAtUsd: 98 });
  assert.equal("settings" in (await get(h, { kind: "all", beat: "0" })).jsonBody, false);
  await get(h, { kind: "all", api: JSON.stringify({ spent: 12.345, since: "2026-11-02T00:00:00", switchAt: 98, exhausted: false }) });
  assert.deepEqual(db.get("botstatus", "current").data.api, { spent: 12.35, since: "2026-11-02T00:00:00", switchAt: 98, exhausted: false, key: true });
  await get(h, { kind: "all", api: "{hỏng" });
  assert.equal(db.get("botstatus", "current").data.api, undefined);
});

test("Sổ tiền API chung: mỗi máy ghi botstatus/api-<máy>, nhịp tim trả phần các máy khác cùng kỳ, cùng lần sửa tay", async () => {
  const h = await fresh("requests.js");
  const api = (o) => JSON.stringify({ spent: 0, since: "2026-11-02T00:00:00", switchAt: 90, exhausted: false, fixAt: "", ...o });
  // Máy cũ (không gửi own) không ghi sổ riêng, không nhận apiOthers.
  assert.equal("apiOthers" in (await get(h, { kind: "all", api: api({ spent: 5 }) })).jsonBody, false);
  assert.equal(db.get("botstatus", "api-pc"), undefined);
  const r1 = await get(h, { kind: "all", api: api({ own: 10, id: "KHOAMINIPC" }) });
  assert.deepEqual(r1.jsonBody.apiOthers, { usd: 0, exhausted: false, since: "2026-11-02T00:00:00", fixAt: "" });
  assert.equal(db.get("botstatus", "api-KHOAMINIPC").data.own, 10);
  // Sandbox (giờ UTC, cùng ngày làm mới) thấy 10 USD của máy Windows; máy Windows thấy 4,5 USD + hết tiền của sandbox.
  const r2 = await get(h, { kind: "all", host: "sandbox", api: api({ own: 4.5, ownExhausted: true, id: "abc123", since: "2026-11-02T07:00:00" }) });
  assert.equal(r2.jsonBody.apiOthers.usd, 10);
  assert.ok(db.get("botstatus", "api-sandbox"), "sandbox ghi api-sandbox, không theo tên máy");
  const r3 = await get(h, { kind: "all", api: api({ own: 11, id: "KHOAMINIPC", exhausted: true }) });
  assert.deepEqual([r3.jsonBody.apiOthers.usd, r3.jsonBody.apiOthers.exhausted], [4.5, true]);
  assert.equal(db.get("botstatus", "api-KHOAMINIPC").data.exhausted, false, "exhausted của dòng là của riêng máy");
  // Kỳ khác hoặc lần sửa tay khác thì không cộng.
  db.put("botstatus", "api-KayenGram", { own: 50, since: "2026-10-02T00:00:00", fixAt: "" });
  db.put("botstatus", "api-OLD", { own: 70, since: "2026-11-02T00:00:00", fixAt: "2026-11-10T00:00:00Z" });
  assert.equal((await get(h, { kind: "all", api: api({ own: 11, id: "KHOAMINIPC" }) })).jsonBody.apiOthers.usd, 4.5);
});

test("Nhịp tim ghi botstatus/current với updated_at = lastPollAt (mọi chỗ ghi docs đều đổi updated_at)", async () => {
  mock.timers.enable({ apis: ["Date"], now: Date.parse("2026-11-13T05:00:00Z") });
  await get(await fresh("requests.js"), { kind: "all" });
  const d = db.get("botstatus", "current");
  assert.equal(d.updated_at, "2026-11-13T05:00:00.000Z");
  assert.equal(d.data.lastPollAt, d.updated_at);
});

test("Ghi nhịp tim lỗi mạng không làm hỏng lượt hỏi của bot", async () => {
  seedReqs();
  const h = await fresh("requests.js");
  db.override = (req) => (req.method === "POST" ? Promise.reject(new Error("net")) : null);
  const r = await get(h, { kind: "all" });
  assert.equal(r.statusCode, 200);
  assert.equal(r.jsonBody.files.length, 3);
});

// ---------- view pending_requests ----------
test("Đọc view pending_requests: một cuộc gọi lấy ngày, không liệt kê mọi dòng yêu cầu; kết quả giống nhau", async () => {
  seedReqs();
  const h = await fresh("requests.js");
  const r = await get(h, { kind: "all", beat: "0" });
  assert.equal(viewCalls().length, 1);
  assert.equal(db.where((c) => c.search.includes("data-%3E%3E") || c.search.includes("data->>")).length, 0, "không gọi marksOf");
  assert.deepEqual(r.jsonBody.files.map((f) => f.key), ["OLD", "NEW", "AGAIN"]);
  // Chỉ đọc nguyên dòng của các yêu cầu đang chờ (không đọc hàng đã xong)
  const whole = db.where((c) => c.path === "/rest/v1/docs" && c.search.includes("select=id%2Cdata") || c.search.includes("select=id,data"));
  assert.ok(whole.length > 0);
  assert.ok(!whole.some((c) => decodeURIComponent(c.search).includes('"DONE"')));
});

test("View chưa tạo (404) → tự lùi về liệt kê mọi dòng, kết quả vẫn đúng; 10 phút sau mới thử view lại", async () => {
  seedReqs();
  db.pendingView = 404;
  const h = await fresh("requests.js");
  mock.timers.enable({ apis: ["Date"], now: Date.parse("2026-11-13T05:00:00Z") });
  const a = await get(h, { kind: "all", beat: "0" });
  assert.deepEqual(a.jsonBody.files.map((f) => f.key), ["OLD", "NEW", "AGAIN"]);
  assert.equal(viewCalls().length, 1);
  assert.ok(db.where((c) => c.search.includes("data->>") || c.search.includes("data-%3E")).length >= 1, "đã lùi về marksOf");
  await get(h, { kind: "all", beat: "0" });
  assert.equal(viewCalls().length, 1, "trong 10 phút không thử lại view (một poll = một cuộc gọi)");
  mock.timers.tick(10 * 60e3 - 1);
  await get(h, { kind: "all", beat: "0" });
  assert.equal(viewCalls().length, 1, "còn 1 ms");
  mock.timers.tick(1);
  db.pendingView = "auto";
  await get(h, { kind: "all", beat: "0" });
  assert.equal(viewCalls().length, 2, "đủ 10 phút thì thử lại");
});

for (const [name, mode] of [["lỗi 500", 500], ["không có quyền 401", 401], ["trả không phải danh sách", "garbage"], ["dòng sai dạng", "badrow"], ["lỗi mạng", "throw"]]) {
  test(`View ${name} không được làm dừng bot: lùi về liệt kê mọi dòng`, async () => {
    seedReqs();
    db.pendingView = mode;
    const r = await get(await fresh("requests.js"), { kind: "all", beat: "0" });
    assert.equal(r.statusCode, 200);
    assert.deepEqual(r.jsonBody.files.map((f) => f.key), ["OLD", "NEW", "AGAIN"]);
    assert.equal(r.jsonBody.analysis.length, 1);
  });
}

test("Lùi về marksOf phân trang 1000 dòng (2100 yêu cầu đã xong + 1 chờ vẫn thấy)", async () => {
  db.pendingView = 404;
  for (let i = 0; i < 2100; i++) reqDoc("hsmtreq", "D" + String(i).padStart(5, "0"), { requestedAt: "2026-01-01", doneAt: "2026-01-02" });
  reqDoc("hsmtreq", "Z-PENDING", { requestedAt: "2026-11-01" });
  const r = await get(await fresh("requests.js"), { kind: "all", beat: "0" });
  assert.deepEqual(r.jsonBody.files.map((f) => f.key), ["Z-PENDING"]);
});

test("Đọc nguyên dòng yêu cầu chờ theo lô 50: 120 yêu cầu chờ → 3 lần đọc, trả đủ", async () => {
  for (let i = 0; i < 120; i++) reqDoc("hsmtreq", "P" + String(i).padStart(3, "0"), { requestedAt: `2026-11-01T00:${String(i % 60).padStart(2, "0")}:00Z` });
  const r = await get(await fresh("requests.js"), { kind: "all", beat: "0" });
  assert.equal(r.jsonBody.files.length, 120);
  const wholeReads = db.where((c) => c.path === "/rest/v1/docs" && decodeURIComponent(c.search).includes("select=id,data") && c.search.includes("hsmtreq"));
  assert.equal(wholeReads.length, 3);
});

test("Yêu cầu vừa xong giữa hai lần đọc (view nói chờ, dòng nguyên đã doneAt) thì không giao lại", async () => {
  reqDoc("hsmtreq", "X", { requestedAt: "2026-11-01T00:00:00Z" });
  const h = await fresh("requests.js");
  db.override = (req) => {
    if (req.u.pathname === "/rest/v1/docs" && decodeURIComponent(req.u.search).includes("select=id,data")) {
      return new Response(JSON.stringify([{ id: "X", data: { requestedAt: "2026-11-01T00:00:00Z", doneAt: "2026-11-01T00:00:05Z" } }]), { status: 200 });
    }
  };
  assert.deepEqual((await get(h, { kind: "all", beat: "0" })).jsonBody.files, []);
});

test("Lỗi đọc nguyên dòng yêu cầu → 502", async () => {
  reqDoc("hsmtreq", "X", { requestedAt: "2026-11-01T00:00:00Z" });
  const h = await fresh("requests.js");
  db.override = (req) => (req.u.pathname === "/rest/v1/docs" && decodeURIComponent(req.u.search).includes("select=id,data") ? new Response("x", { status: 500 }) : null);
  const r = await get(h, { kind: "all", beat: "0" });
  assert.equal(r.statusCode, 502);
  assert.equal(r.jsonBody.error, "read 500");
});

// ---------- các kind lẻ ----------
test("kind lẻ: analysis / translation / compare / hsdt / tlkt / supplier / config / find / spec / bidprice / sync, mặc định = files", async () => {
  const byKind = { analysis: "analysisreq", translation: "translationreq", compare: "comparereq", hsdt: "hsdtreq", tlkt: "tlktreq", supplier: "supplierreq", config: "configreq", find: "findreq", spec: "specreq", bidprice: "bidpricereq" };
  const h = await fresh("requests.js");
  for (const [kind, coll] of Object.entries(byKind)) {
    reqDoc(coll, "K1", { requestedAt: "2026-11-01T00:00:00Z", extra: kind });
    reqDoc(coll, "K2", { requestedAt: "2026-11-01T00:00:00Z", doneAt: "2026-11-02T00:00:00Z" });
    const r = await get(h, { kind });
    assert.equal(r.jsonBody.length, 1, kind);
    assert.equal(r.jsonBody[0].key, "K1", kind);
  }
  reqDoc("hsmtreq", "F1", { requestedAt: "2026-11-01T00:00:00Z" });
  assert.deepEqual((await get(h, {})).jsonBody.map((x) => x.key), ["F1"]);
  assert.equal((await get(h, { kind: "sync" })).jsonBody.pending, false);
  reqDoc("syncreq", "current", { requestedAt: "2026-11-01T00:00:00Z" });
  assert.equal((await get(h, { kind: "sync" })).jsonBody.pending, true);
});

test("Lỗi Supabase ở kind lẻ → 502 { error }", async () => {
  db.failDocsRead = true;
  const r = await get(await fresh("requests.js"), { kind: "config" });
  assert.equal(r.statusCode, 502);
  assert.match(r.jsonBody.error, /read 500/);
});

test("SB_URL được dùng đúng gốc (không chạm host khác)", async () => {
  seedReqs();
  await get(await fresh("requests.js"), { kind: "all", beat: "0" });
  assert.ok(db.calls.every((c) => c.url.startsWith(SB + "/")));
  assert.ok(db.calls.every((c) => c.headers.apikey === "service-role-key-for-tests" && c.headers.Authorization === "Bearer service-role-key-for-tests"));
});

test("kind=specstd-meta (bot, Q1 bước 5): đọc spec_std meta:current bằng khoá dịch vụ; head=1 chỉ state / at / commit; chưa có → null", async () => {
  const stamp = { v: 1, state: "done", at: "t", suppliers: {} };
  let rows = [{ data: stamp }];
  db.override = async (req) => (req.u.pathname === "/rest/v1/spec_std" ? Response.json(rows) : null);
  const h = await fresh("requests.js");
  assert.equal((await call(h, mkReq({ query: { kind: "specstd-meta" } }))).statusCode, 401);
  let r = await get(h, { kind: "specstd-meta" });
  assert.deepEqual(r.jsonBody, stamp);
  let c = db.calls.filter((x) => x.path === "/rest/v1/spec_std").at(-1);
  assert.equal(new URLSearchParams(c.search).get("id"), "eq.meta:current");
  assert.match(c.headers.Authorization, /service-role-key-for-tests/);
  rows = [{ state: "writing", at: "t2", commit: "c" }];
  r = await get(h, { kind: "specstd-meta", head: "1" });
  assert.deepEqual(r.jsonBody, { state: "writing", at: "t2", commit: "c" });
  rows = [];
  assert.equal((await get(h, { kind: "specstd-meta" })).jsonBody, null);
});

test("kind=specstd (bot, Gợi ý đọc bản chuẩn): cùng queryOf / rowOf với api/specstd.js, khoá dịch vụ, trang theo from, ids khi sup=1", async () => {
  const item = { value: 6, unit: null, cond: null, missing: [], suppliers: 2, ids: ["a", "b"], raw: "6", src: { n: 1 }, maker: true };
  db.override = async (req) => (req.u.pathname === "/rest/v1/spec_std" ? Response.json([{ id: "engine:QSZ13G3", hash: "h", model: "QSZ13-G3", make: "Cummins", f_cylinders: [item] }]) : null);
  const h = await fresh("requests.js");
  assert.equal((await call(h, mkReq({ query: { kind: "specstd", part: "engine", fields: "cylinders" } }))).statusCode, 401);
  assert.equal((await get(h, { kind: "specstd", part: "x", fields: "cylinders" })).statusCode, 400);
  assert.equal((await get(h, { kind: "specstd", part: "engine", fields: "cylinders", ids: "a" })).statusCode, 400);
  let r = await get(h, { kind: "specstd", part: "engine", fields: "cylinders", sup: "1", from: "1000" });
  assert.equal(r.statusCode, 200);
  assert.deepEqual(r.jsonBody, [{ id: "engine:QSZ13G3", key: "QSZ13G3", hash: "h", model: "QSZ13-G3", make: "Cummins", fields: { cylinders: [{ value: 6, unit: null, cond: null, missing: [], suppliers: 2, ids: ["a", "b"], maker: true }] } }]); // `maker` đi cùng sup=1 (man-dong-co-chinh-hang)
  const c = db.calls.filter((x) => x.path === "/rest/v1/spec_std").at(-1);
  assert.equal(c.headers.Range, "1000-1999");
  assert.match(c.headers.Authorization, /service-role-key-for-tests/);
  assert.equal(new URLSearchParams(c.search).get("part"), "eq.engine");
  r = await get(h, { kind: "specstd", part: "engine", fields: "cylinders" });
  assert.equal(r.jsonBody[0].fields.cylinders[0].ids, undefined, "không sup=1 thì không trả ids");
  // vote=1 (K2): cờ lá phiếu của Gợi ý (copy / geoBad / geoOk), không thì không trả.
  db.override = async (req) => (req.u.pathname === "/rest/v1/spec_std" ? Response.json([{ id: "engine:K", hash: "h", f_cylinders: [{ ...item, geoBad: ["a"], geoOk: ["b"] }] }]) : null);
  r = await get(h, { kind: "specstd", part: "engine", fields: "cylinders", sup: "1", vote: "1" });
  assert.deepEqual(r.jsonBody[0].fields.cylinders[0], { value: 6, unit: null, cond: null, missing: [], suppliers: 2, ids: ["a", "b"], maker: true, geoBad: ["a"], geoOk: ["b"] });
  r = await get(h, { kind: "specstd", part: "engine", fields: "cylinders", sup: "1" });
  assert.equal(r.jsonBody[0].fields.cylinders[0].geoBad, undefined);
});

test("kind=specstd full=1 (việc C bước 2, suppliers/std-ctl.mjs): CHỈ part=controller trả cả mục (raw, src); part khác xin full → 400", async () => {
  const prot = { value: "Low Oil Pressure", suppliers: 1, ids: ["smartgen"], raw: "| 1 | Low Oil Pressure | When …", src: { supplierId: "smartgen", n: 1003, row: 12 }, origin: "ctl-sheet", maker: true };
  db.override = async (req) => (req.u.pathname === "/rest/v1/spec_std" ? Response.json([{ id: "controller:HGM4020T", hash: "h", model: "HGM4020T", make: "SmartGen", f_protections: [prot] }]) : null);
  const h = await fresh("requests.js");
  for (const part of ["engine", "alternator", "genset"]) assert.equal((await get(h, { kind: "specstd", part, fields: "protections", full: "1" })).statusCode, 400, part);
  let r = await get(h, { kind: "specstd", part: "controller", fields: "protections", full: "1" });
  assert.equal(r.statusCode, 200);
  assert.deepEqual(r.jsonBody[0].fields.protections[0], prot, "full: mục nguyên vẹn");
  assert.equal(r.jsonBody[0].key, "HGM4020T");
  r = await get(h, { kind: "specstd", part: "controller", fields: "protections" });
  assert.deepEqual(r.jsonBody[0].fields.protections[0], { value: "Low Oil Pressure", suppliers: 1, origin: "ctl-sheet" }, "không full: như cũ (bỏ raw / src / ids / maker)");
});

test("R021: sandbox đang bật mà không đọc được botstatus/sandbox thì PC nhường lượt (không nhận việc sandbox có thể đang làm)", async () => {
  process.env.SANDBOX_WAKE = "1";
  try {
    db.put("analysisreq", "IB1", { requestedAt: "2026-11-13T01:00:00.000Z" });
    db.override = (req) => (req.method === "GET" && req.u.pathname === "/rest/v1/docs" && req.u.search.includes("coll=eq.botstatus") && req.u.search.includes("id=eq.sandbox") ? new Response("x", { status: 503 }) : null);
    const r = await get(await fresh("requests.js"), { kind: "all", beat: "0" });
    assert.equal(r.statusCode, 200);
    assert.equal(r.jsonBody.yieldTo, "sandbox");
    assert.deepEqual(r.jsonBody.analysis, []);
    db.override = null;
    const r2 = await get(await fresh("requests.js"), { kind: "all", beat: "0" });
    assert.equal(r2.jsonBody.yieldTo, undefined, "chưa có botstatus/sandbox (đọc được, trống) thì PC nhận việc như cũ");
  } finally { delete process.env.SANDBOX_WAKE; }
});