// Link tải hợp lệ: chỉ tệp công khai của muasamcong.
export const SHARE = /^https:\/\/muasamcong\.mof\.gov\.vn\/api\/unau\/edocproxy\/file\/share\/[0-9a-f]{32,128}$/i;
export const HOME = "https://muasamcong.mof.gov.vn/web/guest/contractor-selection?render=index";

const TYPES = {
  pdf: ["application/pdf", "com.adobe.pdf"], doc: ["application/msword", "com.microsoft.word.doc"],
  docx: ["application/vnd.openxmlformats-officedocument.wordprocessingml.document", "org.openxmlformats.wordprocessingml.document"],
  xls: ["application/vnd.ms-excel", "com.microsoft.excel.xls"],
  xlsx: ["application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "org.openxmlformats.spreadsheetml.sheet"],
  zip: ["application/zip", "public.zip-archive"], rar: ["application/vnd.rar", "com.rarlab.rar-archive"],
  jpg: ["image/jpeg", "public.jpeg"], jpeg: ["image/jpeg", "public.jpeg"], png: ["image/png", "public.png"],
};
export const typeOf = (name) => { const [mimeType, UTI] = TYPES[String(name).split(".").pop().toLowerCase()] || ["application/octet-stream", "public.data"]; return { mimeType, UTI }; };

// Tên tệp an toàn cho Android và iOS; giữ phần mở rộng khi phải cắt (tên tiếng Việt: giới hạn hệ tệp là 255 byte).
export function safeName(s) {
  const n = String(s || "").normalize("NFC").trim().replace(/[\\/:*?"<>|#%\u0000-\u001f]+/g, "_").replace(/^[.\s]+|[.\s]+$/g, "") || "tai-lieu";
  if (n.length <= 80) return n;
  const ext = (n.match(/\.[A-Za-z0-9]{1,5}$/) || [""])[0];
  return n.slice(0, 80 - ext.length).trim() + ext;
}

// "attachment; filename*=UTF-8''20261013101339276_M%E1%BB%A5c.docx" → "Mục.docx" (bỏ dấu thời gian muasamcong thêm vào).
export function nameFromHeader(headers) {
  const h = Object.entries(headers || {}).find(([k]) => k.toLowerCase() === "content-disposition")?.[1] || "";
  const m = /filename\*=UTF-8''([^;]+)/i.exec(h) || /filename="?([^";]+)"?/i.exec(h);
  if (!m) return "";
  let n = m[1]; try { n = decodeURIComponent(n); } catch { /* giữ nguyên */ }
  return n.trim().replace(/^\d{12,17}_(?=.)/, "");
}

// Link mở app → link gói thầu; chỉ nhận trang muasamcong.
export function tenderOfLink(link) {
  const m = /^genbidvnegp:\/\/goi\/?\?url=([^&#]+)/i.exec(link || "");
  if (!m) return null;
  let u; try { u = decodeURIComponent(m[1]); } catch { return null; }
  return /^https:\/\/muasamcong\.mof\.gov\.vn\//i.test(u) ? u : null;
}
