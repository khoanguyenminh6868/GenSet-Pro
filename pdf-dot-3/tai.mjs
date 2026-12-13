// PDF đợt 3 phần A (Khoa 13/12/2026; bản của đợt 4, thêm số trang + ký tự từng trang để tách tờ ảnh): tải tờ PDF của một NCC, tách chữ, KHÔNG lưu PDF.
//   node pdf-dot-3/tai.mjs <id> [--delay ms] [--min phút]
// Đầu vào: pdf-dot-3/links/<id>.tsv (url \t loại \t trang \t byte). Đầu ra: pdf-dot-3/text/<id>/<tên tệp>.txt = chữ như
// suppliers/sheet-datasheets.mjs sheetText đọc (xpdf pdftotext -table → pdfText), .layout.txt = pdftotext -layout (cùng bản xpdf;
// bản dàn trang để soát), _index.tsv (url, HTTP, byte, sha256, số trang, ký tự). Tờ đã có .txt thì bỏ qua (chạy tiếp).
// Lịch sự: robots.txt, một yêu cầu mỗi `delay` ms. 401 / 403 / 429 / trang không phải PDF 3 lần liền → dừng NCC (không lách).
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import { pdfText } from "../suppliers/crawl-datasheets.mjs";

const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";
const args = process.argv.slice(2), id = args[0], opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const DELAY = +opt("--delay", 2000), MIN = +opt("--min", 320), XPDF = opt("--xpdf", "pdftotext-xpdf");
const out = path.join("pdf-dot-3", "text", id);
fs.mkdirSync(out, { recursive: true });
const links = fs.readFileSync(`pdf-dot-3/links/${id}.tsv`, "utf8").split(/\r?\n/).filter(Boolean).map((l) => l.split("\t")[0]);
// PDF đợt 1a: two links with one file name (westinpower ".../TP1100(127 220V)/TP1100LS.pdf" and ".../TP1100(220 380V)/
// TP1100LS.pdf", landtop "/LTP10P.pdf" and "/spa/LTP10P.pdf") are two sheets: the name gets "__" + 8 hex of the URL's sha1 so
// neither overwrites the other; column 7 of _index.tsv is the file name used.
const baseOf = (u) => decodeURIComponent(new URL(u).pathname.split("/").pop()).replace(/\.pdf$/i, "");
const nameCount = new Map();
for (const u of links) nameCount.set(baseOf(u), (nameCount.get(baseOf(u)) || 0) + 1);
const fileOf = (u) => baseOf(u) + (nameCount.get(baseOf(u)) > 1 ? "__" + crypto.createHash("sha1").update(u).digest("hex").slice(0, 8) : "");
const idxFile = path.join(out, "_index.tsv");
// Đã xong = đã tách chữ (200) hoặc robots cấm; lỗi tải / tách thì thử lại lượt sau. Dòng cũ của tờ thử lại được viết lại.
const old = fs.existsSync(idxFile) ? fs.readFileSync(idxFile, "utf8").split("\n").filter(Boolean) : [];
const keep = old.filter((l) => ["200", "robots"].includes(l.split("\t")[1]));
fs.writeFileSync(idxFile, keep.map((l) => l + "\n").join(""));
const done = new Set(keep.map((l) => l.split("\t")[0]));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const robots = new Map();
async function allowed(u) {
  const { origin, pathname } = new URL(u);
  if (!robots.has(origin)) {
    let dis = [];
    try {
      const r = await fetch(origin + "/robots.txt", { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(20000) });
      if (r.ok) {
        let on = false;
        for (const l of (await r.text()).split(/\r?\n/)) {
          const m = l.match(/^\s*([A-Za-z-]+)\s*:\s*(.*?)\s*$/);
          if (!m) continue;
          if (/^user-agent$/i.test(m[1])) on = m[2] === "*";
          else if (on && /^disallow$/i.test(m[1]) && m[2]) dis.push(m[2]);
        }
      }
    } catch {}
    robots.set(origin, dis);
    await sleep(DELAY);
  }
  return !robots.get(origin).some((d) => decodeURIComponent(pathname).startsWith(d) || pathname.startsWith(d));
}
const t0 = Date.now();
let refused = 0, n = 0;
const log = (row) => fs.appendFileSync(idxFile, row.join("\t") + "\n");
for (const u of links) {
  if (done.has(u)) continue;
  if ((Date.now() - t0) / 60000 > MIN) { console.log(`hết giờ (${MIN} phút): dừng, chạy lại để tiếp`); break; }
  const file = fileOf(u);
  if (!(await allowed(u))) { log([u, "robots", "", "", "", "", file]); continue; }
  let r, buf;
  try {
    r = await fetch(u, { headers: { "User-Agent": UA }, redirect: "follow", signal: AbortSignal.timeout(120000) });
    buf = r.ok ? Buffer.from(await r.arrayBuffer()) : null;
  } catch (e) { log([u, "loi:" + (e.cause?.code || e.message), "", "", "", "", file]); await sleep(DELAY); continue; }
  await sleep(DELAY);
  if ([401, 403, 429].includes(r.status)) {
    log([u, String(r.status), "", "", "", "", file]);
    console.log(`HTTP ${r.status} ở ${u}: DỪNG ${id} (không lách)`);
    fs.writeFileSync(path.join(out, "_dung.txt"), `HTTP ${r.status} ${u}\n`);
    break;
  }
  if (!buf) { log([u, String(r.status), "", "", "", "", file]); continue; }
  if (buf.subarray(0, 5).toString("latin1") !== "%PDF-") {
    log([u, "khong-pdf", buf.length, "", "", "", file]);
    if (++refused >= 3) { console.log("3 lần liền không phải PDF (trang đăng nhập / CAPTCHA?): DỪNG"); fs.writeFileSync(path.join(out, "_dung.txt"), "khong-pdf\n"); break; }
    continue;
  }
  refused = 0;
  const tmp = path.join(os.tmpdir(), `pd1-${process.pid}.pdf`);
  fs.writeFileSync(tmp, buf);
  try {
    let pages = "";
    try { pages = (execFileSync("pdfinfo", [tmp]).toString().match(/^Pages:\s+(\d+)/m) || [])[1] || ""; } catch {}
    const table = execFileSync(XPDF, ["-table", "-enc", "UTF-8", tmp, "-"], { maxBuffer: 64 << 20, timeout: 120000 }).toString("utf8");
    const text = pdfText(table);
    const layout = execFileSync(XPDF, ["-layout", "-enc", "UTF-8", tmp, "-"], { maxBuffer: 64 << 20, timeout: 120000 }).toString("utf8");
    fs.writeFileSync(path.join(out, file + ".txt"), text);
    fs.writeFileSync(path.join(out, file + ".layout.txt"), layout);
    // Cột 8: số trang theo dấu ngắt trang (\f) của -layout (pdfinfo không có trên runner); cột 9: số ký tự không trắng từng trang.
    const per = layout.split("\f");
    if (per.length > 1 && !per[per.length - 1].trim()) per.pop();
    const chars = per.map((pg) => pg.replace(/\s+/g, "").length);
    log([u, "200", buf.length, crypto.createHash("sha256").update(buf).digest("hex"), pages, text.length, file, chars.length, chars.join(",")]);
    n++;
  } catch (e) { log([u, "tach-loi:" + String(e.message).slice(0, 80), buf.length, "", "", "", file]); }
  finally { fs.rmSync(tmp, { force: true }); }
}
console.log(`${id}: ${n} tờ tách chữ lượt này`);
