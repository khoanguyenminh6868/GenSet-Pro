// Lượt chủ đầu tư sập ngày 13/12/2026: bấm kết quả quá 30 giây thì lỗi được bắt, nhưng lệnh chờ phản hồi (45 giây) hết giờ sau đó không ai bắt
// → "unhandled rejection", sập tiến trình, mất dấu của lượt, để lại trình duyệt mồ côi. Chạy thân hàm THẬT trong `vm`, trang giả, giờ rút ngắn.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { createRequire } from "node:module";
const P = createRequire(import.meta.url)("../genbid-hsmt/sync-pure.js");
const SRC = fs.readFileSync(new URL("../genbid-hsmt/genbid-sync.js", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const fnSrc = (name) => { const m = SRC.match(new RegExp(`^(?:async )?function ${name}\\(`, "m")); assert.ok(m, name); return SRC.slice(m.index, SRC.indexOf("\n}\n", m.index) + 3); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const plain = (x) => JSON.parse(JSON.stringify(x));

// fail(mã) = "click" (bấm kết quả quá giờ) | "fill" (điền ô tìm lỗi) | "" (trang trả "không có mã này").
function env({ codes, fail, die = null }) {
  const calls = { posts: [], logs: [], closed: 0, waits: 0 };
  let code = "";
  const el = (kind) => ({
    first: () => el(kind), last: () => el(kind), locator: () => el(kind), filter: () => el(kind), count: async () => 1,
    fill: async (v) => { code = v; if (fail(code) === "fill") throw new Error("locator.fill: Timeout 30000ms exceeded."); },
    press: async () => {},
    click: async () => { if (kind === "card" && fail(code) === "click") { await sleep(5); throw new Error("locator.click: Timeout 30000ms exceeded."); } },
  });
  const page = {
    on: () => {}, goto: async () => {}, url: () => "u", waitForTimeout: async () => {}, waitForLoadState: async () => {},
    getByText: () => el("menu"), locator: (s) => el(/^h[24]/.test(s) ? "card" : "box"),
    waitForResponse: (match) => {
      if (String(match).includes("lookup-orgInfo") && fail(codes[calls.waits++] ?? "") !== "fill") {
        return sleep(1).then(() => ({ json: async () => ({ ebidOrgInfos: fail(code) === "click"
          ? { content: [{ orgCode: `vn${code}`, orgFullname: "Đơn vị A" }], totalElements: 1, totalPages: 1, last: true }
          : { content: [], totalElements: 0, totalPages: 0, last: true } }) }));
      }
      return sleep(20).then(() => { throw new Error("page.waitForResponse: Timeout 45000ms exceeded."); }); // hết giờ SAU khi thao tác đã ném lỗi
    },
  };
  class SiteStop extends Error {}
  let round = {};
  const sandbox = {
    ...P, SiteStop, Date, Object, process: { env: {} }, os: { hostname: () => "MAY" }, setTimeout: (f) => setTimeout(f, 0),
    opt: (k) => ({ force: true, host: "MAY" })[k], readJson: () => ({}), writeJson: () => {}, now: () => "2026-12-13T00:00:00Z", log: (s) => calls.logs.push(s),
    INVESTOR_FILE: "i", SCHEDULE_FILE: "s", INVESTOR_LIST_URL: "l", INVESTOR_GAP_MS: 0, challenged: async () => false,
    doc: async () => round, allDocs: async () => [], investorCodes: async () => codes, investorMark: (c) => P.investorMarkOf("khoa-thu", c),
    investorTargets: (list) => list, yieldPending: () => false, apiGet: async () => null, pendingFiles: async () => [],
    openBrowser: async () => ({ page, ctx: { close: async () => { calls.closed++; } } }),
    post: async (rows) => {
      for (const r of rows) if (r.coll === "investorround") { calls.posts.push(plain(r.data)); round = r.data; }
      if (die && calls.posts.length === die) throw new Error("web lỗi 500");
    },
  };
  vm.createContext(sandbox);
  vm.runInContext(`class MorePages extends Error {}\n${fnSrc("investorOne")}\n${fnSrc("runInvestors")}`, sandbox);
  return { calls, run: async () => {
    const bad = [], on = (e) => bad.push(e.message);
    process.on("unhandledRejection", on);
    try { const line = await vm.runInContext("runInvestors()", sandbox); await sleep(60); return { line, bad }; }
    finally { process.off("unhandledRejection", on); }
  } };
}
const mark = (c) => P.investorMarkOf("khoa-thu", c);
const codes = (n) => Array.from({ length: n }, (_, i) => `01000000${String(i).padStart(2, "0")}`);

test("bấm kết quả quá giờ rồi lệnh chờ hết giờ sau đó: chỉ là lỗi của mã đó, lượt chạy tiếp, trình duyệt đóng", async () => {
  const list = codes(3), e = env({ codes: list, fail: (c) => (c === list[1] ? "click" : "") });
  const { line, bad } = await e.run();
  assert.deepEqual(bad, []);
  assert.match(line, /không có trên muasamcong 2,.*lỗi 1, còn 0/);
  assert.equal(e.calls.closed, 1);
  const last = e.calls.posts.at(-1);
  assert.deepEqual(Object.keys(last.tried), [mark(list[1])]);
  assert.deepEqual(Object.keys(last.skipped).sort(), [mark(list[0]), mark(list[2])].sort());
});

test("điền ô tìm lỗi rồi lệnh chờ danh sách hết giờ sau đó: cũng không sập", async () => {
  const list = codes(2), e = env({ codes: list, fail: (c) => (c === list[0] ? "fill" : "") });
  const { line, bad } = await e.run();
  assert.deepEqual(bad, []);
  assert.match(line, /lỗi 1, còn 0/);
});

test("ba mã chậm liên tiếp vẫn dừng lượt", async () => {
  const e = env({ codes: codes(6), fail: () => "click" });
  const { line, bad } = await e.run();
  assert.deepEqual(bad, []);
  assert.match(line, /lỗi 3, còn 3; 3 mã lỗi liên tiếp, dừng lượt/);
  assert.equal(e.calls.closed, 1);
});

test("dấu ghi dần mỗi 10 mã, giữ khoá của lượt; ghi giữa lượt lỗi thì lượt vẫn chạy và cuối lượt ghi đủ", async () => {
  const list = codes(25);
  for (const die of [null, 2]) { // lần ghi thứ 2 = lần ghi dấu giữa lượt đầu tiên (thứ 1 là ghi khoá)
    const e = env({ codes: list, fail: () => "", die });
    const { bad } = await e.run();
    assert.deepEqual(bad, []);
    assert.deepEqual(e.calls.posts.map((p) => Object.keys(p.skipped || {}).length), [0, 10, 20, 25]);
    for (const p of e.calls.posts.slice(1, 3)) { assert.equal(p.host, "MAY"); assert.equal(p.leaseUntil, e.calls.posts[0].leaseUntil); }
    assert.equal(e.calls.logs.some((l) => /Chưa ghi được dấu giữa lượt/.test(l)), die === 2);
  }
});

test("mọi lệnh chờ tạo trước thao tác trong genbid-sync.js đều có .catch phụ ngay sau; không nuốt lỗi chung", () => {
  const lines = SRC.split("\n"), bad = [];
  let n = 0;
  lines.forEach((l, i) => {
    const m = l.match(/\bconst (\w+) = page\.waitFor(?:Response|Request|Event)\(/);
    if (!m) return;
    n++;
    if (!lines.slice(i + 1, i + 5).some((x) => x.includes(`${m[1]}.catch(() => {});`))) bad.push(`${i + 1}: ${l.trim()}`);
  });
  assert.ok(n >= 11, `thấy ${n} lệnh chờ`);
  assert.deepEqual(bad, []);
  assert.doesNotMatch(SRC, /process\.on\(\s*["']unhandledRejection/);
});
