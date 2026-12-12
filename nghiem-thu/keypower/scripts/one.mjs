import { readSheet, judge, rowsOf } from "file:///C:/Projects/GenSet%20Pro/wt-crawl-luot/suppliers/ocr-sheets.mjs";
const t = Date.now(), s = await readSheet(process.argv[2], "keypower");
const j = judge(s, { model: "KP-YC1125P", prime: "900/1125", standby: "1000/1250", hz: "50Hz", engine: "YC6C1520-D31", fuel: "253.3" });
console.log((Date.now() - t) / 1000, "s", j.ok, j.off, j.drop); console.log(rowsOf(j.keep, "keypower").join("\n"));
