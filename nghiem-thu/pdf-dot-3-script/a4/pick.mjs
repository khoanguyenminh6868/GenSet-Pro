// pick.mjs <wt> <file> : SHEET_PICK lees trên chữ một tệp (bỏ 4 dòng đầu nếu là tệp sources/)
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [, , WT, F] = process.argv;
await import(pathToFileURL(path.join(WT, "web", "catalog.js")).href);
let L = fs.readFileSync(F, "utf8").split("\n"); if (L[0].startsWith("URL: ")) L = L.slice(4);
const o = globalThis.GenbidCatalog.sheetPick("lees-power", L);
console.log(JSON.stringify({ power: o.power, notes: o.notes, freq: o.freq }));
