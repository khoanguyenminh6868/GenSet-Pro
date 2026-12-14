// PDF đợt 3 phần B (Khoa duyệt 14/12/2026): OCR các tờ PDF ảnh của hàng đợi nghiem-thu/pdf-dot-3-ocr.tsv (nhánh dieu-phoi) bằng
// tesseract trên runner (miễn phí, không gọi API). KHÔNG lưu PDF / ảnh vào git: chỉ chữ OCR + hộp chữ (TSV của tesseract).
//   node ocr/ocr.mjs [--delay ms] [--pdf-dir dir]
// Đầu vào: ocr/queue.tsv (ncc \t url \t sha256 \t số trang). Đầu ra: ocr/out/<ncc>/<sha12>/meta.json + p<k>.<lượt>.txt / .tsv.
// Hai lượt độc lập: A = 300 dpi, --psm 6 (một khối); B = 450 dpi, --psm 4 (một cột chữ nhiều cỡ). C = 300 dpi --psm 6 eng+chi_sim
// (chỉ NCC có chữ Trung, để đọc nhãn cột). Trang xoay: OSD (--psm 0) của ảnh A, xoay cả hai ảnh trước khi đọc.
// Lịch sự: robots.txt, ≥ delay ms giữa hai yêu cầu; 401 / 403 / 406 / 429 / lỗi TLS / không phải PDF → dừng NCC đó (không lách).
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { execFileSync, execFile } from "node:child_process";
import { promisify } from "node:util";

const run = promisify(execFile);
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";
const args = process.argv.slice(2), opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const DELAY = +opt("--delay", 2500), PDF_DIR = opt("--pdf-dir", path.join(os.homedir(), "pdfcache"));
const CHI = new Set(["saonon", "senci", "slong-power", "rcg-power", "sunny-weifang", "yingtai-jiangsu", "bobig-power", "tide-power"]);
fs.mkdirSync(PDF_DIR, { recursive: true });
const queue = fs.readFileSync("ocr/queue.tsv", "utf8").split(/\r?\n/).filter(Boolean).map((l) => {
  const [ncc, url, sha, pages] = l.split("\t");
  return { ncc, url, sha, pages: +pages };
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const robots = new Map();
const stopped = new Map();
const log = [];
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
      log.push(["robots", origin, r.status, dis.join(" ")]);
      // Lượt 1 (14/12/2026): robots.txt của images.yybcdn.com (rcg-power) trả 403 → coi như máy chủ từ chối, dừng NCC đó.
      if ([401, 403, 406, 429].includes(r.status)) dis = ["REFUSED:" + r.status];
    } catch (e) { log.push(["robots", origin, "loi:" + (e.cause?.code || e.message), ""]); }
    robots.set(origin, dis);
    await sleep(DELAY);
  }
  const refused = robots.get(origin).find((d) => d.startsWith("REFUSED:"));
  if (refused) return refused;
  return !robots.get(origin).some((d) => decodeURIComponent(pathname).startsWith(d) || pathname.startsWith(d));
}
const TLS = /CERT|TLS|SSL|ERR_TLS|UNABLE_TO_VERIFY|SELF_SIGNED|EPROTO/i;

// 1. Tải (tuần tự). PDF đã có trong bộ đệm của runner (actions/cache) đúng sha256 thì không tải lại.
for (const q of queue) {
  const file = path.join(PDF_DIR, q.sha + ".pdf");
  if (fs.existsSync(file)) { q.file = file; q.http = "cache"; continue; }
  if (/(^|\.)baifapower\.cn$/i.test(new URL(q.url).hostname)) { q.http = "bo:baifapower"; continue; } // Khoa chốt bỏ (403)
  if (stopped.has(q.ncc)) { q.http = "dung:" + stopped.get(q.ncc); continue; }
  const ok = await allowed(q.url);
  if (typeof ok === "string") { q.http = "robots-" + ok; stopped.set(q.ncc, ok); console.log(`robots.txt ${ok} ${q.url}: DỪNG ${q.ncc}`); continue; }
  if (!ok) { q.http = "robots"; continue; }
  let r, buf;
  try {
    r = await fetch(q.url, { headers: { "User-Agent": UA }, redirect: "follow", signal: AbortSignal.timeout(180000) });
    buf = r.ok ? Buffer.from(await r.arrayBuffer()) : null;
  } catch (e) {
    const code = e.cause?.code || e.message;
    q.http = "loi:" + code;
    if (TLS.test(code)) stopped.set(q.ncc, "tls");
    await sleep(DELAY);
    continue;
  }
  await sleep(DELAY);
  q.http = String(r.status);
  if ([401, 403, 406, 429].includes(r.status)) { stopped.set(q.ncc, r.status); console.log(`HTTP ${r.status} ${q.url}: DỪNG ${q.ncc}`); continue; }
  if (!buf) continue;
  if (buf.subarray(0, 5).toString("latin1") !== "%PDF-") { q.http = "khong-pdf"; stopped.set(q.ncc, "khong-pdf"); continue; }
  q.got = crypto.createHash("sha256").update(buf).digest("hex");
  q.bytes = buf.length;
  const f = path.join(PDF_DIR, q.got + ".pdf");
  fs.writeFileSync(f, buf);
  if (q.got === q.sha) q.file = f;
  else { q.file = f; q.shaDiff = true; }
}
fs.mkdirSync("ocr/out", { recursive: true });
fs.writeFileSync("ocr/out/_tai.tsv", queue.map((q) => [q.ncc, q.url, q.http || "", q.bytes || "", q.got || (q.http === "cache" ? q.sha : ""), q.shaDiff ? "sha-khac" : ""].join("\t") + "\n").join("") +
  log.map((l) => l.join("\t") + "\n").join(""));

if (args.includes("--download-only")) process.exit(0);

// 2. OCR mọi trang, song song theo số lõi. Lượt 1 (14/12/2026) chạy 5 giờ không xong 1 tờ: 4 tesseract cùng lúc mỗi cái
// 4 luồng OpenMP tranh nhau, và trang brochure khổ lớn (bobig 5032 × 3438 điểm ở 300 dpi). Nay: OMP_THREAD_LIMIT=1 (workflow),
// dpi theo khổ trang (cạnh dài ≤ 3600 điểm ở A, ≤ 5400 ở B, B luôn ≥ 1,3 × dpi A), mỗi lệnh ≤ 15 phút, ghi meta từng tệp
// ngay khi xong (chạy lại thì tiếp), hết --min phút thì thôi nhận trang mới. koten trước.
const MIN = +opt("--min", 200), t0 = Date.now();
const env = { ...process.env, OMP_THREAD_LIMIT: "1" };
const jobs = [];
const order = (q) => (q.ncc === "koten-power" ? 0 : 1);
for (const q of [...queue].sort((a, b) => order(a) - order(b) || a.pages - b.pages)) {
  if (!q.file) continue;
  const sha = q.shaDiff ? q.got : q.sha;
  const dir = path.join("ocr/out", q.ncc, sha.slice(0, 12));
  if (fs.existsSync(path.join(dir, "meta.json"))) continue;
  fs.mkdirSync(dir, { recursive: true });
  const info = execFileSync("pdfinfo", ["-f", "1", "-l", "999", q.file]).toString();
  const pages = +((info.match(/^Pages:\s+(\d+)/m) || [])[1] || 0);
  q.dir = dir; q.nPages = pages; q.pageMeta = []; q.left = pages; q.size = [];
  for (const m of info.matchAll(/^Page\s+(\d+) size:\s+([\d.]+) x ([\d.]+)/gm)) q.size[+m[1]] = Math.max(+m[2], +m[3]);
  for (let p = 1; p <= pages; p++) jobs.push({ q, p });
}
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ocr-"));
const T = 15 * 60 * 1000;
function writeMeta(q) {
  fs.writeFileSync(path.join(q.dir, "meta.json"), JSON.stringify({ ncc: q.ncc, url: q.url, sha256: q.shaDiff ? q.got : q.sha, shaQueue: q.sha,
    shaDiff: !!q.shaDiff, bytes: q.bytes || null, pages: q.nPages, tesseract: execFileSync("tesseract", ["--version"]).toString().split("\n")[0],
    passes: { A: "dpi A (≤ 300, cạnh dài ≤ 3600), gray, --psm 6, eng", B: "dpi B (≤ 450, cạnh dài ≤ 5400, ≥ 1,3 × A), gray, --psm 4, eng",
      C: CHI.has(q.ncc) ? "ảnh A, --psm 6, chi_sim+eng" : null },
    pageMeta: q.pageMeta }, null, 1));
  console.log(`XONG ${q.ncc} ${q.dir} ${q.nPages} trang (${((Date.now() - t0) / 60000).toFixed(1)} phút)`);
}
async function page({ q, p }) {
  const base = path.join(tmp, `${q.dir.replace(/\W/g, "_")}-${p}`);
  const pt = q.size[p] || 842;
  const dA = Math.min(300, Math.floor((3600 * 72) / pt)), dB = Math.max(Math.round(dA * 1.3), Math.min(450, Math.floor((5400 * 72) / pt)));
  const meta = { page: p, dpi: { A: dA, B: dB } };
  for (const [pass, dpi] of [["A", dA], ["B", dB]]) {
    await run("pdftoppm", ["-r", String(dpi), "-gray", "-png", "-f", String(p), "-l", String(p), "-singlefile", q.file, `${base}-${pass}`], { timeout: T });
  }
  // OSD trên ảnh A: xoay khi tesseract chắc (confidence ≥ 2).
  let rot = 0;
  try {
    const { stdout } = await run("tesseract", [`${base}-A.png`, "-", "--psm", "0"], { maxBuffer: 1 << 24, env, timeout: T });
    const r = +((stdout.match(/Rotate:\s+(\d+)/) || [])[1] || 0), c = +((stdout.match(/Orientation confidence:\s+([\d.]+)/) || [])[1] || 0);
    meta.osd = { rotate: r, conf: c };
    if (r && c >= 2) rot = r;
  } catch (e) { meta.osd = { err: String(e.message).slice(0, 80) }; }
  for (const pass of ["A", "B"]) {
    if (rot) await run("convert", [`${base}-${pass}.png`, "-rotate", String(rot), `${base}-${pass}.png`], { timeout: T });
    const id = execFileSync("identify", ["-format", "%w %h", `${base}-${pass}.png`]).toString().split(" ").map(Number);
    meta[pass] = { w: id[0], h: id[1] };
  }
  meta.rotated = rot;
  const out = (s) => path.join(q.dir, `p${p}.${s}`);
  const tess = async (img, psm, lang, o) =>
    run("tesseract", [img, o, "--psm", String(psm), "-l", lang, "-c", "preserve_interword_spaces=1", "txt", "tsv"], { maxBuffer: 1 << 26, env, timeout: T });
  const s0 = Date.now();
  await tess(`${base}-A.png`, 6, "eng", out("A"));
  await tess(`${base}-B.png`, 4, "eng", out("B"));
  if (CHI.has(q.ncc)) await tess(`${base}-A.png`, 6, "chi_sim+eng", out("C"));
  meta.sec = Math.round((Date.now() - s0) / 1000);
  fs.rmSync(`${base}-A.png`, { force: true });
  fs.rmSync(`${base}-B.png`, { force: true });
  q.pageMeta[p - 1] = meta;
}
let next = 0, done = 0;
const N = Math.max(1, os.cpus().length);
console.log(`${jobs.length} trang, ${N} lõi`);
await Promise.all(Array.from({ length: N }, async () => {
  while (next < jobs.length) {
    if ((Date.now() - t0) / 60000 > MIN) { console.log(`hết ${MIN} phút: dừng, chạy lại để tiếp`); break; }
    const j = jobs[next++];
    try { await page(j); } catch (e) { j.q.pageMeta[j.p - 1] = { page: j.p, err: String(e.message).slice(0, 200) }; }
    console.log(`${++done}/${jobs.length} ${j.q.ncc} p${j.p} ${j.q.pageMeta[j.p - 1]?.sec ?? "loi"} s`);
    if (--j.q.left === 0) writeMeta(j.q);
  }
}));
console.log(`xong lượt: ${done}/${jobs.length} trang`);
