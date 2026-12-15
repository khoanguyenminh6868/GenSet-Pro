// Chạy trong trang chi tiết gói thầu muasamcong (sourceUrl của yêu cầu), bằng javascript_tool.
// Cùng cách đọc với bookmarklet.js nhưng chỉ trả danh sách tệp, không tải gì và không hiện alert.
// Không tự gọi API, không đụng tới reCAPTCHA: chỉ đọc những gì trang đã tải.
// Kết quả: {notifyNo, files: [{id, name}], warning?} (tên trùng đã được thêm "(1)", "(2)"), hoặc {error}.
// warning: tab Hồ sơ mời thầu chưa tải xong danh sách, có thể thiếu tệp (app và bản script hiện cho người dùng, bot ghi vào kết quả).
await (async () => {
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
})()
