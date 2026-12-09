// fetchFiles của genbid-sync.js cho gói có thông báo sửa đổi (req.fresh), với trang, GenBid-HSMT và Publish giả: không tải
// được tệp mới thì không đăng gì đè lên tệp cũ. Hai hàm được cắt từ mã nguồn (genbid-sync.js chạy ngay khi require).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const src = fs.readFileSync(new URL("../genbid-hsmt/genbid-sync.js", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const cut = (head) => { const i = src.indexOf(head); assert.ok(i >= 0, head); return src.slice(i, src.indexOf("\n}\n", i) + 3); };
const make = new Function("deps", `const { fs, path, ps, snippet, saveTbmtPdf, DOWNLOADS, ROOT } = deps;
  const opt = () => undefined, okTenderUrl = () => true, isDecisionFile = (n) => n === "QD.pdf";
  let agentStarted = true; class Captcha extends Error {}
  ${cut("function setAside(")}
  ${cut("async function fetchFiles(")}
  return { fetchFiles, setAside, Captcha };`);

// download: tên tệp GenBid-HSMT "tải" được; publish: mã thoát của Publish; tbmt: lỗi ném khi lưu thông báo mời thầu.
function setup(o = {}) {
  const { download = [], publish = 0, listed = "moi.pdf" } = o;
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "genbid-fetch-"));
  const DOWNLOADS = path.join(root, "GenBid-HSMT"), dir = path.join(DOWNLOADS, "IB1"), published = [];
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "cu.pdf"), "cũ");
  const put = (d, n) => { fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, n), "x"); };
  const m = make({
    fs, path, DOWNLOADS, ROOT: root,
    snippet: async () => ({ files: [{ id: "1", name: listed }] }),
    saveTbmtPdf: async (_p, d) => { const e = o.tbmt; if (e) throw e; put(d, "TBMT.pdf"); return true; },
    ps: (script, args) => {
      if (script === "GenBid-HSMT.ps1") { for (const n of download) put(dir, n); return 0; }
      const from = args.includes("-Src") ? args[args.indexOf("-Src") + 1] : dir;
      published.push({ files: fs.existsSync(from) ? fs.readdirSync(from).sort() : [], reason: args.includes("-Reason") });
      return publish;
    },
  });
  const req = { key: "IB1", sourceUrl: "u", requestedAt: "t", fresh: true };
  const run = () => m.fetchFiles({ goto: async () => {} }, req);
  return { run, req, published, put: (n) => put(dir, n), files: () => fs.readdirSync(dir).sort(),aside: () => fs.existsSync(path.join(DOWNLOADS + "-cu", "IB1")), m };
}

test("bản sửa đổi không tải được tệp nào: không đăng tệp nào, giữ tệp cũ, để Sync sau làm lại", async () => {
  const t = setup();
  const line = await t.run();
  assert.deepEqual(t.published, [{ files: [], reason: true }]);
  assert.deepEqual(t.files(), ["cu.pdf"]);
  assert.equal(t.req.retry, true);
  assert.match(line, /0\/1 tệp của bản sửa đổi/);
});

test("tải được: đăng đúng tệp mới, bỏ bản cũ", async () => {
  const t = setup({ download: ["moi.pdf"] });
  await t.run();
  assert.deepEqual(t.published, [{ files: ["TBMT.pdf", "moi.pdf"], reason: false }]);
  assert.deepEqual(t.files(), ["TBMT.pdf", "moi.pdf"]);
  assert.equal(t.aside(), false);
  assert.equal(t.req.retry, undefined);
});

test("đăng lỗi: trả tệp cũ về, để Sync sau làm lại", async () => {
  const t = setup({ download: ["moi.pdf"], publish: 1 });
  await t.run();
  assert.deepEqual(t.files(), ["cu.pdf"]);
  assert.equal(t.req.retry, true);
});

test("lỗi giữa chừng (trang, xác minh): tệp cũ về chỗ cũ", async () => {
  const t = setup({ download: ["moi.pdf"], tbmt: new Error("trang lỗi") });
  await t.run();
  assert.deepEqual(t.files(), ["cu.pdf"]);
  // Captcha là lớp của mỗi lần dựng: ném đúng lớp đó từ trong chính lượt này.
  let Captcha;
  const c = setup({ download: ["moi.pdf"], get tbmt() { return new Captcha("x"); } });
  Captcha = c.m.Captcha;
  await assert.rejects(c.run(), Captcha);
  assert.deepEqual(c.files(), ["cu.pdf"]);
});

test("trang chỉ còn quyết định phê duyệt: dấu tải thiếu của lượt trước bị xoá trước khi đăng thông báo mời thầu", async () => {
  const t = setup({ listed: "QD.pdf" });
  t.req.fresh = false;
  t.put(".thieu.part");
  await t.run();
  assert.deepEqual(t.published, [{ files: ["TBMT.pdf", "cu.pdf"], reason: false }]);
});

test("bản cũ còn nằm riêng từ lượt dở: lấy lại, không xoá", () => {
  const t = setup();
  t.m.setAside("IB1");          // lượt trước chết giữa chừng, không settle
  const settle = t.m.setAside("IB1");
  settle(false);
  assert.deepEqual(t.files(), ["cu.pdf"]);
});
