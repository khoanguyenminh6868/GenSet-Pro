// senci 202504287584: mỗi khối dòng máy → dấu nhận từ dòng tần số đầu của trang (| X | 50Hz) tới trước dòng máy đầu
import fs from "node:fs";
const lines = fs.readFileSync(process.argv[2], "utf8").split(/\r?\n/).map((l) => l.trim());
const isRow = (l) => /^\| SC\d/.test(l) || /^\| [^|]+ \| SC\d/.test(l);
const isHz = (l) => /\| (50|60)Hz$/.test(l);
let i = 0; const out = [];
while (i < lines.length) {
  if (!isRow(lines[i])) { i++; continue; }
  // dòng Hz gần nhất phía trên, lùi tới dòng Hz đầu của cụm liền nhau
  let h = i - 1; while (h >= 0 && !isHz(lines[h])) h--;
  while (h > 0 && isHz(lines[h - 1])) h--;
  const prev = out[out.length - 1];
  if (!prev || prev.at !== h) {
    const nth = lines.slice(0, h + 1).filter((l) => l === lines[h]).length;
    const hz = lines.slice(h).filter((l, k) => k < 3 && isHz(l)).map((l) => l.match(/(50|60)Hz$/)[1]);
    out.push({ at: h, nth, hz, head: lines.slice(h, i), first: i });
  }
  while (i < lines.length && !(isHz(lines[i]) && i > out[out.length - 1].first)) i++;
}
for (const o of out) console.log(JSON.stringify({ at: o.at + 1, nth: o.nth, hz: o.hz, n: o.head.length, head: o.head }));
