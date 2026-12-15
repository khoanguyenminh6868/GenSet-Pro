// Thử lại khi lỗi mạng của runner (điều phối 13/12/2026, lượt 10 / 12 giai đoạn 2 Keypower hỏng vì ConnectTimeout trên runner
// GitHub trong khi web trả 200 từ máy khác): chỉ hết giờ / đứt kết nối mới thử lại (30 → 60 → 120 → 300 s, tối đa 5 lần mỗi
// địa chỉ); 401 / 403 / 429 vẫn dừng ngay; 3 tờ liền hết lượt thử thì kết thúc lượt. Máy chủ giả cắt kết nối (UND_ERR_SOCKET).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import http from "node:http";
import { spawn } from "node:child_process";
import { isNetErr, withNetRetry, NetGiveUp, NET_WAITS, NET_CODES } from "./ocr-sheets-net.mjs";

const RUN = fileURLToPath(new URL("./ocr-sheets-run.mjs", import.meta.url));
const netErr = (code) => Object.assign(new TypeError("fetch failed"), { cause: Object.assign(new Error(code), { code }) });

test("only connect-timeout / connection-drop errors count as network errors", () => {
  for (const c of ["UND_ERR_CONNECT_TIMEOUT", "ECONNRESET", "ETIMEDOUT", "EAI_AGAIN", "UND_ERR_SOCKET"]) assert.ok(isNetErr(netErr(c)), c);
  assert.ok(isNetErr(Object.assign(new Error("x"), { code: "ECONNRESET" })));
  for (const c of ["ECONNREFUSED", "ENOTFOUND", "UND_ERR_HEADERS_TIMEOUT"]) assert.ok(!isNetErr(netErr(c)), c);
  assert.ok(!isNetErr(new Error("403 ở x")));
  assert.ok(!isNetErr(Object.assign(new Error("timeout"), { name: "TimeoutError" })));
  assert.deepEqual(NET_WAITS, [30000, 60000, 120000, 300000]);
  assert.equal(NET_CODES.length, 5);
});

test("withNetRetry waits 30 / 60 / 120 / 300 s, gives up after 5 tries, passes other errors through at once", async () => {
  const waited = [];
  let n = 0;
  await assert.rejects(withNetRetry(async () => { n++; throw netErr("UND_ERR_CONNECT_TIMEOUT"); }, { url: "u", sleep: async (ms) => { waited.push(ms); } }),
    (e) => e instanceof NetGiveUp && e.tries === 5 && e.code === "UND_ERR_CONNECT_TIMEOUT" && /hết 5 lần thử kết nối/.test(e.message));
  assert.equal(n, 5); assert.deepEqual(waited, [30000, 60000, 120000, 300000]);
  n = 0;
  assert.equal(await withNetRetry(async () => { if (++n < 3) throw netErr("ECONNRESET"); return "ok"; }, { sleep: async () => {} }), "ok");
  assert.equal(n, 3);
  n = 0;
  const other = new Error("403 ở x");
  await assert.rejects(withNetRetry(async () => { n++; throw other; }, { sleep: async () => {} }), (e) => e === other);
  assert.equal(n, 1);
});

// Máy chủ giả: plan(url, lần gọi thứ mấy của url) → "drop" (cắt kết nối) | số mã HTTP | chuỗi thân trả lời.
async function runner(queue, plan) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "net-")), hits = {};
  const server = http.createServer((q, s) => {
    const k = (hits[q.url] = (hits[q.url] ?? 0) + 1), a = plan(q.url, k, server.address().port);
    if (a === "drop") { q.socket.destroy(); return; }
    if (typeof a === "number") { s.statusCode = a; s.end(); return; }
    s.end(a);
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  try {
    fs.writeFileSync(path.join(dir, "queue.txt"), queue.join("\n") + "\n");
    let log = "";
    const code = await new Promise((res) => {
      const p = spawn(process.execPath, [RUN, "--ncc", "keypower", "--queue", path.join(dir, "queue.txt"), "--out", dir, "--delay", "0"],
        { env: { ...process.env, OCR_SITE_BASE: `http://127.0.0.1:${server.address().port}`, OCR_NET_WAITS: "0.01,0.01,0.01,0.01" } });
      p.stdout.on("data", (d) => { log += d; }); p.stderr.on("data", (d) => { log += d; });
      p.on("exit", res);
    });
    const status = JSON.parse(fs.readFileSync(path.join(dir, "_status.json"), "utf8"));
    const sheets = fs.readdirSync(dir).filter((f) => /^p\d+\.json$/.test(f));
    return { code, hits, log, status, sheets };
  } finally { server.close(); fs.rmSync(dir, { recursive: true, force: true }); }
}
const sitemap = (port, ids) => `<urlset>${ids.map((id) => `<url><loc>http://127.0.0.1:${port}/kp-x_${id}.html</loc></url>`).join("")}</urlset>`;
const IDS = ["p5", "p6", "p7", "p8", "p9", "p10"];

test("a dropped connection is retried: sitemap and page answer on the 3rd try, the run goes on (exit 0)", async () => {
  const r = await runner(["p5"], (u, k, port) => (k <= 2 ? "drop" : u === "/sitemap.xml" ? sitemap(port, IDS) : 404));
  assert.equal(r.code, 0, r.log);
  assert.deepEqual(r.hits, { "/sitemap.xml": 3, "/kp-x_p5.html": 3 });
  assert.deepEqual(r.status.failed, [{ id: "p5", why: "trang máy trả 404" }]);
  assert.equal(r.status.error, undefined); assert.equal(r.status.stop, null);
  assert.match(r.log, /lỗi mạng UND_ERR_SOCKET ở .*sitemap\.xml \(lần 1\)/);
});

test("3 sheets in a row out of tries end the run, keep the sheets read, exit 1 when none was read; no sheet JSON for them", async () => {
  const r = await runner(IDS, (u, k, port) => (u === "/sitemap.xml" ? sitemap(port, IDS) : "drop"));
  assert.equal(r.code, 1, r.log);
  assert.deepEqual(r.hits, { "/sitemap.xml": 1, "/kp-x_p5.html": 5, "/kp-x_p6.html": 5, "/kp-x_p7.html": 5 });
  assert.deepEqual(r.status.failed.map((f) => f.id), ["p5", "p6", "p7"]);
  assert.ok(r.status.failed.every((f) => /^hết 5 lần thử kết nối \(UND_ERR_SOCKET\)/.test(f.why)));
  assert.match(r.status.error, /^3 tờ liền hết lượt thử kết nối/);
  assert.deepEqual(r.sheets, []); // lượt sau đọc lại các tờ này
});

test("a sheet answered (even 404) resets the run of network failures", async () => {
  const r = await runner(IDS, (u, k, port) => (u === "/sitemap.xml" ? sitemap(port, IDS) : ["/kp-x_p7.html", "/kp-x_p10.html"].includes(u) ? 404 : "drop"));
  assert.deepEqual(Object.keys(r.hits).length, 7); // sitemap + 6 trang, không kết thúc sớm
  assert.doesNotMatch(r.status.error, /tờ liền/);
  // Không đọc được tờ nào mà có tờ hết lượt thử kết nối → vẫn là lượt hỏng vì mạng.
  assert.equal(r.code, 1, r.log); assert.equal(r.status.error, "UND_ERR_SOCKET");
  assert.deepEqual(r.status.failed.map((f) => f.id), IDS);
});

test("a single sheet out of tries with nothing read: the run still fails (exit 1, status.error = network code)", async () => {
  const r = await runner(["p5"], (u, k, port) => (u === "/sitemap.xml" ? sitemap(port, IDS) : "drop"));
  assert.equal(r.code, 1, r.log);
  assert.deepEqual(r.hits, { "/sitemap.xml": 1, "/kp-x_p5.html": 5 });
  assert.equal(r.status.error, "UND_ERR_SOCKET");
});

test("403 after a dropped connection still stops the whole run at once (exit 3), no further retry", async () => {
  const r = await runner(["p5", "p6"], (u, k, port) => (u === "/sitemap.xml" ? sitemap(port, IDS) : k === 1 ? "drop" : 403));
  assert.equal(r.code, 3, r.log);
  assert.deepEqual(r.hits, { "/sitemap.xml": 1, "/kp-x_p5.html": 2 });
  assert.match(r.status.stop, /^403 ở /);
});

test("sitemap out of tries: run ends with the network code, exit 1", async () => {
  const r = await runner(["p5"], () => "drop");
  assert.equal(r.code, 1, r.log);
  assert.deepEqual(r.hits, { "/sitemap.xml": 5 });
  assert.equal(r.status.error, "UND_ERR_SOCKET"); assert.equal(r.status.stop, null);
});
