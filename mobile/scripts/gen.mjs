// Dán mã chạy trong trang thành chuỗi: page/bridge.js và bot/genbid-hsmt/files-extract.js → src/generated.js.
// (đọc lặp tới khi đủ: page/stable.js), và bản Safari (page/safari.js + các tệp đó) → web/vnegp.user.js (Vercel phục vụ; Userscripts trên iPhone cài từ link).
// Đổi bản Safari thì TĂNG SAFARI_VERSION: Userscripts chỉ cập nhật khi số bản lớn hơn.
// Chạy lại (npm run gen) khi một trong hai tệp đổi; test/app.test.mjs báo khi bản sinh ra đã cũ.
import fs from "node:fs";
const read = (p) => fs.readFileSync(new URL(p, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const list = () => { const s = read("../../bot/genbid-hsmt/files-extract.js"); return `(${read("../page/stable.js").trim()})(async () => ${s.slice(s.indexOf("await (async")).trim().replace(/;$/, "")})`; };
export const render = () => `// TỆP SINH RA (npm run gen), đừng sửa tay.\nexport const BRIDGE_SRC = ${JSON.stringify(read("../page/bridge.js"))};\nexport const LIST_SRC = ${JSON.stringify(list())};\n`;
export const SAFARI_VERSION = "1.0.0";
const SITE = "https://genset-pro-web.vercel.app/vnegp.user.js";
export const renderSafari = () => {
  return `// ==UserScript==
// @name         GenBid VNeGP
// @description  Tải tệp muasamcong trên iPhone, không cần VNeGP Client Agent
// @version      ${SAFARI_VERSION}
// @match        https://muasamcong.mof.gov.vn/*
// @run-at       document-start
// @inject-into  page
// @noframes
// @updateURL    ${SITE}
// @downloadURL  ${SITE}
// ==/UserScript==
// TỆP SINH RA (cd mobile && npm run gen), đừng sửa tay.
${read("../page/safari.js")}${read("../page/bridge.js")}window.__vnegpList = () => ${list()};
`;
};
if (process.argv[1]?.endsWith("gen.mjs")) fs.writeFileSync(new URL("../src/generated.js", import.meta.url), render());
if (process.argv[1]?.endsWith("gen.mjs")) fs.writeFileSync(new URL("../../web/vnegp.user.js", import.meta.url), renderSafari());
