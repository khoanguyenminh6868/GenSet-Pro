// xnotes.mjs <wt> : ghi chú "trái luật kiểm chéo" / "không đúng dạng" / "nhiều dòng" của lees (fromSupplier + sheetPick notes)
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const WT = process.argv[2];
await import(pathToFileURL(path.join(WT, "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const S = JSON.parse(fs.readFileSync(path.join(WT, "suppliers", "cn", "lees-power.json"), "utf8"));
const notes = [];
C.fromSupplier(S, notes);
for (const x of notes) if (/kiểm chéo|không đúng dạng|nhiều dòng|khác nhau: không đọc|ô công suất/.test(x.reason)) console.log([x.n, x.title, x.reason, x.detail].join("\t"));
