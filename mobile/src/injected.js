import { BRIDGE_SRC, FILES_EXTRACT } from "./generated.js";

export const BRIDGE = BRIDGE_SRC + ";true;";

// Đọc danh sách tệp của gói đang mở: FILES_EXTRACT là nguyên văn bot/genbid-hsmt/files-extract.js (npm run gen).
export const LIST = `(async () => {
  const post = (m) => window.ReactNativeWebView.postMessage(JSON.stringify(m));
  try { const r = ${FILES_EXTRACT.slice(FILES_EXTRACT.indexOf("await (async"))}; post({ type: "list", ...r }); }
  catch (e) { post({ type: "list", files: [], error: String((e && e.message) || e) }); }
})();true;`;

export const getScript = (f) => `window.__vnegp && window.__vnegp.get(${JSON.stringify(f.id)}, ${JSON.stringify(f.name)});true;`;
