// R219 (soát #1417 N2): đọc bản bidprice cũ lỗi (HTTP 5xx) thì dừng cả lượt, chỉ ghi bidpricereq.error; KHÔNG ghi bidprice
// (coi lỗi là "chưa có" sẽ ghi đè mất lịch sử hậu kiểm). Mạng giả bằng globalThis.fetch, không gọi thật.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "bidprice-r219-"));
process.env.GENBID_INGEST_TOKEN_FILE = path.join(TMP, "token");
fs.writeFileSync(process.env.GENBID_INGEST_TOKEN_FILE, "tok-test\n");
process.env.GENBID_WEB = "http://stub.invalid";
process.env.GENBID_DOC_CACHE = path.join(TMP, "doc-cache");
const { answer } = await import("./bidprice-bot.mjs");
const realFetch = globalThis.fetch;
test.after(() => { globalThis.fetch = realFetch; fs.rmSync(TMP, { recursive: true, force: true }); });

test("đọc bidprice lỗi: không ghi bidprice, chỉ ghi lỗi vào bidpricereq", async () => {
  const posted = [];
  globalThis.fetch = async (url, opts = {}) => {
    const u = String(url);
    if (u.includes("/api/ingest")) { posted.push(...JSON.parse(opts.body).rows); return { ok: true, status: 200, text: async () => "ok", json: async () => ({}) }; }
    return { ok: false, status: 502, text: async () => "bad gateway", json: async () => ({}) };
  };
  const log = console.log; console.log = () => {};
  try { await answer({ key: "IB0000000001", notifyNo: "IB0000000001", basis: { kva: 100 } }, null); } finally { console.log = log; }
  assert.deepEqual(posted.map((r) => r.coll), ["bidpricereq"]);
  // Lỗi là của chính lần đọc bidprice (không phải lỗi muộn hơn ở bước tính, như khi lỗi đọc bị coi là "chưa có").
  assert.match(posted[0].data.error, /coll=bidprice&id=IB0000000001: HTTP 502/);
});
