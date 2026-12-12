// TẠM (chỉ ở nhánh chạy ocr/keypower-run, không vào PR): tải tờ PDF của các mã trang trong survey.txt, lưu ảnh xám 150 dpi
// của các trang (để nhìn bố cục, dựng khung đọc), và so trang 3–4 giữa các tờ (băm ảnh 50 dpi + độ lệch điểm ảnh).
//   node suppliers/ocr-survey.mjs --list <survey.txt> --sitemap <_sitemap.tsv> --keep <thư mục ảnh> --out <_survey.json>
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import crypto from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const run = promisify(execFile);
const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const ids = fs.readFileSync(arg("list"), "utf8").split(/\r?\n/).map((l) => l.replace(/#.*/, "").trim()).filter(Boolean);
const urls = new Map(fs.readFileSync(arg("sitemap"), "utf8").split(/\r?\n/).filter(Boolean).map((l) => l.split("\t")));
const keep = arg("keep"), outF = arg("out"), pngPages = (arg("png", "1,2,3,4")).split(",").map(Number);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const pgm = (buf) => { const s = buf.subarray(0, 40).toString("latin1"), m = s.match(/^P5\s+(\d+)\s+(\d+)\s+255\s/); return { w: +m[1], h: +m[2], d: buf.subarray(m[0].length) }; };
const res = {};
for (const id of ids) {
  await sleep(6000);
  const url = urls.get(id); if (!url) { res[id] = { why: "không có trong sitemap" }; continue; }
  const r = await fetch(url); if (r.status === 401 || r.status === 403 || r.status === 429) { res[id] = { stop: r.status }; break; }
  const html = await r.text();
  const pdfs = [...new Set([...html.matchAll(/href="([^"]*uploadfile\/attachment\/[^"]+\.pdf)"/gi)].map((m) => new URL(m[1].replace(/&amp;/g, "&"), url).href))];
  if (pdfs.length !== 1) { res[id] = { why: `${pdfs.length} PDF` }; continue; }
  await sleep(6000);
  const p = await fetch(pdfs[0]); const buf = Buffer.from(await p.arrayBuffer());
  if (buf.subarray(0, 5).toString() !== "%PDF-") { res[id] = { why: "không phải PDF" }; continue; }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sv-")), f = path.join(dir, "s.pdf"); fs.writeFileSync(f, buf);
  try {
    const info = (await run("pdfinfo", [f])).stdout, pages = +(info.match(/Pages:\s+(\d+)/) || [])[1];
    const o = { pdf: pdfs[0], pages, pageHash: {}, thumb: {} };
    fs.mkdirSync(path.join(keep, id), { recursive: true });
    for (let pg = 1; pg <= pages; pg++) {
      if (pngPages.includes(pg)) await run("pdftoppm", ["-r", "150", "-gray", "-png", "-singlefile", "-f", String(pg), "-l", String(pg), f, path.join(keep, id, `page${pg}`)]);
      await run("pdftoppm", ["-r", "50", "-gray", "-singlefile", "-f", String(pg), "-l", String(pg), f, path.join(dir, `t${pg}`)]);
      const im = pgm(fs.readFileSync(path.join(dir, `t${pg}.pgm`)));
      o.pageHash[pg] = crypto.createHash("sha256").update(im.d).digest("hex").slice(0, 16);
      o.thumb[pg] = { w: im.w, h: im.h, d: Buffer.from(im.d).toString("base64") };
    }
    res[id] = o;
    console.log(id, pages, "trang");
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}
// Độ lệch trang 3, 4 giữa các tờ: tỉ lệ điểm ảnh khác > 40 mức xám, theo từng dải 1/10 chiều cao trang (thấy phần nào khác).
const ok = Object.entries(res).filter(([, o]) => o.thumb);
const cmp = {};
for (const pg of [3, 4]) {
  const ref = ok.find(([, o]) => o.thumb[pg]); if (!ref) continue;
  const R = ref[1].thumb[pg], rd = Buffer.from(R.d, "base64");
  cmp[pg] = { ref: ref[0], diff: {} };
  for (const [id, o] of ok) {
    const T = o.thumb[pg]; if (!T) { cmp[pg].diff[id] = null; continue; }
    if (T.w !== R.w || T.h !== R.h) { cmp[pg].diff[id] = `cỡ khác ${T.w}x${T.h}`; continue; }
    const td = Buffer.from(T.d, "base64"), bands = Array(10).fill(0);
    for (let i = 0; i < td.length; i++) if (Math.abs(td[i] - rd[i]) > 40) bands[Math.floor((Math.floor(i / T.w) / T.h) * 10)]++;
    cmp[pg].diff[id] = bands.map((n) => +((n / (T.w * T.h / 10)) * 100).toFixed(2));
  }
}
for (const o of Object.values(res)) delete o.thumb;
fs.writeFileSync(outF, JSON.stringify({ at: new Date().toISOString(), sheets: res, cmp }, null, 1) + "\n");
