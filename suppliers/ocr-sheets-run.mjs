// Tải và đọc tờ thông số PDF của một NCC trên runner GitHub Actions (workflow sheets-ocr.yml; Khoa 12/12/2026: có PDF thì
// lấy số từ PDF, web chỉ bù chỗ PDF không có; việc nặng không chạy trên máy Khoa).
//   node suppliers/ocr-sheets-run.mjs --ncc keypower --queue <tệp mã trang> --out <thư mục kết quả> [--max 40] [--delay 6] [--keep <thư mục ảnh>]
// Phần riêng của NCC ở `site` của suppliers/sheet-templates/<ncc>.json: sitemap, regex lấy (địa chỉ, mã) trang máy, regex link
// PDF, regex số web. Mỗi mã trang lấy địa chỉ trang máy từ sitemap, đọc trang máy (số web để kiểm chéo), tải tờ PDF được trang
// đó liên kết, đọc bằng ocr-sheets (readSheet + judge), ghi `<out>/<mã>.json` (đủ các lượt đọc từng ô) rồi xoá PDF.
// Tờ đã có kết quả thì bỏ qua: chạy lại là chạy tiếp. Giãn `delay` giây giữa hai lần gọi web, tuần tự.
// Trả 401 / 403 / 429, trang lạ (không phải trang máy / không phải PDF) thì DỪNG cả lượt, ghi `<out>/_status.json`, thoát mã 3.
// Lỗi mạng của runner (hết giờ / đứt kết nối, ocr-sheets-net.mjs; điều phối 13/12/2026) thì chờ 30 s → 60 s → 120 s → 300 s rồi
// thử lại, tối đa 5 lần mỗi địa chỉ. Một tờ hết lượt thử: ghi vào `failed` (không ghi `<mã>.json`, lượt sau đọc lại) và sang tờ
// kế; 3 tờ liền hết lượt thử thì kết thúc lượt, giữ các tờ đã đọc. Lượt kết thúc vì mạng mà chưa đọc được tờ nào thì thoát mã 1
// (bước Read sheets đỏ → chạy lại lượt); đọc được ít nhất một tờ thì thoát 0 (chốt kiểm như thường).
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import crypto from "node:crypto";
import { readSheet, judge, webOf, revoteSheet, TEMPLATES } from "./ocr-sheets.mjs";
import { ungatedOf, writeJsonAtomic } from "./ocr-sheets-gate.mjs";
import { withNetRetry, NetGiveUp, NET_WAITS } from "./ocr-sheets-net.mjs";

const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const NCC = arg("ncc"), T = TEMPLATES[NCC];
if (!T?.site) { console.error(`không có khung tờ suppliers/sheet-templates/${NCC}.json (có site)`); process.exit(2); }
// OCR_SITE_BASE: chỉ cho test (máy chủ giả trên localhost).
const BASE = process.env.OCR_SITE_BASE || T.site.base;
// OCR_NET_WAITS: chỉ cho test (giây chờ giữa các lần thử lại, cách nhau dấu phẩy, ví dụ "0.02,0.02,0.02,0.02").
const WAITS = process.env.OCR_NET_WAITS ? process.env.OCR_NET_WAITS.split(",").map((s) => Number(s) * 1000) : NET_WAITS;
const NET_RUN = 3; // số tờ liền hết lượt thử kết nối thì kết thúc lượt
const queue = arg("queue"), out = arg("out"), max = Number(arg("max", "40")), delay = Number(arg("delay", "6")) * 1000, keep = arg("keep");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let last = 0;
class Stop extends Error {}
async function get(url, want) {
  // Mỗi lần thử (kể cả thử lại) vẫn giữ giãn `delay` với lần gọi web trước. Đọc thân trả lời cũng nằm trong lần thử (đứt giữa chừng).
  const { r, buf } = await withNetRetry(async () => {
    const wait = last + delay - Date.now(); if (wait > 0) await sleep(wait);
    last = Date.now();
    const r = await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(120000) });
    if ([401, 403, 407, 429].includes(r.status)) throw new Stop(`${r.status} ở ${url}`);
    return { r, buf: r.ok ? Buffer.from(await r.arrayBuffer()) : null };
  }, { url, waits: WAITS, log: console.log });
  if (!r.ok) return { status: r.status };
  if (want === "pdf" && buf.subarray(0, 5).toString() !== "%PDF-") throw new Stop(`không phải PDF (${r.headers.get("content-type")}) ở ${url}`);
  if (want === "html" && /captcha|verify you are human|access denied/i.test(buf.toString("utf8").slice(0, 20000))) throw new Stop(`trang chặn / CAPTCHA ở ${url}`);
  return { status: r.status, buf, type: r.headers.get("content-type") };
}

// --rejudge: chỉ tính lại judge (luật kiểm chéo đổi) trên các `<out>/<mã>.json` đã đọc, không gọi web, không OCR lại.
if (process.argv.includes("--rejudge")) {
  for (const f of fs.readdirSync(out).filter((f) => /^p?\w+\.json$/.test(f) && !f.startsWith("_"))) {
    const rec = JSON.parse(fs.readFileSync(path.join(out, f), "utf8"));
    if (!rec.sheet) continue;
    rec.judge = judge(rec.sheet, rec.web, NCC);
    writeJsonAtomic(path.join(out, f), rec);
  }
  process.exit(0);
}
// --revote (câu 5, điều phối 13/12/2026): bỏ phiếu lại từ `sheet.raw` các hàng `numVote` của khung (chỉ điền ô đang trống vì "không
// đủ phiếu", `revoteSheet`), rồi tính lại judge. Không gọi web, không OCR lại. In mỗi ô thêm một dòng TSV: mã, trường, cột, giá trị.
if (process.argv.includes("--revote")) {
  for (const f of fs.readdirSync(out).filter((f) => /^p?\w+\.json$/.test(f) && !f.startsWith("_"))) {
    const rec = JSON.parse(fs.readFileSync(path.join(out, f), "utf8"));
    if (!rec.sheet) continue;
    const added = revoteSheet(rec.sheet, NCC);
    if (!added.length) continue;
    rec.judge = judge(rec.sheet, rec.web, NCC);
    writeJsonAtomic(path.join(out, f), rec);
    for (const a of added) console.log(`${rec.id}\t${a.key}\tc${a.col}\t${a.value}`);
  }
  process.exit(0);
}
fs.mkdirSync(out, { recursive: true });
// Chốt kiểm giai đoạn 2 (ocr-sheets-gate.mjs): lượt trước chưa soát mắt xong (`_cho-soat.json`) hoặc đã chạm điều kiện dừng
// (`_dung.json`) thì không đọc tờ mới. Soát xong thì xoá `_cho-soat.json` rồi push (= chạy lượt kế); `_dung.json` chỉ xoá khi
// điều phối / Khoa cho chạy tiếp.
// Soát lần 3 #1494 S4: xoá `*.part` sót (tiến trình bị giết giữa lúc ghi) TRƯỚC hai kiểm dưới, kẻo lượt thoát sớm để `.part` lại
// cho bước commit đẩy lên repo.
for (const f of fs.readdirSync(out)) if (f.endsWith(".part")) fs.rmSync(path.join(out, f));
for (const f of ["_dung.json", "_cho-soat.json"]) if (fs.existsSync(path.join(out, f))) { console.log(`DỪNG: có ${f}: ${fs.readFileSync(path.join(out, f), "utf8").slice(0, 400)}`); process.exit(f === "_dung.json" ? 3 : 0); }
// Soát lần 2 #1494 G1b: chốt kiểm lượt trước không chạy xong (tự ném lỗi, bị giết) thì không có hai tệp trên. Còn `<mã>.json` chưa
// có trong `_gate-*.json` / `gate.sheets`, hoặc một `_gate-*.json` đọc lỗi → không đọc tờ mới, thoát mã 3 (bước Checkpoint sau
// đó chốt các tờ này). Chỉ áp khi khung tờ đã có mốc `gate` (giai đoạn 2).
if (T.gate) {
  const { todo: ungated, bad } = ungatedOf(out, T);
  if (bad.length) { console.log(`DỪNG: không đọc được ${bad.join("; ")}: không biết tờ nào đã chốt kiểm`); process.exit(3); }
  if (ungated.length) { console.log(`DỪNG: ${ungated.length} tờ đã đọc chưa qua chốt kiểm (${ungated.slice(0, 20).join(" ")}${ungated.length > 20 ? " …" : ""}): chốt kiểm trước, không đọc tờ mới`); process.exit(3); }
}
const ids = fs.readFileSync(queue, "utf8").split(/\r?\n/).map((l) => l.replace(/#.*/, "").trim()).filter(Boolean);
const todo = ids.filter((id) => !fs.existsSync(path.join(out, `${id}.json`))).slice(0, max);
console.log(`hàng đợi ${ids.length} tờ, đã có ${ids.length - ids.filter((id) => !fs.existsSync(path.join(out, `${id}.json`))).length}, lượt này ${todo.length}`);
const status = { at: new Date().toISOString(), done: [], failed: [], stop: null };
try {
  if (todo.length) {
    const sm = await get(`${BASE}${T.site.sitemap}`, "html");
    if (!sm.buf) throw new Stop(`sitemap trả ${sm.status}`);
    const urls = new Map([...sm.buf.toString("utf8").matchAll(new RegExp(T.site.page, "g"))].map((m) => [m[2], m[1]]));
    fs.writeFileSync(path.join(out, "_sitemap.tsv"), [...urls].map(([id, u]) => `${id}\t${u}`).join("\n") + "\n");
    let netRun = 0, netLast = null;
    for (const id of todo) {
      const t0 = Date.now(), url = urls.get(id);
      if (!url) { status.failed.push({ id, why: "không có trong sitemap" }); continue; }
      try { await readOne(id, url, t0); netRun = 0; } catch (e) {
        if (!(e instanceof NetGiveUp)) throw e;
        status.failed.push({ id, why: e.message }); netLast = e.code;
        if (++netRun >= NET_RUN) { status.error = `${NET_RUN} tờ liền hết lượt thử kết nối (${e.code}): kết thúc lượt, giữ ${status.done.length} tờ đã đọc`; console.log(status.error); break; }
      }
    }
    // Hết hàng đợi lượt này mà chưa đọc được tờ nào, có tờ hết lượt thử kết nối → lượt hỏng vì mạng (thoát 1, chạy lại lượt).
    if (!status.error && netLast && !status.done.length) status.error = netLast;
  }
} catch (e) {
  if (e instanceof NetGiveUp) { status.error = e.code; console.log(`sitemap: ${e.message}`); }
  else if (!(e instanceof Stop)) { status.error = String(e?.cause?.code ?? e?.message ?? e); throw e; }
  else { status.stop = e.message; console.log(`DỪNG: ${e.message}`); }
} finally {
  // Ghi cả khi lượt lỗi giữa chừng (hết giờ fetch, mất kết nối, Tesseract lỗi; soát #1494 G1): các tờ đã đọc vẫn được commit và
  // chốt kiểm (chốt theo mọi <mã>.json chưa chốt, không theo `done`).
  writeJsonAtomic(path.join(out, "_status.json"), status);
  if (status.failed.length) console.log("lỗi:", JSON.stringify(status.failed));
}
process.exitCode = status.stop ? 3 : status.error && !status.done.length ? 1 : 0;

// Một tờ: trang máy → PDF → OCR → `<out>/<mã>.json`. Trả về khi xong hoặc khi tờ hỏng (ghi `failed`); ném Stop / NetGiveUp.
async function readOne(id, url, t0) {
  const page = await get(url, "html");
  if (!page.buf) { status.failed.push({ id, why: `trang máy trả ${page.status}` }); return; }
  const html = page.buf.toString("utf8"), web = webOf(html, T.site);
  const pdfs = [...new Set([...html.matchAll(new RegExp(T.site.pdf, "gi"))].map((m) => new URL(m[1].replace(/&amp;/g, "&"), url).href))];
  if (pdfs.length !== 1) { writeJsonAtomic(path.join(out, `${id}.json`), { id, url, web, pdfs, sheet: null, why: pdfs.length ? "trang có nhiều tờ PDF" : "trang không có tờ PDF" }); status.failed.push({ id, why: `${pdfs.length} tờ PDF` }); return; }
  const pdf = await get(pdfs[0], "pdf");
  if (!pdf.buf) { status.failed.push({ id, why: `PDF trả ${pdf.status}` }); return; }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "kp-")), file = path.join(dir, "sheet.pdf");
  try {
    fs.writeFileSync(file, pdf.buf);
    const sheet = await readSheet(file, NCC, keep ? path.join(keep, id) : null);
    const verdict = judge(sheet, web, NCC);
    const rec = { id, url, pdf: pdfs[0], pdfBytes: pdf.buf.length, pdfSha256: crypto.createHash("sha256").update(pdf.buf).digest("hex"), readAt: new Date().toISOString(), web, sheet, judge: verdict };
    writeJsonAtomic(path.join(out, `${id}.json`), rec);
    status.done.push(id);
    console.log(`${id} ${web.model ?? "?"}: ${verdict.reject ? "KHÔNG NHẬN TỜ: " + verdict.reject : verdict.ok ? "khớp web" : "lệch " + verdict.off.map((o) => o.key).join(",")}; nhận ${Object.keys(verdict.keep).length} trường; ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}
