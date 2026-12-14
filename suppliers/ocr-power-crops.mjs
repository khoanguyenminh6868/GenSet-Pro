// Ảnh hàng công suất (kèm hàng tiêu đề cột PRP / ESP) của các tờ ĐÃ NHẬN để soát mắt lại, không OCR lại (giai đoạn 2, điều phối
// 12/12/2026: 97 / 133 tờ nhận ở lượt 1–3 không còn ảnh hàng công suất vì chốt kiểm xoá ảnh ngoài danh sách soát). Chạy trên runner
// (workflow sheets-power-crops.yml), KHÔNG lưu PDF:
//   node suppliers/ocr-power-crops.mjs --ncc keypower --dir <ocr-data/keypower của nhánh chạy> --out <thư mục ảnh> [--delay 6] [--ids p1,p2] [--max 200] [--rows power,oil]
// `--rows`: hàng cần cắt (mặc định chỉ `power`; tờ phải có ô đã cắt của ít nhất một hàng nêu).
// Mỗi tờ nhận (`sheet` có, `judge.reject` không) có ô công suất: tải lại đúng `pdf` đã lưu (giãn `delay` giây như lượt OCR), băm
// sha256 phải trùng `pdfSha256` (khác → tờ đã đổi, không cắt: toạ độ ô không còn đúng), cắt `<out>/<mã>/power-c<cột>-…png` bằng
// `cropRows` (cùng `keepRows` của lượt OCR), xoá PDF. 401 / 403 / 407 / 429, trả về không phải PDF → DỪNG, không thử lách (thoát 3).
// In tóm tắt (tờ cắt / PDF đổi / lỗi) ra stdout và `--summary <tệp md>`.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { cropRows, TEMPLATES } from "./ocr-sheets.mjs";

const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const NCC = arg("ncc"), dir = arg("dir"), out = arg("out"), delay = Number(arg("delay", "6")) * 1000, max = Number(arg("max", "1000"));
if (!TEMPLATES[NCC] || !dir || !out) { console.error("cần --ncc <ncc có khung tờ> --dir <thư mục kết quả> --out <thư mục ảnh>"); process.exit(2); }
const ROWS = arg("rows", "power").split(/[\s,]+/).filter(Boolean);
const only = arg("ids") ? new Set(arg("ids").split(/[\s,]+/).filter(Boolean)) : null;

// Tờ cần cắt: đã nhận (hoặc cổng loại mà nêu tên trong `--ids`: soát mắt ô model của tờ cổng loại oan, keypower-207 việc 4,
// Khoa duyệt 14/12/2026), có ô đã cắt của một hàng nêu.
const acceptedWithPower = (rec) => !!(rec?.sheet && rec.judge && (!rec.judge.reject || only?.has(rec.id)) && rec.pdf && ROWS.some((k) => (rec.sheet.boxes?.[k] ?? []).some(Boolean)));
const recs = fs.readdirSync(dir).filter((f) => /^p\d+\.json$/.test(f)).map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")))
  .filter((r) => acceptedWithPower(r) && (!only || only.has(r.id))).sort((a, b) => Number(a.id.slice(1)) - Number(b.id.slice(1))).slice(0, max);

class Stop extends Error {}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let last = 0;
async function getPdf(url) {
  const wait = last + delay - Date.now(); if (wait > 0) await sleep(wait);
  last = Date.now();
  const r = await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(120000) });
  if ([401, 403, 407, 429].includes(r.status)) throw new Stop(`${r.status} ở ${url}`);
  if (!r.ok) return { status: r.status };
  const buf = Buffer.from(await r.arrayBuffer());
  if (buf.subarray(0, 5).toString() !== "%PDF-") throw new Stop(`không phải PDF (${r.headers.get("content-type")}) ở ${url}`);
  return { buf };
}

const done = [], changed = [], failed = [];
let stop = null;
console.log(`${recs.length} tờ nhận có ô ${ROWS.join(" / ")}${only ? ` (lọc ${only.size} mã)` : ""}`);
try {
  for (const rec of recs) {
    const pdf = await getPdf(rec.pdf);
    if (!pdf.buf) { failed.push(`${rec.id}: PDF trả ${pdf.status}`); continue; }
    const sha = crypto.createHash("sha256").update(pdf.buf).digest("hex");
    if (sha !== rec.pdfSha256) { changed.push(`${rec.id}: sha256 ${sha.slice(0, 12)} ≠ lúc đọc ${String(rec.pdfSha256).slice(0, 12)}`); continue; }
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "kpc-")), file = path.join(tmp, "sheet.pdf");
    try {
      fs.writeFileSync(file, pdf.buf);
      await cropRows(file, NCC, rec.sheet, path.join(out, rec.id), ROWS);
      done.push(rec.id);
    } catch (e) { failed.push(`${rec.id}: ${e.message}`); } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  }
} catch (e) {
  if (!(e instanceof Stop)) throw e;
  stop = e.message;
}
const md = [`## Ảnh hàng ${ROWS.join(" / ")} ${NCC}`, "", `- tờ cần cắt: ${recs.length}; đã cắt: ${done.length}; PDF đổi (không cắt): ${changed.length}; lỗi: ${failed.length}`,
  ...(stop ? [`- **DỪNG:** ${stop}`] : []), ...changed.map((x) => `- PDF đổi ${x}`), ...failed.map((x) => `- lỗi ${x}`), ""].join("\n");
console.log(md);
if (arg("summary")) fs.appendFileSync(arg("summary"), md);
process.exitCode = stop ? 3 : 0;
