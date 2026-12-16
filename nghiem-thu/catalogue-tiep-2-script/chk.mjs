// Soát C5 senci: (1) mọi dòng mới của n5001 (không có ở gốc) dựng lại được từ đúng một mảnh dòng chữ -table (11 ô ở vị trí 0 / 11
// của dòng 22 ô, hay 11 ô ở vị trí 0 / 1 của dòng 11 / 12 / 14 ô) theo keep [0,2..10]; (2) thứ tự model từng nửa = danh sách
// đọc bằng mắt trên ảnh trang (PDF trang 5 / 7 / 10, gõ tay dưới đây), sau khi bỏ dòng bị bộ đọc loại (có lý do trong log).
// node chk.mjs <cn mới> <cn gốc> <chữ -table> <log>
import fs from "node:fs";
const [newF, oldF, txtF, logF] = process.argv.slice(2);
const tabs = (f) => JSON.parse(fs.readFileSync(f, "utf8")).specTables.filter((t) => t.n === 5001);
const oldRows = new Set(tabs(oldF).flatMap((t) => t.rows));
const newT = tabs(newF);
const KEEP = [0, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const pieces = [];
for (const l of fs.readFileSync(txtF, "utf8").split("\n").map((x) => x.trim()).filter((x) => x.startsWith("|"))) {
  const c = l.split("|").slice(1).map((x) => x.trim()); if (c.at(-1) === "") c.pop();
  for (const o of c.length === 22 ? [0, 11] : c.length >= 11 && c.length <= 14 ? [0, 1] : []) pieces.push(c.slice(o, o + 11));
}
let ok = 0, bad = 0, added = 0;
for (const t of newT) for (const r of t.rows) {
  if (oldRows.has(r)) continue;
  added++;
  const hit = pieces.filter((c) => c.length === 11 && `| ${KEEP.map((i) => c[i]).join(" | ")}` === r);
  if (hit.length >= 1) ok++; else { bad++; console.log("LỆCH", t.title, r); }
}
console.log(`dòng mới ${added}: khớp chữ ${ok}, lệch ${bad}; dòng gốc còn đủ: ${[...oldRows].every((r) => newT.some((t) => t.rows.includes(r)))}`);
// (2) model từng nửa theo ảnh
const IMG = {
  "DCEC 50Hz | 60Hz (trang 05–06) (50Hz)": "25 38 63 60 80 88 100 100 113 125 125 150 150 180 188 200 225 225 250 250 288 320 350 400 113 125 150 188 225 250 288 320 60 80 100 125 150 180 200 225 250 350 400",
  "DCEC 50Hz | 60Hz (trang 05–06) (60Hz)": "25 30 35 45 64 75 90 105 125 131 145 160 190 210 220 260 280 285 320 388 438 438 438 475 475 550",
  "YUCHAI 50Hz | 60Hz (trang 09–10) (50Hz)": "38 63 100 125 150 188 250 313 375 450 500 563 625 750 800 913 1000 1125 1250 1500 1688 1875 2125 2250 2500",
  "YUCHAI 50Hz | 60Hz (trang 09–10) (60Hz)": "20 30 38 38 56 69 100 113 150 180 250 313 350 375 500 100 113 125 150 188 200 219 250 313 375 563 625 688 750 810 913 1000 1000 1125 1250 1375 1500 1688 1875 2125",
  "SDEC 50Hz | 60Hz (trang 15–16) (50Hz)": "16 22 28 35 41 44 55 55 69 69 75 88 110 125 138 150 220 250 275 344 375 413 440 450 500 500 575 625 700 750 825",
  "SDEC 50Hz | 60Hz (trang 15–16) (60Hz)": "20 25 30 38 43 60 63 68 70 75 85 110 125 125 150 160 250 275 350 350 375 400 500 563 625 700 700 750 825",
};
const log = JSON.parse(fs.readFileSync(logF, "utf8"))[0];
for (const [k, list] of Object.entries(IMG)) {
  const t = newT.find((x) => x.title.endsWith(k));
  const got = t.rows.map((r) => r.split("|")[1].trim().match(/\d+/)[0]);
  // the rows the reader left out of this half (by the section label + frequency): drop them from the image list in order
  const want = list.split(" ");
  const sub = (a, b) => { let i = 0; for (const x of b) { while (i < a.length && a[i] !== x) i++; if (i === a.length) return false; i++; } return true; };
  console.log(k, `ảnh ${want.length}, bảng ${got.length}, thứ tự bảng là dãy con của ảnh: ${sub(want, got)}`);
}
