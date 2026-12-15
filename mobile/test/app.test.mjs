import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { BRIDGE, LIST, getScript } from "../src/injected.js";
import { SHARE, nameFromHeader, safeName, tenderOfLink } from "../src/names.js";
import { render, renderSafari } from "../scripts/gen.mjs";

const ID = "bc202301-9fb0-401d-b0bf-9b7fc98b6234";
const LINK = "https://muasamcong.mof.gov.vn/api/unau/edocproxy/file/share/2604b0147d0c605f3e9d316610e1fffb84d72b12b6dfe2fe6c695fd7091ed57d";
const AGENT = "http://localhost:1234/api/download/file/browser/public";

// Trang giả: đủ DOM cho cầu nối; server = phản hồi của get-url.
function page(server = { publicKey: LINK }) {
  const posts = [], calls = [], clicked = [];
  class XMLHttpRequest extends EventTarget { open(m, u) { calls.push(["open", u]); } send() { calls.push(["send"]); } }
  class HTMLAnchorElement extends EventTarget {
    attrs = {}; href = "";
    hasAttribute(k) { return k in this.attrs; } getAttribute(k) { return this.attrs[k] ?? null; }
    click() { clicked.push(this.href); }
  }
  class U extends URL {} let n = 0; U.createObjectURL = () => `blob:x/${++n}`; U.revokeObjectURL = () => {};
  class FileReader { readAsDataURL(b) { b.arrayBuffer().then((a) => { this.result = "data:;base64," + Buffer.from(a).toString("base64"); this.onload(); }); } }
  const w = { XMLHttpRequest, HTMLAnchorElement, URL: U, Blob, FileReader, Event, ProgressEvent: Event, Response, ArrayBuffer, Map, JSON, Promise, Error, TypeError, Object, String,
    location: { href: "https://muasamcong.mof.gov.vn/web/guest/x", origin: "https://muasamcong.mof.gov.vn" }, document: new EventTarget(),
    fetch: async (u, i) => { calls.push(["fetch", String(u), i?.body]); return { status: 200, json: async () => server, text: async () => JSON.stringify(server) }; },
    ReactNativeWebView: { postMessage: (s) => posts.push(JSON.parse(s)) } };
  w.window = w; vm.createContext(w); vm.runInContext(BRIDGE, w);
  return { w, posts, calls, clicked };
}
const xhr = (w, url, type = "blob") => new Promise((done) => { const x = new w.XMLHttpRequest(); x.responseType = type; x.addEventListener("load", () => done({ ok: true, x })); x.addEventListener("error", () => done({ ok: false, x })); x.open("GET", url, true); x.send(); });

test("XHR tới Agent: lấy link công khai, giao cho app, trang nhận 200 rỗng và cú bấm link rỗng bị bỏ", async () => {
  const p = page();
  const r = await xhr(p.w, `${AGENT}?fileId=${ID}`);
  assert.equal(r.ok, true); assert.equal(r.x.status, 200);
  assert.deepEqual(p.posts, [{ type: "file", fileId: ID, name: "", url: LINK }]);
  assert.equal(p.calls.some((c) => c[0] === "send" || /1234/.test(c[1] || "")), false, "không gọi localhost");
  const a = new p.w.HTMLAnchorElement(); a.attrs.download = "x.pdf"; a.href = p.w.URL.createObjectURL(new Blob([r.x.response]));
  a.click(); assert.deepEqual(p.clicked, []); assert.equal(p.posts.length, 1);
});
test("máy chủ không cho link: thử lại 5 lần, trang nhận lỗi, app báo lỗi kèm lời máy chủ", async () => {
  const p = page({ success: false });
  p.w.setTimeout = (f) => setTimeout(f, 0); // bỏ thời gian chờ giữa các lần thử
  assert.equal((await xhr(p.w, `${AGENT}?fileId=${ID}`)).ok, false);
  assert.equal(p.calls.filter((c) => c[0] === "fetch").length, 5);
  assert.equal(p.posts[0].type, "error"); assert.match(p.posts[0].message, /HTTP 200: \{"success":false\}/);
});
test("chức năng khác của Agent (ký số, nộp thầu): báo cần máy tính, không gọi gì", async () => {
  const p = page();
  assert.equal((await xhr(p.w, "http://localhost:1234/api/sign")).ok, false);
  assert.deepEqual(p.posts, [{ type: "unsupported", path: "/api/sign" }]); assert.equal(p.calls.some((c) => c[0] === "fetch"), false);
});
test("danh sách tab Hồ sơ mời thầu (lcnt_tbmt_hsmt): ghi phản hồi để báo khi máy chủ không trả tệp", () => {
  const hsmt = (text) => {
    const p = page(), x = new p.w.XMLHttpRequest();
    x.open("POST", "/o/egp-portal-contractor-selection-v2/services/lcnt_tbmt_hsmt?token=abc"); x.send("{}");
    x.status = 200; x.responseText = text; x.dispatchEvent(new Event("loadend"));
    return p.w.__vnegpHsmt;
  };
  assert.equal(JSON.stringify(hsmt('{"success":false}')), JSON.stringify({ status: 200, files: false, said: '{"success":false}' }));
  assert.equal(hsmt('{"bidoInvitationFiles":[{"fileId":"x","fileName":"Bản vẽ.pdf"}]}').files, true);
});
test("XHR và fetch khác đi nguyên như cũ; fetch tới Agent cũng được đổi", async () => {
  const p = page();
  const x = new p.w.XMLHttpRequest(); x.open("GET", "/o/abc"); x.send();
  assert.deepEqual(p.calls, [["open", "/o/abc"], ["send"]]);
  await p.w.fetch("/o/y"); assert.equal(p.calls.at(-1)[1], "/o/y");
  assert.equal((await p.w.fetch(`${AGENT}?fileId=${ID}`)).status, 200); assert.equal(p.posts[0].url, LINK);
});
test("tệp trang tự dựng (Tải TBMT) chuyển nội dung sang app; link thường vẫn bấm được", async () => {
  const p = page();
  const a = new p.w.HTMLAnchorElement(); a.attrs.download = "\nThông báo mời thầu.pdf"; a.href = p.w.URL.createObjectURL(new Blob(["%PDF-"]));
  a.click(); await new Promise((r) => setTimeout(r, 20));
  assert.equal(Buffer.from(p.posts[0].base64, "base64").toString(), "%PDF-"); assert.equal(safeName(p.posts[0].name), "Thông báo mời thầu.pdf");
  const l = new p.w.HTMLAnchorElement(); l.href = "https://muasamcong.mof.gov.vn/x"; l.click(); assert.deepEqual(p.clicked, [l.href]);
});
test("tên tệp và link", () => {
  assert.equal(nameFromHeader({ "Content-Disposition": "attachment; filename*=UTF-8''20261013101339276_M%E1%BB%A5c%203.docx" }), "Mục 3.docx");
  assert.equal(safeName("../a/b:c?.pdf"), "_a_b_c_.pdf"); assert.equal(safeName(""), "tai-lieu");
  const long = safeName("Ư".repeat(200) + ".docx"); assert.ok(Buffer.byteLength(long) < 250 && long.endsWith(".docx"));
  assert.ok(SHARE.test(LINK)); assert.ok(!SHARE.test(LINK.replace("mof.gov.vn", "mof.gov.vn.evil.com"))); assert.ok(!SHARE.test(LINK + "/../x"));
});
test("src/generated.js còn mới (cũ thì chạy npm run gen); script chèn đúng cú pháp", () => {
  assert.equal(fs.readFileSync(new URL("../src/generated.js", import.meta.url), "utf8").replace(/\r\n/g, "\n"), render());
  const safari = fs.readFileSync(new URL("../../web/vnegp.user.js", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  assert.equal(safari, renderSafari()); new vm.Script(safari);
  new vm.Script(LIST); new vm.Script(getScript({ id: ID, name: `a"b'\n.pdf` }));
  assert.ok(fs.existsSync(new URL("../assets/icon.png", import.meta.url)));
});
test("link mở app: chỉ nhận trang muasamcong", () => {
  const u = "https://muasamcong.mof.gov.vn/web/guest/contractor-selection?id=1&step=tbmt";
  assert.equal(tenderOfLink("genbidvnegp://goi?url=" + encodeURIComponent(u)), u);
  for (const x of ["https://evil.com/", "https://muasamcong.mof.gov.vn.evil.com/", "javascript:alert(1)"]) assert.equal(tenderOfLink("genbidvnegp://goi?url=" + encodeURIComponent(x)), null);
  assert.equal(tenderOfLink(null), null);
});
