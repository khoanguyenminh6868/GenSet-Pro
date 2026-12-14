// Lượt OCR thứ ba D cho một NCC (PDF đợt 3 phần B, 14/12/2026): lượt B (450 dpi, --psm 4) đọc số "4" đầu mã động cơ koten thành
// "A" gần như mọi tờ ("ADX21-53D"), nên thêm lượt D = 400 dpi, --psm 6 (khác A về độ phân giải, khác B về cả hai). Chỉ chữ vào git.
//   node ocr/extra.mjs <ncc> [--pdf-dir dir]
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFile, execFileSync } from "node:child_process";
import { promisify } from "node:util";
const run = promisify(execFile);
const args = process.argv.slice(2), ncc = args[0], opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const PDF_DIR = opt("--pdf-dir", path.join(os.homedir(), "pdfcache"));
const env = { ...process.env, OMP_THREAD_LIMIT: "1" }, T = 15 * 60 * 1000;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ocrd-"));
const jobs = [];
for (const s of fs.readdirSync(path.join("ocr/out", ncc))) {
  const dir = path.join("ocr/out", ncc, s), m = JSON.parse(fs.readFileSync(path.join(dir, "meta.json"), "utf8"));
  const pdf = path.join(PDF_DIR, m.sha256 + ".pdf");
  if (!fs.existsSync(pdf)) { console.log(`thiếu PDF trong bộ đệm: ${m.url}`); continue; }
  for (let p = 1; p <= m.pages; p++) if (!fs.existsSync(path.join(dir, `p${p}.D.txt`))) jobs.push({ dir, pdf, p, m });
}
let next = 0, done = 0;
await Promise.all(Array.from({ length: os.cpus().length }, async () => {
  while (next < jobs.length) {
    const { dir, pdf, p, m } = jobs[next++];
    const base = path.join(tmp, `${path.basename(dir)}-${p}`);
    try {
      await run("pdftoppm", ["-r", "400", "-gray", "-png", "-f", String(p), "-l", String(p), "-singlefile", pdf, base], { timeout: T });
      const rot = m.pageMeta[p - 1]?.rotated;
      if (rot) await run("convert", [base + ".png", "-rotate", String(rot), base + ".png"], { timeout: T });
      await run("tesseract", [base + ".png", path.join(dir, `p${p}.D`), "--psm", "6", "-l", "eng", "-c", "preserve_interword_spaces=1", "txt", "tsv"], { env, timeout: T, maxBuffer: 1 << 26 });
    } catch (e) { console.log(`lỗi ${dir} p${p}: ${String(e.message).slice(0, 120)}`); }
    fs.rmSync(base + ".png", { force: true });
    console.log(`${++done}/${jobs.length} ${dir} p${p}`);
  }
}));
for (const s of fs.readdirSync(path.join("ocr/out", ncc))) {
  const f = path.join("ocr/out", ncc, s, "meta.json"), m = JSON.parse(fs.readFileSync(f, "utf8"));
  m.passes.D = "400 dpi gray, --psm 6, eng (lượt thứ ba, chỉ " + ncc + ")";
  fs.writeFileSync(f, JSON.stringify(m, null, 1));
}
