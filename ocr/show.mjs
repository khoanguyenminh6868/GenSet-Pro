// Soát bằng mắt (PDF đợt 3 phần B): cắt vùng trang theo ocr/show.tsv, in PNG (base64) ra LOG của job — KHÔNG commit ảnh.
//   node ocr/show.mjs [--pdf-dir dir]
// ocr/show.tsv: nhãn \t ncc \t sha12 \t trang \t x0 \t y0 \t x1 \t y1 [\t dpi]  (toạ độ điểm ảnh của ảnh lượt A 300 dpi đã xoay;
// x1/y1 = 0 → hết trang). PDF lấy từ bộ đệm của runner (actions/cache), không tải lại.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";

const args = process.argv.slice(2), opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const PDF_DIR = opt("--pdf-dir", path.join(os.homedir(), "pdfcache"));
if (!fs.existsSync("ocr/show.tsv")) process.exit(0);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "show-"));
const metaOf = new Map();
for (const ncc of fs.readdirSync("ocr/out").filter((d) => !d.startsWith("_")))
  for (const s of fs.readdirSync(path.join("ocr/out", ncc))) {
    const f = path.join("ocr/out", ncc, s, "meta.json");
    if (fs.existsSync(f)) metaOf.set(s, JSON.parse(fs.readFileSync(f, "utf8")));
  }
for (const line of fs.readFileSync("ocr/show.tsv", "utf8").split(/\r?\n/).filter((l) => l && !l.startsWith("#"))) {
  const [label, , sha12, pg, x0, y0, x1, y1, dpiS] = line.split("\t");
  const m = metaOf.get(sha12);
  const pdf = m && path.join(PDF_DIR, m.sha256 + ".pdf");
  if (!pdf || !fs.existsSync(pdf)) { console.log(`=== SKIP ${label} (không có PDF trong bộ đệm)`); continue; }
  const dpi = +(dpiS || 200), k = dpi / 300, pm = m.pageMeta[+pg - 1] || {};
  const base = path.join(tmp, "p");
  execFileSync("pdftoppm", ["-r", String(dpi), "-gray", "-png", "-f", pg, "-l", pg, "-singlefile", pdf, base]);
  const img = base + ".png", out = path.join(tmp, "c.png");
  const cv = [img];
  if (pm.rotated) cv.push("-rotate", String(pm.rotated));
  const W = Math.round((pm.A?.w || 0) * k), H = Math.round((pm.A?.h || 0) * k);
  const a = Math.round(+x0 * k), b = Math.round(+y0 * k);
  const c = +x1 ? Math.round(+x1 * k) : W, d = +y1 ? Math.round(+y1 * k) : H;
  cv.push("-crop", `${c - a}x${d - b}+${a}+${b}`, "+repage", "-colors", "16", "-depth", "4", "-strip", out);
  execFileSync("convert", cv);
  const b64 = fs.readFileSync(out).toString("base64");
  console.log(`=== IMG ${label} ${c - a}x${d - b}`);
  for (let i = 0; i < b64.length; i += 4000) console.log(b64.slice(i, i + 4000));
  console.log(`=== END ${label}`);
}
