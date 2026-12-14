// Dán mã chạy trong trang thành chuỗi: page/bridge.js và bot/genbid-hsmt/files-extract.js → src/generated.js.
// Chạy lại (npm run gen) khi một trong hai tệp đổi; test/app.test.mjs báo khi bản sinh ra đã cũ.
import fs from "node:fs";
const read = (p) => fs.readFileSync(new URL(p, import.meta.url), "utf8").replace(/\r\n/g, "\n");
export const render = () => `// TỆP SINH RA (npm run gen), đừng sửa tay.\nexport const BRIDGE_SRC = ${JSON.stringify(read("../page/bridge.js"))};\nexport const FILES_EXTRACT = ${JSON.stringify(read("../../bot/genbid-hsmt/files-extract.js"))};\n`;
if (process.argv[1]?.endsWith("gen.mjs")) fs.writeFileSync(new URL("../src/generated.js", import.meta.url), render());
