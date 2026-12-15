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
