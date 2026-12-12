// Reads the datasheets linked from the product pages: node suppliers/crawl-datasheets.mjs [id ...] [--max <links>] [--render]
// For each page with a spec table (specs/<id>.json) it follows the links that are a datasheet: a PDF, or a link
// named "Datasheet", "Detail data", "Technical data"... on the same site. Each datasheet is saved as
// sources/<id>/<n>.md (n from 1001, so crawl-specs.mjs never removes it) and its spec lines go to
// datasheets/<id>.json = [{ n, url, title, from, header, rows }], exactly as saved. merge-specs.mjs adds them to the
// record and verify.mjs checks each line against the saved file, as for the product pages.
// A PDF is read with pdftotext -table (xpdf's; poppler's pdftotext has no -table, and its -layout shifts values to
// the next label on some datasheets, so it is not used). Columns (two or more spaces apart) are written as
// "| a | b", the way a web page's table cells are, so "Engine Model      KTA19-G3" is saved as "| Engine Model | KTA19-G3".
// A PDF without text (a scan) or that -table cannot read is skipped: no OCR, no guessing.
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { get, htmlToText, tablesOf, closeBrowser, isSheetNo, nextSheetNo, fileNo, failOf, tallyText, urlKey, RETRY_MS, IN_A_ROW, baseOf } from "./crawl-specs.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(ROOT, "..", "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const args = process.argv.slice(2);
// No limit by default (Khoa 12/12/2026); --max for a trial, and then the links left over are reported.
const MAX = (args.includes("--max") && Number(args[args.indexOf("--max") + 1])) || Infinity;
// Guards as in crawl-specs.mjs (soát #1478 N6): a supplier stops after CRAWL_SUPPLIER_MIN minutes (default 90) or
// CRAWL_LINK_GUARD datasheet links (default 3,000); the result line says how many links / pages were left and why.
const SOFT_MS = (Number(process.env.CRAWL_SUPPLIER_MIN) || 90) * 60e3, LINK_GUARD = Number(process.env.CRAWL_LINK_GUARD) || 3000;
const only = args.filter((a, i) => !a.startsWith("--") && args[i - 1] !== "--max");
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";
const FIRST = 1001;
const scans = [];

// A link to a datasheet: its text says so, or it is a PDF that is not about the company (certificates, licences).
const DS_TEXT = /data\s*-?\s*sheet|spec(ification)?s?\s*sheet|technical\s*(data|spec|sheet|parameter)|detail(ed)?\s*(data|spec|parameter)|tech\s*data|参数表|技术参数|技术规格|数据表/i;
const NOT_DS = /certif|licen[cs]e|patent|iso\s*\d|ce\s*cert|company\s*profile|catalog(ue)?\s*of\s*company|warranty|manual|instruction|wiring|drawing|install|maintenance|privacy|terms/i;
export const datasheetLinks = (html, page, host) => {
  // Against the page's <base href> when it has one (powerpack: "yuklenen/pdf/urunler/….pdf" under <base href="…/">).
  const out = new Map(), base = baseOf(html, page);
  for (const m of html.matchAll(/<a\b[^>]*?href=["']([^"'#]+)["'][^>]*>([\s\S]{0,400}?)<\/a>/gi)) {
    let u; try { u = new URL(m[1].replace(/&amp;/g, "&"), base); } catch { continue; }
    if (!/^https?:$/.test(u.protocol)) continue;
    const text = m[2].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim(), all = text + " " + decodeURIComponent(u.pathname);
    const pdf = /\.pdf$/i.test(u.pathname);
    const sameSite = u.hostname.replace(/^www\.|^m\./, "") === host;
    if (NOT_DS.test(all)) continue;
    if (pdf || (sameSite && DS_TEXT.test(text))) out.set(u.href, text);
  }
  return [...out].map(([url, text]) => ({ url, text }));
};

// PDF text (pdftotext -table, which keeps a label and its value on one line even when the PDF draws them a little
// apart) with its columns marked. Datasheets often set two "label  value" columns side by side, so a line is cut
// into pairs: a label, the value right after it, and any further cells with a figure; a cell with no figure after a
// value starts the next pair. "Displacement  3.9L  Coolant capacity" → "| Displacement | 3.9L" and "Coolant capacity".
export function pdfText(table) {
  const out = [];
  for (const l of table.split(/\r?\n/)) {
    const parts = l.trim().split(/\s{2,}/).filter(Boolean);
    if (!parts.length) continue;
    const groups = [];
    for (const p of parts) {
      const g = groups[groups.length - 1];
      if (g && (g.length === 1 || /\d/.test(p) || (g.length >= 2 && p === g[g.length - 1]))) g.push(p); else groups.push([p]); // the same text again is the next model's column ("Aspiration  Turbocharged  Turbocharged")
    }
    for (const g of groups) out.push(g.length >= 2 ? "| " + g.join(" | ") : g[0]);
  }
  return out.join("\n");
}

// Spec lines of a datasheet: "| label | value ..." or "Label: value" lines whose label is a known spec, a model or a
// power. Kept only when the sheet names an engine or alternator model (else the catalog cannot use it).
const KEEP = /model|engine|alternator|generator|prime|stand\s*-?by|continuous|rated|output|power|frequency|speed|brand|make|manufacturer|发动机|发电机|型号|功率|品牌|厂家/i;
export function sheetOf(text) {
  const rows = [];
  // "| Engine | Alternator" and the two lines under it (makes, then models: GFE sheets) are kept as they are.
  let stack = 0;
  for (const l of text.split("\n")) {
    if (l.length > 220) continue;
    const s = C.cellsOf(l);
    if (s.length === 2 && /^engine$/i.test(s[0]) && /^alternator$/i.test(s[1])) { rows.push(l); stack = 2; continue; }
    if (stack && s.length >= 2) { stack--; if (!rows.includes(l)) rows.push(l); continue; }
    // Section headings stay: they tell which part a bare "Model" line is about (catalog.js headingOf).
    if (["engine", "alternator", null].includes(C.headingOf(l))) { rows.push(l); continue; }
    const c = C.cellsOf(l);
    if (c.length < 2 || c.length > 8) continue;
    const label = c[0];
    if (label.length > 60 || !/[a-z一-鿿]{2}/i.test(label) || /^[\d.,\s]+$/.test(label)) continue;
    if (!c.slice(1).some((v) => /[\da-z一-鿿]/i.test(v))) continue;
    if (!C.specKey(label) && !KEEP.test(label)) continue;
    if (!rows.includes(l)) rows.push(l);
  }
  // Headings with nothing under them are dropped; the sheet must name an engine or alternator model.
  const kept = rows.filter((l, i) => C.headingOf(l) === undefined || (rows[i + 1] && C.headingOf(rows[i + 1]) === undefined));
  const names = kept.some((l) => /(engine|alternator|generator)\s*(model|type)|发动机型号|发电机型号|^(\|\s*)?(diesel\s*)?engine\s*[|:：]/i.test(l))
    || kept.some((l, i) => ["engine", "alternator"].includes(C.headingOf(l)) && kept.slice(i + 1, i + 30).some((x) => /^\|\s*(model|型号)\s*[|:：]/i.test(x)));
  return names && kept.filter((l) => C.headingOf(l) === undefined).length >= 4 ? kept : [];
}

async function download(url) {
  const r = await fetch(url, { headers: { "User-Agent": UA, "Accept-Language": "en,zh-CN;q=0.8" }, redirect: "follow", signal: AbortSignal.timeout(60000) });
  if (!r.ok) throw new Error("HTTP " + r.status);
  const type = r.headers.get("content-type") || "";
  const buf = Buffer.from(await r.arrayBuffer());
  if (buf.length > 20 << 20) throw new Error("too large");
  if (type.includes("pdf") || buf.subarray(0, 5).toString("latin1") === "%PDF-") {
    const tmp = path.join(os.tmpdir(), `ds-${process.pid}-${Math.random().toString(36).slice(2)}.pdf`);
    fs.writeFileSync(tmp, buf);
    try { return { url: r.url || url, pdf: true, text: pdfText(execFileSync("pdftotext", ["-table", "-enc", "UTF-8", tmp, "-"], { maxBuffer: 64 << 20, timeout: 60000 }).toString("utf8")) }; }
    finally { fs.rmSync(tmp, { force: true }); }
  }
  if (!/html/i.test(type)) throw new Error("not a page: " + type);
  const head = buf.subarray(0, 4000).toString("latin1");
  const cs = (type.match(/charset=([\w-]+)/i) || head.match(/charset=["']?([\w-]+)/i) || [, "utf-8"])[1].toLowerCase();
  let html; try { html = new TextDecoder(cs === "gb2312" || cs === "gbk" ? "gb18030" : cs).decode(buf); } catch { html = buf.toString("utf8"); }
  return { url: r.url || url, pdf: false, html, text: htmlToText(html) };
}

// One supplier. `root` (the suppliers folder) and the readSheets options (getPage, getDoc…) are for the tests.
export async function crawl(id, { root = ROOT, ...opts } = {}) {
  const specFile = path.join(root, "specs", `${id}.json`), recFile = path.join(root, "cn", `${id}.json`);
  if (!fs.existsSync(specFile) || !fs.existsSync(recFile)) return { id, pages: 0, sheets: 0, rows: 0 };
  const rec = JSON.parse(fs.readFileSync(recFile, "utf8"));
  if (!rec.website) return { id, pages: 0, sheets: 0, rows: 0 };
  const pages = [...new Set(JSON.parse(fs.readFileSync(specFile, "utf8")).map((t) => t.url))];
  const r = await readSheets({ id, pages, deadline: Date.now() + SOFT_MS, ...opts });
  const { found, saved, read, tried, failed } = r, more = { fails: r.fails, ended: r.ended, left: r.left, pagesLeft: r.pagesLeft, why: r.why };
  scans.push(...r.scans);
  const outFile = path.join(root, "datasheets", `${id}.json`), dir = path.join(root, "sources", id);
  const old = fs.existsSync(outFile) ? JSON.parse(fs.readFileSync(outFile, "utf8")) : [];
  const oldRows = old.reduce((a, t) => a + t.rows.length, 0);
  // A run that did not read everything (a site ended early, the time or link guard, links / pages that failed) keeps
  // each old datasheet it did not download again, as crawl-specs keeps pages (soát #1478 lần 2 N2: the old datasheets
  // were all removed as soon as the new ones made up the number of lines).
  if (failed || r.left || r.pagesLeft || r.ended.length) {
    const back = carrySheets(old, r.got, r.next, (m) => { const f = path.join(dir, `${m}.md`); return fs.existsSync(f) ? fs.readFileSync(f, "utf8") : null; });
    found.push(...back.found); saved.push(...back.pages); more.carried = back.pages.length;
  }
  const rows = found.reduce((a, t) => a + t.rows.length, 0);
  // A site that is down or blocks the crawl never wipes the datasheets found before.
  if (rows < oldRows || !rows) return { id, read, tried, failed, sheets: saved.length, rows, kept: oldRows || null, ...more };
  // Only the datasheets (1001–1999): internet finds (2001+), controller pages (3001+) and OCR (4001+) stay (2026-11-04).
  for (const f of fs.existsSync(dir) ? fs.readdirSync(dir) : []) if (isSheetNo(fileNo(f))) fs.rmSync(path.join(dir, f));
  fs.mkdirSync(dir, { recursive: true });
  for (const p of saved) fs.writeFileSync(path.join(dir, `${p.n}.md`), p.body, "utf8");
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, JSON.stringify(found, null, 1) + "\n", "utf8");
  return { id, read, tried, failed, sheets: saved.length, rows, ...more };
}

// Reads the datasheet links of `pages` (product page addresses): { found, saved, scans, read, tried, failed, fails, ended,
// left, pagesLeft, why }. As crawl-specs.mjs readSite: a site whose first page gives no answer is asked again after the
// pauses of `retry`, then ends; a 429 ends it; `inARow` failures in a row (no answer, 401 / 403 / 429) end it. A link is
// one address by urlKey (http / https, www., last "/"). Past `max` / `guard` links or `deadline` the links and pages left
// are counted, not read.
export async function readSheets({ id, pages, getPage = get, getDoc = download, max = MAX, guard = LINK_GUARD, deadline = Infinity, retry = RETRY_MS, inARow = IN_A_ROW }) {
  // Links are followed on the site of the page they are on (a record with otherWebsites has pages on two sites).
  const hostOf = (u) => new URL(u).hostname.replace(/^www\.|^m\./, "");
  const seen = new Set(), got = new Set(), leftLinks = new Set(), found = [], saved = [], scans = [], fails = new Map(), ended = new Map(), answered = new Set(), row = new Map();
  let n = FIRST, read = 0, tried = 0, failed = 0, pagesLeft = 0;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const time = () => Date.now() < deadline;
  const ok = (host) => { answered.add(host); row.set(host, 0); };
  const fail = (host, e, u, page) => {
    const f = failOf(e), refuses = f.kind === "http" && [401, 403, 429].includes(f.status);
    fails.set(f.label, (fails.get(f.label) || 0) + 1); failed++;
    if (process.env.DEBUG) console.log("  x", u, f.label, e.message);
    if (f.kind === "http" && !refuses) answered.add(host);
    const r = f.kind === "conn" || refuses ? (row.get(host) || 0) + 1 : 0; row.set(host, r);
    if (page && !answered.has(host) && f.kind === "conn") ended.set(host, `trang đầu không trả lời (${f.label}${retry.length ? `, thử ${retry.length + 1} lần` : ""})`);
    else if (f.kind === "http" && f.status === 429) ended.set(host, "HTTP 429: site đòi chậm lại, không đọc tiếp");
    else if (r >= inARow) ended.set(host, `${r} lần liền không trả lời / từ chối (lần cuối ${f.label})`);
  };
  for (const page of pages) {
    const host = hostOf(page);
    if (ended.has(host) || !time() || tried >= Math.min(max, guard)) { pagesLeft++; continue; }
    let html = null;
    for (let i = 0; ; i++) {
      try { ({ html } = await getPage(page)); break; } catch (e) {
        if (answered.has(host) || failOf(e).kind !== "conn" || i >= retry.length || !time()) { fail(host, e, page, true); break; }
        await sleep(retry[i]);
      }
    }
    if (html == null) continue;
    read++; ok(host);
    for (const link of datasheetLinks(html, page, host)) {
      const k = urlKey(link.url), lh = hostOf(link.url);
      if (seen.has(k)) continue;
      if (tried >= max || tried >= guard || !time() || ended.has(lh)) { leftLinks.add(k); continue; }
      seen.add(k); leftLinks.delete(k); tried++;
      let d; try { d = await getDoc(link.url); ok(lh); } catch (e) { fail(lh, e, link.url, false); continue; }
      got.add(k); got.add(urlKey(d.url));
      // A PDF with (almost) no text is a scan: listed in datasheets/_scans.json for OCR (ocr-specs.mjs), not read here.
      if (d.pdf && d.text.replace(/\s+/g, "").length < 200) { scans.push({ id, url: d.url, from: page, text: link.text }); continue; }
      // Tables of several models (rows), then the sheet of one model (label lines).
      const tables = tablesOf(d.text).filter((t) => !t.sheet && t.rows.length >= 2);
      const sheet = sheetOf(d.text);
      if (!tables.length && !sheet.length) continue;
      const title = d.pdf ? `Datasheet: ${link.text || decodeURIComponent(new URL(d.url).pathname.split("/").pop())}` : htmlToText((d.html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [, link.text])[1]).replace(/\s+/g, " ").trim().slice(0, 200);
      saved.push({ n, body: `URL: ${d.url}\nAccessed: ${new Date().toISOString().slice(0, 10)}\nFrom: ${page}\n\n${d.text}\n` });
      for (const t of tables) found.push({ n, url: d.url, title, from: page, header: t.header, rows: t.rows });
      if (sheet.length) found.push({ n, url: d.url, title, from: page, header: [], rows: sheet });
      if (process.env.DEBUG) console.log("  +", n, d.url, tables.length, sheet.length);
      n = nextSheetNo(n);
    }
  }
  const left = leftLinks.size, why = !left && !pagesLeft ? "" : !time() ? "hết giờ" : tried >= guard ? `chạm chốt ${guard} link` : tried >= max ? `--max ${max}` : ended.size ? "site dừng sớm" : "";
  return { found, saved, scans, read, tried, failed, fails, ended: [...ended].map(([h, w]) => `${h}: ${w}`), left, pagesLeft, why, got, next: n };
}
// Old datasheets (datasheets/<id>.json) whose address this run did not download (`got`: urlKeys): their tables and
// their saved file go on under new numbers from `n`, when the file of that number is still that datasheet's own
// ("URL: <address>" first). → { found, pages: [{ n, body }], n }.
export function carrySheets(old, got, n, read) {
  const out = { found: [], pages: [], n }, numbered = new Map();
  for (const t of old) {
    if (got.has(urlKey(t.url))) continue;
    if (!numbered.has(t.n)) {
      const body = read(t.n), first = body ? body.split("\n", 1)[0].replace(/^URL:\s*/, "").trim() : "";
      numbered.set(t.n, body && urlKey(first) === urlKey(t.url) ? out.n : null);
      if (numbered.get(t.n) != null) { out.pages.push({ n: out.n, body }); out.n = nextSheetNo(out.n); }
    }
    if (numbered.get(t.n) != null) out.found.push({ ...t, n: numbered.get(t.n) });
  }
  return out;
}
// The result line of one supplier ("<id>: N trang đọc, …"), with why pages / links failed and what was left over.
export function sheetLine(r) {
  const left = r.left || r.pagesLeft ? `, CÒN ${r.left || 0} link${r.pagesLeft ? ` + ${r.pagesLeft} trang` : ""} chưa đọc (${r.why || "dừng giữa chừng"})` : "";
  return `${r.id}: ${r.read} trang đọc, ${r.tried} link datasheet, ${r.sheets} datasheet có thông số, ${r.rows} dòng${r.kept ? ` (ít hơn lần trước, giữ ${r.kept} dòng cũ)` : ""}${r.carried ? `, giữ ${r.carried} tờ cũ chưa đọc lại` : ""}${r.fails && r.fails.size ? `, lỗi: ${tallyText(r.fails)}` : ""}${(r.ended || []).map((x) => `, DỪNG ${x}`).join("")}${left}`;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  let v = ""; try { v = execFileSync("pdftotext", ["-v"], { stdio: ["ignore", "pipe", "pipe"] }).toString(); } catch (e) { v = `${e.stdout || ""}${e.stderr || ""}`; } // xpdf 4.06 prints the version on stdout and exits 99
  if (!/xpdf|Glyph & Cog/i.test(v)) { console.error("Cần pdftotext của xpdf (có -table), ví dụ bản cài trong Git for Windows."); process.exit(2); }
  const ids = only.length ? only : fs.readdirSync(path.join(ROOT, "specs")).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5));
  let next = 0;
  // Suppliers whose pages and links all answered: only their old scan entries are replaced by this run's.
  const complete = new Set();
  const work = async () => { while (next < ids.length) { const id = ids[next++]; try { const r = await crawl(id); if (!r.failed && !r.left && !r.pagesLeft) complete.add(id); if (r.read != null) console.log(sheetLine(r)); } catch (e) { console.log(`${id}: lỗi ${e.message}`); } } };
  await Promise.all(Array.from({ length: 6 }, work));
  await closeBrowser();
  const scanFile = path.join(ROOT, "datasheets", "_scans.json");
  const old = fs.existsSync(scanFile) ? JSON.parse(fs.readFileSync(scanFile, "utf8")).filter((s) => !complete.has(s.id) && !scans.some((x) => x.id === s.id && x.url === s.url)) : [];
  fs.writeFileSync(scanFile, JSON.stringify([...old, ...scans].sort((a, b) => a.id.localeCompare(b.id)), null, 1) + "\n", "utf8");
  console.log(`${scans.length} PDF scan (không có chữ) ghi ở datasheets/_scans.json`);
}
