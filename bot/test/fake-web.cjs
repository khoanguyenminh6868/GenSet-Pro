// Web giả cho finish-send.test.mjs (node --require): ghi mỗi lần POST /api/ingest vào FAKE_SENT khi FAKE_STATUS là 200,
// đọc tài liệu từ FAKE_DOCS; hẹn giờ chờ thử lại chạy ngay. Không gọi mạng.
const fs = require("fs");
const status = Number(process.env.FAKE_STATUS || 200);
const docs = JSON.parse(process.env.FAKE_DOCS || "{}");
const realTimeout = global.setTimeout;
global.setTimeout = (fn, ms, ...a) => realTimeout(fn, Math.min(ms || 0, 1), ...a);
global.fetch = async (url, init = {}) => {
  const u = new URL(url);
  if (init.method === "POST") {
    if (status === 200) fs.appendFileSync(process.env.FAKE_SENT, init.body + "\n");
    return { ok: status === 200, status, json: async () => ({}), text: async () => "web giả" };
  }
  const read = Number(process.env.FAKE_READ_STATUS || 200);
  if (read !== 200) return { ok: false, status: read };
  const d = docs[`${u.searchParams.get("coll")}/${u.searchParams.get("id")}`];
  return { ok: true, status: 200, json: async () => (d ? [{ id: u.searchParams.get("id"), data: d }] : []) };
};
