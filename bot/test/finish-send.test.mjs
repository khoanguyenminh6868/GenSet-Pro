// genbid-sync.js finish, chạy thật với web giả (fake-web.cjs): bản dịch thiếu phần không được đăng, mỗi tài liệu một dòng,
// web hỏng thì kết quả được giữ và gửi lại ở lượt sau.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const SYNC = path.join(here, "..", "genbid-hsmt", "genbid-sync.js");
const P = createRequire(import.meta.url)("../genbid-hsmt/sync-pure.js");

function setup() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "genbid-finish-"));
  fs.writeFileSync(path.join(root, ".genbid-ingest-token"), "t".repeat(40));
  return root;
}
const put = (dir, files) => {
  fs.mkdirSync(dir, { recursive: true });
  for (const [n, v] of Object.entries(files)) fs.writeFileSync(path.join(dir, n), typeof v === "string" ? v : JSON.stringify(v));
};
// status: HTTP mọi lần ghi trả về; docs: tài liệu web giả trả khi đọc ("coll/id": data).
function finish(root, work, { status = 200, docs = {}, readStatus = 200 } = {}) {
  const sent = path.join(root, "sent.jsonl");
  fs.rmSync(sent, { force: true });
  const r = spawnSync(process.execPath, ["--require", path.join(here, "fake-web.cjs"), SYNC, "finish", "--dir", work], {
    encoding: "utf8", env: { ...process.env, GENBID_ROOT: root, FAKE_SENT: sent, FAKE_STATUS: String(status), FAKE_DOCS: JSON.stringify(docs), FAKE_READ_STATUS: String(readStatus) },
  });
  const posts = fs.existsSync(sent) ? fs.readFileSync(sent, "utf8").trim().split("\n").map((l) => JSON.parse(l)) : [];
  return { out: r.stdout + r.stderr, code: r.status, posts, rows: posts.flatMap((p) => p.rows) };
}
const meta = (kind) => ({ kind, key: "IB1", notifyNo: "IB1", requestedAt: "2026-12-01T00:00:00.000Z" });
const ids = (rows) => rows.map((r) => `${r.coll}/${r.id}`);
const unsent = (root) => { const d = path.join(root, "genbid-work", "unsent"); return fs.existsSync(d) ? fs.readdirSync(d) : []; };

test("translationParts: phần thiếu theo số của part-*.txt, kết quả xếp theo số", () => {
  assert.deepEqual(P.translationParts(["part-0.txt", "part-2.txt", "part-10.txt", "result-10.json", "result-0.json", "meta.json"]),
    { have: ["result-0.json", "result-10.json"], missing: [2] });
});

test("syncTodo: giữ việc dở của lượt trước, mục mới thay mục cũ, quá hạn thì bỏ", () => {
  const now = Date.parse("2026-12-09T00:00:00Z");
  const saved = { files: [{ key: "IB1", requestedAt: "2026-12-08T00:00:00Z" }, { key: "IB2", requestedAt: "2026-12-01T00:00:00Z" }], auto: [{ notifyNo: "IB1", at: "2026-12-08T00:00:00Z" }] };
  const t = P.syncTodo(saved, [{ key: "IB3", requestedAt: "2026-12-09T00:00:00Z" }], [{ notifyNo: "IB1", bidName: "mới" }], now);
  assert.deepEqual(t.files.map((f) => f.key), ["IB1", "IB3"]);
  assert.deepEqual(t.auto, [{ notifyNo: "IB1", bidName: "mới", at: "2026-12-09T00:00:00.000Z" }]);
});

test("bản dịch thiếu phần: không đăng gì của bản dịch, yêu cầu được trả lời bằng lý do", () => {
  const root = setup(), work = path.join(root, "work");
  put(path.join(work, "translation-IB1"), { "meta.json": meta("translation"), "part-0.txt": "a", "part-1.txt": "b", "result-0.json": { sections: [] } });
  const r = finish(root, work);
  assert.deepEqual(ids(r.rows), ["translationreq/IB1"]);
  assert.match(r.rows[0].data.error, /thiếu 1\/2 phần/);
});

test("token hỏng (401): giữ kết quả để gửi lại, không coi là web từ chối", () => {
  const root = setup(), work = path.join(root, "work");
  put(path.join(work, "compare-IB1"), { "meta.json": meta("compare"), "result.json": { items: [{ status: "met" }], a: 1 } });
  finish(root, work, { status: 401 });
  assert.equal(unsent(root).length, 1);
});

test("lượt sau của cùng yêu cầu gửi được: bản cũ chưa gửi bị bỏ, không đè lên bản mới", () => {
  const root = setup(), work = path.join(root, "work");
  put(path.join(work, "compare-IB1"), { "meta.json": meta("compare"), "result.json": { items: [{ status: "met" }], a: "cũ" } });
  finish(root, work, { status: 503 });
  put(path.join(work, "compare-IB1"), { "meta.json": meta("compare"), "result.json": { items: [{ status: "met" }], a: "mới" } });
  // Bản cũ vẫn chưa gửi được ở đầu lượt này; bản mới gửi được ngay sau đó.
  finish(root, work, { status: 503 });
  assert.equal(unsent(root).length, 1);
  const up = finish(root, path.join(root, "khong-co"));
  assert.deepEqual(up.rows.filter((x) => x.coll === "compare").map((x) => x.data.result.a), ["mới"]);
});

test("TLKT tiếng Anh: đọc kết quả trên web lỗi thì giữ bản dịch, lượt sau ghép vào đúng kết quả", () => {
  const root = setup(), work = path.join(root, "work");
  put(path.join(work, "tlkt-IB1"), { "meta.json": { ...meta("tlkt"), translate: true, at: "A1" }, "result.json": { en: 1 } });
  finish(root, work, { readStatus: 500 });
  assert.equal(unsent(root).length, 1);
  const up = finish(root, path.join(root, "khong-co"), { docs: { "tlkt/IB1": { at: "A1", result: { vi: 1 } } } });
  const t = up.rows.find((x) => x.coll === "tlkt").data;
  assert.deepEqual([t.result, t.resultEn, t.resultEnAt], [{ vi: 1 }, { en: 1 }, "A1"]);
});

test("bản dịch đủ phần: đăng các phần và done", () => {
  const root = setup(), work = path.join(root, "work");
  put(path.join(work, "translation-IB1"), { "meta.json": meta("translation"), "part-0.txt": "a", "part-1.txt": "b", "result-0.json": { sections: [1] }, "result-1.json": { sections: [2] } });
  const r = finish(root, work);
  assert.deepEqual(ids(r.rows), ["translation/IB1_0", "translation/IB1_1", "translation/IB1", "translation/IB1_edit", "translationreq/IB1"]);
});

test("agent đọc thiếu: một dòng trả lời, có lý do", () => {
  const root = setup(), work = path.join(root, "work");
  put(path.join(work, "compare-IB1"), { "meta.json": meta("compare"), "result.json": { items: [{ status: "met" }], a: 1 }, "read-guard.json": { incomplete: true, error: "Chưa đọc hết" } });
  const r = finish(root, work);
  assert.deepEqual(ids(r.rows), ["comparereq/IB1"]);
  assert.equal(r.rows[0].data.error, "Chưa đọc hết");
});

test("web hỏng: giữ kết quả (không giữ thư mục tài liệu), lượt sau gửi lại", () => {
  const root = setup(), work = path.join(root, "work");
  put(path.join(work, "compare-IB1"), { "meta.json": meta("compare"), "result.json": { items: [{ status: "met" }], a: 1 }, "input.md": "tài liệu riêng" });
  const down = finish(root, work, { status: 503 });
  assert.match(down.out, /chưa gửi được/);
  assert.equal(fs.existsSync(work), false);
  assert.equal(unsent(root).length, 1);
  const up = finish(root, path.join(root, "khong-co"));
  assert.deepEqual(ids(up.rows), ["compare/IB1", "comparereq/IB1"]);
  assert.deepEqual(unsent(root), []);
});

test("gửi lại: yêu cầu đã bấm lại thì bỏ kết quả cũ", () => {
  const root = setup(), work = path.join(root, "work");
  put(path.join(work, "compare-IB1"), { "meta.json": meta("compare"), "result.json": { items: [{ status: "met" }], a: 1 } });
  finish(root, work, { status: 503 });
  const up = finish(root, path.join(root, "khong-co"), { docs: { "comparereq/IB1": { requestedAt: "2026-12-02T00:00:00.000Z" } } });
  assert.deepEqual(up.rows, []);
  assert.deepEqual(unsent(root), []);
});

test("web từ chối nội dung (400): không giữ để gửi mãi", () => {
  const root = setup(), work = path.join(root, "work");
  put(path.join(work, "compare-IB1"), { "meta.json": meta("compare"), "result.json": { items: [{ status: "met" }], a: 1 } });
  finish(root, work, { status: 400 });
  assert.deepEqual(unsent(root), []);
});
