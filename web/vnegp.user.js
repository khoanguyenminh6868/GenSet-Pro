// ==UserScript==
// @name         GenBid VNeGP
// @description  Tải tệp muasamcong trên iPhone (Safari) và Android (Firefox, Edge), không cần VNeGP Client Agent
// @version      1.0.8
// @match        https://muasamcong.mof.gov.vn/*
// @run-at       document-start
// @inject-into  page
// @noframes
// @updateURL    https://genset-pro-web.vercel.app/vnegp.user.js
// @downloadURL  https://genset-pro-web.vercel.app/vnegp.user.js
// ==/UserScript==
// TỆP SINH RA (cd mobile && npm run gen), đừng sửa tay.
// Bản cho Safari trên iPhone (tiện ích Userscripts), thay phần giao diện của app: npm run gen ghép tệp này TRƯỚC page/bridge.js
// thành web/vnegp.user.js. Tệp công khai: chuyển Safari tới link tải (máy chủ trả "attachment" nên trang đứng yên, Safari hỏi Tải về).
// Nhiều tệp cùng lúc: Safari chỉ giữ một câu hỏi, nên tệp sau hiện thành nút trong bảng để bấm từng cái.
// Android (Firefox + Violentmonkey, Edge + Tampermonkey): chuyển tới link thì Firefox mở PDF trong trình xem và bỏ trang gói,
// nên ở đó tải nội dung về (cùng gốc muasamcong) rồi lưu bằng link blob có tên tệp, lần lượt từng tệp (thử ở job firefox của CI).
// Firefox Android LUÔN mở PDF trong trình xem (thẻ mới, có nút Download; Mozilla không cho tắt), kể cả blob octet-stream:
// trang gói vẫn ở thẻ cũ. Kiểu octet-stream giữ lại cho trình duyệt khác (Edge) tải thẳng.
(function () {
  if (window.__vnegp) return;
  window.__vnegpSafari = true; // bridge.js: để Safari tự tải tệp trang dựng ra ("Tải TBMT")
  const SHARE = /^https:\/\/muasamcong\.mof\.gov\.vn\/api\/unau\/edocproxy\/file\/share\/[0-9a-f]{32,128}$/i;
  const ANDROID = /Android/i.test(navigator.userAgent), WHERE = ANDROID ? "thư mục Tải xuống (Download)" : "mục Tải về của Safari và trong app Tệp";
  let last = 0, ui, warned = false, queue = Promise.resolve();
  const el = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };

  function build() {
    if (ui) return ui;
    const host = el("div"); host.id = "vnegp-safari";
    const root = host.attachShadow({ mode: "open" });
    const css = el("style", `*{box-sizing:border-box;font:600 15px/1.35 -apple-system,system-ui,sans-serif}
      .open{position:fixed;right:12px;bottom:calc(16px + env(safe-area-inset-bottom));z-index:2147483646}
      button,a.b{min-height:44px;padding:10px 14px;border-radius:10px;border:1px solid #e9a20c;background:#f9b31d;color:#1b1b19;text-decoration:none;display:inline-flex;align-items:center;flex:none}
      button:disabled{opacity:.5}.plain{background:#fff;border-color:#d5d5ce}
      .panel{position:fixed;left:0;right:0;bottom:0;max-height:75vh;overflow:auto;background:#fff;color:#1b1b19;z-index:2147483647;border-radius:16px 16px 0 0;box-shadow:0 -4px 24px #0005;padding:12px 14px calc(16px + env(safe-area-inset-bottom))}
      .row{display:flex;gap:10px;align-items:center;justify-content:space-between;padding:8px 0;border-top:1px solid #e4e4de}
      .head{border:0}.n{font-weight:400;overflow-wrap:anywhere}.note{font-weight:400;color:#63635e;padding:8px 0}[hidden]{display:none!important}`);
    const open = el("button", "Tệp của gói", "open"), panel = el("div", "", "panel"); panel.hidden = true;
    const head = el("div", "", "row head"), title = el("span", "Tệp của gói"), close = el("button", "Đóng", "plain");
    const note = el("div", "", "note"), list = el("div");
    head.append(title, close); panel.append(head, note, list); root.append(css, open, panel);
    document.body.appendChild(host);
    close.onclick = () => { panel.hidden = true; };
    ui = { open, panel, title, note, list, show(t) { note.textContent = t; panel.hidden = false; } };
    open.onclick = async () => {
      title.textContent = "Tệp của gói"; list.replaceChildren(); ui.show("Đang đọc danh sách tệp…"); open.disabled = true;
      let r; try { r = await window.__vnegpList(); } catch (e) { r = { files: [], error: String((e && e.message) || e) }; }
      open.disabled = false; title.textContent = `Tệp gói ${r.notifyNo || ""}`;
      note.textContent = r.files.length ? `${r.warning ? r.warning + " " : ""}Bấm Tải từng tệp. Tệp nằm ở ${WHERE}.`
        : `${r.error || "Không thấy tệp nào."} Mở mục "Thông báo mời thầu" của gói rồi bấm lại.`;
      for (const f of r.files) {
        const row = el("div", "", "row"), b = el("button", "Tải");
        b.onclick = async () => { b.disabled = true; last = 0; await window.__vnegp.get(f.id, f.name); b.disabled = false; };
        row.append(el("span", f.name, "n"), b); list.append(row);
      }
    };
    return ui;
  }
  function ready(m) { // tệp thứ hai trở đi trong 5 giây: để thành nút
    const u = build(), row = el("div", "", "row"), a = el("a", "Tải", "b");
    if (u.panel.hidden) { u.list.replaceChildren(); u.title.textContent = "Tệp chờ tải"; }
    a.href = m.url; row.append(el("span", m.name || `Tệp ${u.list.children.length + 2}`, "n"), a); u.list.append(row);
    u.show("Safari tải từng tệp một. Bấm Tải cho các tệp còn lại.");
  }
  function fileName(m, res) { // tên trang đưa, không thì tên máy chủ trả (bỏ dấu thời gian đầu tên như app)
    if (m.name) return m.name;
    const h = res.headers.get("content-disposition") || "", x = /filename\*=UTF-8''([^;]+)/i.exec(h) || /filename="?([^";]+)"?/i.exec(h);
    let n = x ? x[1] : ""; try { n = decodeURIComponent(n); } catch (e) { /* giữ nguyên */ }
    return n.trim().replace(/^\d{12,17}_(?=.)/, "") || "tai-lieu";
  }
  function saveBlob(b, name) {
    const href = URL.createObjectURL(new Blob([b], { type: "application/octet-stream" })), a = el("a");
    a.href = href; a.download = name; a.__vnegpOwn = true; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(href), 60000);
  }
  // bridge.js hỏi trước khi để trình duyệt mở link blob trang tự dựng ("Tải TBMT"): Android lưu lại thành tệp tải về.
  if (ANDROID) window.__vnegpSaveLink = (a, b) => { if (a.__vnegpOwn || !b) return false; saveBlob(b, a.getAttribute("download") || "tai-lieu"); return true; };
  async function save(m) { // Android: tải về rồi lưu, trang gói đứng yên
    const u = build(), prev = u.panel.hidden; u.show(`Đang tải ${m.name || "tệp"}…`);
    try {
      const res = await fetch(m.url);
      if (!res.ok) throw new Error(`máy chủ trả mã ${res.status}`);
      const name = fileName(m, res); saveBlob(await res.blob(), name);
      u.show(`Đã lưu ${name} vào ${WHERE}.`); if (prev) setTimeout(() => { u.panel.hidden = true; }, 4000);
    } catch (e) { u.show(`Không tải được ${m.name || "tệp"}: ${(e && e.message) || e}`); }
  }
  window.ReactNativeWebView = { postMessage(s) {
    const m = JSON.parse(s);
    if (m.type === "file") {
      if (!SHARE.test(m.url)) return alert("GenBid VNeGP: link tải không phải của muasamcong.");
      if (ANDROID) { queue = queue.then(() => save(m)); return; }
      if (Date.now() - last < 5000) return ready(m);
      last = Date.now(); location.href = m.url;
    } else if (m.type === "error") alert(`Không tải được tệp${m.name ? " " + m.name : ""}: ${m.message}`);
    else if (m.type === "unsupported" && !warned) { warned = true; alert("Chức năng này (ký số, nộp hồ sơ dự thầu…) cần VNeGP Client Agent trên máy tính Windows."); }
  } };
  // Nút chỉ hiện ở trang chi tiết gói (trang đổi địa chỉ không tải lại nên phải xem lại đều).
  const tick = () => { if (!document.body) return; const on = /[?&]notifyNo=[A-Z]{2}\d/.test(location.search); if (on || ui) build().open.hidden = !on; };
  document.addEventListener("DOMContentLoaded", tick); setInterval(tick, 1000);
})();
// Chạy trong trang muasamcong, TRƯỚC mã của trang (WebView injectedJavaScriptBeforeContentLoaded). Thay phần "tải tệp" của
// VNeGP Client Agent: trang gọi http://localhost:1234/api/download/file/browser/public?fileId=…, điện thoại không có Agent,
// nên lệnh đó được đổi sang đường tải công khai của chính trang (hàm downloadFilePub của trang chủ: POST
// /o/egp-portal-home/services/public/file/get-url → link /api/unau/edocproxy/file/share/<mã>). App tải link đó về máy.
// Đã đối chiếu 15/12/2026: 10 tệp (docx, doc, pdf, rar, zip; tới 129 MB) trùng MD5 với bản tải qua Agent.
// App nhận tệp này dưới dạng CHUỖI (npm run gen → src/generated.js): Hermes bản phát hành không giữ mã nguồn hàm, toString() trả "[bytecode]".
(function () {
  if (window.__vnegp) return;
  const AGENT = /^https?:\/\/(localhost|127\.0\.0\.1):1234(\/|$)/i;
  const FILE = /^\/api\/download\/file\/browser\/public$/;
  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const post = (m) => window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify(m));
  const realFetch = window.fetch.bind(window);

  // Máy chủ có lúc trả 200 mà thiếu publicKey, có lúc trả cả trang HTML (chặn tạm khi bị gọi dồn: job firefox 15/12/2026,
  // cùng tệp lượt khác lấy được): thử lại 5 lần, chờ 2, 4, 8, 16 giây.
  async function linkOf(fileId) {
    let status = 0, said = "";
    for (let i = 0; i < 5; i++) {
      if (i) await new Promise((ok) => setTimeout(ok, 1000 * 2 ** i));
      const r = await realFetch("/o/egp-portal-home/services/public/file/get-url", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ fileId, responseUrl: true }),
      });
      const t = await r.text().catch(() => ""); let j = null; try { j = JSON.parse(t); } catch (e) { /* không phải JSON */ }
      if (j && j.publicKey) return j.publicKey;
      status = r.status; said = /^\s*</.test(t) ? "máy chủ trả trang web thay cho link, có thể đang chặn tạm" : t.replace(/\s+/g, " ").slice(0, 120);
    }
    throw new Error(`muasamcong không cho link tải công khai của tệp này (HTTP ${status}${said ? ": " + said : ""}). Đợi vài phút rồi bấm Tải lại.`);
  }
  // Lấy link rồi giao cho app tải. Trả true khi đã giao.
  async function get(fileId, name) {
    try { post({ type: "file", fileId, name: name || "", url: await linkOf(fileId) }); return true; }
    catch (e) { post({ type: "error", fileId, name: name || "", message: String((e && e.message) || e) }); return false; }
  }
  // Lệnh gọi Agent: tệp công khai thì giao cho app, việc khác (ký số, nộp thầu…) thì báo cần máy tính.
  async function agent(url, params) {
    const u = new URL(url);
    const id = u.searchParams.get("fileId") || (params && params.fileId) || "";
    if (FILE.test(u.pathname) && UUID.test(id)) return get(id);
    post({ type: "unsupported", path: u.pathname });
    return false;
  }

  // Trang nhận về Blob rỗng rồi tự tạo link "tải": bỏ cú bấm đó (app đã tải tệp thật).
  const EMPTY = "blob:vnegp-da-giao-cho-app";
  const blobs = new Map();
  const create = URL.createObjectURL.bind(URL), revoke = URL.revokeObjectURL.bind(URL);
  let handed = 0; // số tệp đã giao mà trang chưa tạo link
  URL.createObjectURL = (b) => {
    if (b instanceof Blob && b.size === 0 && handed > 0) { handed--; return EMPTY; }
    const u = create(b);
    if (b instanceof Blob) { blobs.set(u, b); if (blobs.size > 20) blobs.delete(blobs.keys().next().value); }
    return u;
  };
  URL.revokeObjectURL = (u) => { if (u !== EMPTY) revoke(u); };

  // Tệp trang tự dựng (vd. "Tải TBMT", PDF): WebView không tải được blob:, chuyển nội dung sang app.
  function takeLink(a) {
    const href = a.href || "";
    if (href === EMPTY) return true;
    if (window.__vnegpSafari) return window.__vnegpSaveLink ? window.__vnegpSaveLink(a, blobs.get(href)) : false; // page/safari.js: Safari tự tải blob:, Android lưu lại
    if (!a.hasAttribute("download") || !blobs.has(href)) return false;
    const b = blobs.get(href), name = a.getAttribute("download") || "tai-lieu";
    if (b.size > 40 * 1024 * 1024) { post({ type: "error", name, message: "Tệp trang tạo ra quá lớn (trên 40 MB)" }); return true; }
    const rd = new FileReader();
    rd.onload = () => post({ type: "blob", name, base64: String(rd.result).replace(/^[^,]*,/, "") });
    rd.onerror = () => post({ type: "error", name, message: "Không đọc được tệp trang tạo ra" });
    rd.readAsDataURL(b);
    return true;
  }
  const click = HTMLAnchorElement.prototype.click, dispatch = HTMLAnchorElement.prototype.dispatchEvent;
  HTMLAnchorElement.prototype.click = function () { if (!takeLink(this)) click.call(this); };
  HTMLAnchorElement.prototype.dispatchEvent = function (e) { return e && e.type === "click" && takeLink(this) ? true : dispatch.call(this, e); };
  document.addEventListener("click", (e) => {
    const a = e.target && e.target.closest && e.target.closest("a[href^='blob:']");
    if (a && takeLink(a)) { e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);

  // axios / jQuery của trang dùng XMLHttpRequest.
  const X = XMLHttpRequest.prototype, open = X.open, send = X.send;
  X.open = function (method, url, ...rest) {
    const abs = new URL(String(url), location.href).href;
    this.__vnegp = AGENT.test(abs) ? abs : null; this.__vnegpUrl = abs;
    return open.call(this, method, this.__vnegp ? location.origin + "/favicon.ico" : url, ...rest);
  };
  // Ghi phản hồi danh sách tệp của tab Hồ sơ mời thầu (lcnt_tbmt_hsmt, kèm mã reCAPTCHA): máy chủ có lúc trả về không có tệp
  // (app trên máy ảo 15/12/2026, 3/4 tệp IB2600617747); files-extract.js đọc window.__vnegpHsmt để báo "có thể thiếu".
  const HSMT = /\/services\/lcnt_tbmt_hsmt\b/;
  X.send = function (body) {
    if (!this.__vnegp && HSMT.test(this.__vnegpUrl || "")) this.addEventListener("loadend", () => {
      let t = ""; try { t = !this.responseType || this.responseType === "text" ? this.responseText : JSON.stringify(this.response); } catch (e) { /* bỏ qua */ }
      window.__vnegpHsmt = { status: this.status, files: /"file(Id|Name)"/i.test(t || ""), said: String(t || "").replace(/\s+/g, " ").slice(0, 160) };
    });
    if (!this.__vnegp) return send.call(this, body);
    const xhr = this, set = (k, v) => Object.defineProperty(xhr, k, { configurable: true, get: () => v });
    agent(this.__vnegp).then((ok) => {
      const empty = xhr.responseType === "blob" ? new Blob([]) : xhr.responseType === "arraybuffer" ? new ArrayBuffer(0) : "";
      if (ok) handed++;
      set("readyState", 4); set("status", ok ? 200 : 0); set("statusText", ok ? "OK" : ""); set("response", ok ? empty : null);
      set("responseURL", xhr.__vnegp);
      if (!xhr.responseType || xhr.responseType === "text") set("responseText", "");
      xhr.dispatchEvent(new Event("readystatechange"));
      xhr.dispatchEvent(new ProgressEvent(ok ? "load" : "error"));
      xhr.dispatchEvent(new ProgressEvent("loadend"));
    });
  };
  window.fetch = async (input, init) => {
    const url = new URL(typeof input === "string" || input instanceof URL ? String(input) : input.url, location.href).href;
    if (!AGENT.test(url)) return realFetch(input, init);
    if (!(await agent(url))) throw new TypeError("Failed to fetch");
    handed++;
    return new Response(new Blob([]), { status: 200 });
  };

  window.__vnegp = { get };
})();
window.__vnegpList = () => (async () => await (async () => {
  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const notifyNo = new URLSearchParams(location.search).get("notifyNo") || "";
  if (/recaptcha|xác minh|captcha/i.test(document.body.innerText.slice(0, 3000)) && !document.querySelector("#view-detail")) return { notifyNo, error: "muasamcong yêu cầu xác minh" };
  // Trang tải dữ liệu sau khi mở: chờ tới khi có khung chi tiết (tối đa 20 giây).
  for (let i = 0; i < 40 && !document.querySelector('a[href="#file-tender-invitation"]'); i++) await sleep(500);
  // Trang chỉ tải danh sách tệp HSMT (lcnt_tbmt_hsmt) khi tab "Hồ sơ mời thầu" được mở: LUÔN mở tab. Đừng dựa vào "đã có nút tải":
  // tab Thông tin chung cũng có nút (quyết định phê duyệt), thấy nó rồi không mở tab thì thiếu tệp mãi (IB2600617747, 15/12/2026).
  // Danh sách tab đó về qua yêu cầu lcnt_tbmt_hsmt (kèm mã reCAPTCHA), có lúc chậm hơn 10 giây: ba tệp của dữ liệu chung đã có
  // nên đọc thấy "đủ" 3/4, sót tệp chỉ tab mới có (IB2600617747 "Bản vẽ…", app trên máy ảo 15/12/2026). Chưa thấy nút ở tab thì
  // chờ thêm tới khi yêu cầu đó xong (tối đa 20 giây); vẫn không thấy thì trả kèm warning (không chặn: gói chỉ có webform không có nút).
  try { performance.setResourceTimingBufferSize(5000); } catch (e) { /* không có thì thôi */ }
  const hsmtDone = () => { try { return performance.getEntriesByType("resource").some((e) => /\/services\/lcnt_tbmt_hsmt\b/.test(e.name) && e.responseEnd > 0); } catch (e) { return false; } };
  const tabButtons = () => !!document.querySelector("#file-tender-invitation .file-download-all");
  const tab = document.querySelector('a[href="#file-tender-invitation"]');
  if (tab && !tab.classList?.contains("active")) tab.click();
  for (let i = 0; tab && i < 33 && !tabButtons(); i++) await sleep(300);
  for (let i = 0; tab && i < 50 && !tabButtons() && !hsmtDone(); i++) await sleep(400);
  if (tab && !tabButtons() && hsmtDone()) await sleep(2000); // yêu cầu xong, chờ trang vẽ nút
  // App / bản script ghi phản hồi của yêu cầu đó (mobile/page/bridge.js): về mà không có tệp nào (máy chủ từ chối) cũng báo.
  const got = window.__vnegpHsmt, refused = got && !got.files ? ` Máy chủ trả (HTTP ${got.status}): ${got.said || "rỗng"}` : "";
  const warning = tab && !tabButtons() && (!hsmtDone() || refused) ? `Danh sách tệp của tab Hồ sơ mời thầu chưa tải được: có thể thiếu tệp. Tải lại trang rồi thử lại.${refused}` : "";
  const read = () => {
    const files = new Map();
    for (const el of document.getElementsByClassName("file-download-all")) {
      const i = el.id.indexOf(",");
      const id = el.id.slice(0, i), name = el.id.slice(i + 1);
      if (UUID.test(id)) files.set(id, name);
    }
    // Các file khác trang đã tải về (vd. quyết định phê duyệt HSMT): cặp xxxFileId / xxxFileName.
    const seen = new WeakSet();
    const walk = (o, depth) => {
      if (!o || typeof o !== "object" || depth > 12 || seen.has(o)) return;
      seen.add(o);
      if (o._isVue) { walk(o.$data, depth + 1); (o.$children || []).forEach((c) => walk(c, depth + 1)); return; }
      for (const k of Object.keys(o)) {
        const v = o[k];
        if (typeof v === "string") {
          if (/fileid$/i.test(k) && UUID.test(v) && !files.has(v)) {
            const nameKey = k.replace(/Id$/, "Name").replace(/ID$/, "Name");
            if (typeof o[nameKey] === "string" && o[nameKey]) files.set(v, o[nameKey]);
          } else if (/^\s*\{/.test(v) && /"fileId"/.test(v)) {
            // A webform chapter keeps its attachments in formValue, a JSON string (Chương V: fileTech, filePaint,
            // fileDesign, fileDesign1…; only some get a download button on the page).
            try { forms.push(JSON.parse(v)); } catch {}
          }
        } else walk(v, depth + 1);
      }
    };
    const forms = [];
    document.querySelectorAll("[id]").forEach((el) => { if (el.__vue__ && el.__vue__ === el.__vue__.$root) walk(el.__vue__, 0); });
    // muasamcong sometimes stores fileId "id" instead of the file's id (IB2600617248, 24/11/2026: "Ban ve Khoa Lao (1).pdf",
    // "Ban ve ha tang, CDKT, bao tri.rar"), the real ids staying in the form's sharedFiles. Those left over are given to the
    // names without an id, in order (checked: the .rar one downloads as a RAR archive).
    for (const f of forms) {
      const named = Object.values(f).filter((x) => x && typeof x === "object" && typeof x.fileName === "string" && x.fileName && "fileId" in x);
      for (const x of named) if (UUID.test(x.fileId) && !files.has(x.fileId)) files.set(x.fileId, x.fileName);
      const shared = (Array.isArray(f.sharedFiles) ? f.sharedFiles : []).filter((id) => typeof id === "string" && UUID.test(id));
      const known = new Set(named.filter((x) => UUID.test(x.fileId)).map((x) => x.fileId.toLowerCase()));
      const spare = shared.filter((id) => !known.has(id.toLowerCase()) && !files.has(id));
      const noId = named.filter((x) => !UUID.test(x.fileId));
      noId.forEach((x, i) => { if (spare[i]) files.set(spare[i], x.fileName); });
    }
    return files;
  };
  // Mở tab xong danh sách còn về dần. Đọc lại mỗi 1,5 giây tới khi ba lần liền cùng số tệp, tối đa 10 lần.
  let files = read();
  for (let i = 1, same = 1; i < 10 && same < 3; i++) {
    await sleep(1500);
    const again = read();
    if (again.size < files.size) continue; // đọc hụt (trang đang vẽ lại): giữ bản đủ hơn
    same = again.size === files.size ? same + 1 : 1;
    files = again;
  }
  if (!files.size) return { notifyNo, files: [], error: warning || "Không thấy tệp nào trên trang gói thầu." };
  // Tên trùng (thường gặp: "Chuong 5.pdf" ở hai chỗ) được đánh số để không ghi đè nhau.
  // So tên đã phát ra, theo đúng tên tệp GenBid-HSMT.ps1 sẽ ghi (Get-SafeName): "Appendix (1).pdf" có sẵn trên trang
  // không được trùng với bản đánh số của "Appendix.pdf".
  const used = new Set(), safe = (s) => String(s).replace(/[\\/:*?"<>|]+/g, "_").trim().toLowerCase();
  const out = [...files].map(([id, name]) => {
    let free = name;
    for (let n = 1; used.has(safe(free)); n++) free = name.replace(/(\.[^.]*)?$/, ` (${n})$1`);
    used.add(safe(free));
    return { id, name: free };
  });
  return { notifyNo, files: out, ...(warning ? { warning } : {}) };
})())();
