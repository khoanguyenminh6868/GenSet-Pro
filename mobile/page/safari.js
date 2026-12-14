// Bản cho Safari trên iPhone (tiện ích Userscripts), thay phần giao diện của app: npm run gen ghép tệp này TRƯỚC page/bridge.js
// thành web/vnegp.user.js. Tệp công khai: chuyển Safari tới link tải (máy chủ trả "attachment" nên trang đứng yên, Safari hỏi Tải về).
// Nhiều tệp cùng lúc: Safari chỉ giữ một câu hỏi, nên tệp sau hiện thành nút trong bảng để bấm từng cái.
(function () {
  if (window.__vnegp) return;
  window.__vnegpSafari = true; // bridge.js: để Safari tự tải tệp trang dựng ra ("Tải TBMT")
  const SHARE = /^https:\/\/muasamcong\.mof\.gov\.vn\/api\/unau\/edocproxy\/file\/share\/[0-9a-f]{32,128}$/i;
  let last = 0, ui, warned = false;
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
      note.textContent = r.files.length ? "Bấm Tải từng tệp. Tệp nằm ở mục Tải về của Safari và trong app Tệp."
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
  window.ReactNativeWebView = { postMessage(s) {
    const m = JSON.parse(s);
    if (m.type === "file") {
      if (!SHARE.test(m.url)) return alert("GenBid VNeGP: link tải không phải của muasamcong.");
      if (Date.now() - last < 5000) return ready(m);
      last = Date.now(); location.href = m.url;
    } else if (m.type === "error") alert(`Không tải được tệp${m.name ? " " + m.name : ""}: ${m.message}`);
    else if (m.type === "unsupported" && !warned) { warned = true; alert("Chức năng này (ký số, nộp hồ sơ dự thầu…) cần VNeGP Client Agent trên máy tính Windows."); }
  } };
  // Nút chỉ hiện ở trang chi tiết gói (trang đổi địa chỉ không tải lại nên phải xem lại đều).
  const tick = () => { if (!document.body) return; const on = /[?&]notifyNo=[A-Z]{2}\d/.test(location.search); if (on || ui) build().open.hidden = !on; };
  document.addEventListener("DOMContentLoaded", tick); setInterval(tick, 1000);
})();
