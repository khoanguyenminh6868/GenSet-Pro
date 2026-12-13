// Finds the spec tables of each supplier's gensets: node suppliers/crawl-specs.mjs [id ...] [--max <pages>]
// From the website in cn/<id>.json it follows same-site product/series links until none is left (no page limit, Khoa
// 12/12/2026; --max sets one for a trial), saves every page that has a power table as sources/<id>/<n>.md (n from 101,
// see pageNo), and writes specs/<id>.json = [{ n, url, title, header, rows }]
// with the table lines exactly as saved. merge-specs.mjs then adds them to the record; verify.mjs checks each line.
// --urls <file>: reads exactly the addresses of the file (one a line, in that order), follows no link; for a site read
// from a chosen list of pages. --delay <ms>: a pause before each page. --force: write even when there are fewer table
// lines than last time (only with a supplier named; compare the records yourself).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const MAX = (args.includes("--max") && Number(args[args.indexOf("--max") + 1])) || Infinity;
// Only against sites that make new addresses for ever (filters, calendars, endless paging): a site stops at PAGE_GUARD
// pages, and one path is opened with at most QUERY_GUARD different "?…" parts. What is left over is always reported.
const PAGE_GUARD = Number(process.env.CRAWL_PAGE_GUARD) || 5000, QUERY_GUARD = Number(process.env.CRAWL_QUERY_GUARD) || 300;
// Numbers of the saved files. 101–999 and 1001–1999 were enough while a crawl stopped at 150 pages; a site with more goes
// on at 10001 (product pages) and 20001 (datasheets). 2001–9999 belong to other tools (suppliers/CLAUDE.md "Số nguồn").
// Past the last number of a range (19999, 29999) there is no number left: an error, never a number of another tool
// (web/catalog.js has the same isPageNo / isSheetNo for the browser; crawl-so-tran.test.mjs keeps them equal).
const full = (what) => { throw new Error(`hết dải số ${what}: không ghi gì, cần dải mới (suppliers/CLAUDE.md "Số nguồn")`); };
export const pageNo = (i) => (i < 899 ? 101 + i : i < 899 + 9999 ? 10001 + i - 899 : full("trang cào 101–999, 10001–19999"));
export const sheetNo = (i) => (i < 999 ? 1001 + i : i < 999 + 9999 ? 20001 + i - 999 : full("tờ 1001–1999, 20001–29999"));
export const isPageNo = (n) => (n >= 101 && n <= 999) || (n >= 10001 && n <= 19999);
export const isSheetNo = (n) => (n >= 1001 && n <= 1999) || (n >= 20001 && n <= 29999);
export const nextPageNo = (n) => (n === 999 ? 10001 : n === 19999 ? full("trang cào 101–999, 10001–19999") : n + 1);
export const nextSheetNo = (n) => (n === 1999 ? 20001 : n === 29999 ? full("tờ 1001–1999, 20001–29999") : n + 1);
// Why a request failed, in words that say what to do (run 48946209507: keypower read 0 pages in 18 minutes and the log
// said nothing). Node's fetch throws "fetch failed" with the reason in e.cause (its connect timeout is 10 seconds:
// UND_ERR_CONNECT_TIMEOUT); our own 25-second limit is a TimeoutError. kind: "http" (the site answered), "conn" (no
// answer: worth a second try a little later), "other".
export function failOf(e) {
  const msg = String(e?.message || e || ""), http = msg.match(/^HTTP (\d{3}|null|undefined)\b/);
  if (http) return { kind: "http", status: +http[1] || 0, label: `HTTP ${http[1]}` };
  // A string code only: a DOMException has a number there (23 for TimeoutError).
  const code = [e?.cause?.code, e?.code, e?.cause?.cause?.code].find((c) => typeof c === "string" && c) || "";
  const name = String(e?.name || ""), why = (w) => ({ kind: "conn", code, label: code ? `${w} (${code})` : w });
  if (/CONNECT_TIMEOUT|ETIMEDOUT/.test(code)) return why("hết giờ kết nối");
  if (/HEADERS_TIMEOUT|BODY_TIMEOUT/.test(code) || /Timeout|Abort/.test(name) || /aborted due to timeout/i.test(msg)) return why("hết giờ chờ trang");
  if (/ENOTFOUND|EAI_AGAIN|EAI_NONAME|ENODATA/.test(code)) return why("DNS");
  if (/CERT|TLS|SSL|SELF_SIGNED|UNABLE_TO|HOSTNAME_MISMATCH|EPROTO/i.test(code)) return why("TLS");
  if (/ECONNREFUSED/.test(code)) return why("từ chối kết nối");
  if (/ECONNRESET|EPIPE|SOCKET|UND_ERR_CLOSED/.test(code)) return why("ngắt kết nối");
  if (/EHOSTUNREACH|ENETUNREACH|ENETDOWN/.test(code)) return why("không tới được máy chủ");
  if (code) return why("lỗi mạng");
  if (msg === "fetch failed") return why("lỗi mạng");
  return { kind: "other", code: "", label: msg.slice(0, 60) || "lỗi" };
}
// "12 × HTTP 403, 3 × hết giờ kết nối (UND_ERR_CONNECT_TIMEOUT)", most first.
export const tallyText = (tally) => [...tally].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([k, v]) => `${v} × ${k}`).join(", ");
// The first page of a site that gives no answer is asked again after these pauses (CRAWL_RETRY_MS: "10000,30000"); one
// that still gives none ends the site at once, so its hundreds of old pages are not asked one by one. 401 / 403 / 429
// are not asked again (a site that refuses is not pushed).
export const RETRY_MS = String(process.env.CRAWL_RETRY_MS ?? "10000,30000").split(",").filter((x) => x.trim() !== "").map(Number).filter((x) => x >= 0);
// Pages in a row that give no answer (or 401 / 403 / 429) before the site ends: the site has gone or refuses us.
export const IN_A_ROW = Number(process.env.CRAWL_FAIL_IN_A_ROW) || 20;
// The number of a saved file ("10001.md" → 10001), null for another file.
export const fileNo = (f) => (/^\d+\.md$/.test(f) ? parseInt(f, 10) : null);
// Links naming a power (address or visible text) are read first, then pages that look like one model or series.
const STRONG = /(\d\s?k\s?va|\d\s?kw)/i;
const MODELISH = /(\d+\s?k?va|\d+\s?kw|-pd\d|\/pd\d|product[-_/]?(detail|show)|\/products?\/[^/]+\.html|series|_p\d|\/p\d+|detail)/i;
const valueOf = (k) => (args.includes(k) ? args[args.indexOf(k) + 1] : null);
const DELAY = Number(valueOf("--delay")) || 0, URLS = valueOf("--urls"), FORCE = args.includes("--force");
const only = args.filter((a, i) => !a.startsWith("--") && !["--max", "--delay", "--urls"].includes(args[i - 1]));
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";
const LINK = /(product|engine|generator|genset|gen-set|diesel|series|cummins|perkins|weichai|yuchai|sdec|shangchai|deutz|volvo|mtu|mitsubishi|doosan|baudouin|kubota|yanmar|isuzu|ricardo|fawde|lovol|kva|kw|silent|open|container|gas|marine|alternator|power|chanpin|产品|机组|发动机|柴油机|发电机|pd\d|pl\d)/i;
// Globalso sites (Google Translate) link ~100 language copies of each page; they used up the crawl budget
// (hichaipower.com 2026-11-13: 150 pages read, 2 with tables).
const SKIP = /(\/(ar|ru|es|fr|pt|de|it|ne|hi|th|vi|id|tr|ja|ko|pl|nl|fa|ur|bn|ms|uk|he|ro|cs|hu|el|sv|fi|da|no|tl|my|km|lo|si|kk|uz|az|am|sw|ha|yo|ig|zh-c[nt]|zh-tw|ga|eu|ca|eo|sq|hy|be|bs|bg|ceb|ny|co|hr|et|fy|gl|ka|gu|ht|haw|iw|hmn|is|jw|kn|ku|ky|la|lv|lt|lb|mk|mg|ml|mt|mi|mr|mn|pa|ps|sr|st|sk|sl|so|sm|gd|sn|sd|su|tg|ta|te|xh|yi|zu|rw|tt|or|tk|ug|af|cy)(\/|$)|(^|[/_.?=-])(news|blog|article|contact|about|faq|video|case|project|service|login|cart|tags?|privacy|sitemap)s?([/_.?=-]|$)|\.(jpg|jpeg|png|gif|webp|pdf|zip|doc|xls)(\?|$))/i;
// The Chinese words stand outside the \b…\b: a word boundary needs a letter or digit next to it, so "额定功率" or
// "| 备用 | 常用" never matched and a table titled only in Chinese was dropped (huayuan-weifang n113, 23/11/2026).
const POWER = /\b(k\s?va|kw|kwe|prime|standby|备用|常用|功率)\b/i;
// Only the full Chinese terms for a rated output, and only in the header (POWER_ZH below): "功率" alone is also in
// 功率因数 (power factor, jiangchai-xuzhou's label tables), "备用" / "常用" in 备用电源 (the use of the set,
// zhengdian-zhengzhou), and "额定功率" is a row label of nenjo's alternator sheets.
const POWER_ZH = /额定功率|备用功率|常用功率|主用功率/;
// Every website of a record: `website` first, then `otherWebsites` (a company with two sites, 2026-11-18).
export const websitesOf = (rec) => [...new Set([rec?.website, ...(rec?.otherWebsites || [])].map((u) => String(u || "").trim()).filter(Boolean))];

const entities = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", middot: "·", deg: "°", times: "×", plusmn: "±", ldquo: "“", rdquo: "”", lsquo: "‘", rsquo: "’", ndash: "–", mdash: "—", reg: "®", trade: "™", copy: "©", emsp: " ", ensp: " ", le: "≤", ge: "≥", asymp: "≈", sup2: "²", sup3: "³", micro: "µ", divide: "÷", hellip: "…", bull: "•" };
// "&amp;le;" (an entity written twice, as some site editors save it) reads as "≤".
const decode = (s) => s.replace(/&amp;(?=(#x[0-9a-f]+|#\d+|[a-z]+\d?);)/gi, "&").replace(/&(#x[0-9a-f]+|#\d+|[a-z]+\d?);/gi, (m, e) =>
  e[0] === "#" ? charRef(e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10), m) : entities[e.toLowerCase()] ?? m);
// "&#1114112;" is past the last code point: left as written (String.fromCodePoint throws).
const charRef = (n, m) => (n <= 0x10ffff ? String.fromCodePoint(n) : m);
// In a table, rows and cells come from the tags only: a newline in the HTML source is a space there, and a cell stays
// on one line though editors often wrap its text in <p> / <div> / <br> ("Rate Power(kva)<br>(prime/standby)").
// Either one otherwise puts every cell on a line of its own and the table is not seen. Outside tables source
// newlines still break lines: some sites show their spec lists with CSS white-space: pre-line.
const cellLine = (html) => html.replace(/<table\b[\s\S]*?<\/table>/gi, (t) => t.replace(/\s+/g, " ")).replace(/<(t[dh])\b[^>]*>([\s\S]*?)(?=<\/?t[dhr]\b|<\/table)/gi, (m, tag, inner) =>
  `<${tag}>` + inner.replace(/<br\s*\/?>|<\/?(p|div|li|ul|ol|h[1-6]|section|article|dd|dt|dl)\b[^>]*>/gi, " "));
// fetch-source.mjs uses this too, so a saved page reads the same either way.
// Cloudflare hides e-mail addresses as hex XOR-ed with the first byte ("[email protected]" on the page).
const cfEmail = (hex) => { const k = parseInt(hex.slice(0, 2), 16); let s = ""; for (let i = 2; i < hex.length; i += 2) s += String.fromCharCode(parseInt(hex.slice(i, i + 2), 16) ^ k); return s; };
export function htmlToText(html) {
  html = html.replace(/<(span|a)\b[^>]*data-cfemail="([0-9a-f]+)"[^>]*>[\s\S]*?<\/\1>/gi, (_, t, x) => cfEmail(x));
  return decode(cellLine(html
    .replace(/<(script|style|noscript|svg|template)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " "))
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|tr|h[1-6]|table|section|article|dd|dt)>/gi, "\n")
    .replace(/<t[dh][^>]*>/gi, " | ")
    .replace(/<[^>]+>/g, " "))
    .split("\n").map((l) => l.replace(/[ \t ]+/g, " ").trim()).filter(Boolean).join("\n");
}
// --render: open each page in Chromium, for sites that build their tables with JavaScript: playwright-core from
// PLAYWRIGHT_CORE (a path to its index.mjs), else the bot kit's on the Windows PC, else the installed package.
const RENDER = args.includes("--render");
let browser = null;
export const closeBrowser = async () => { if (browser) await browser.close(); browser = null; };
export async function getRendered(url) {
  if (!browser) {
    const kit = "file:///C:/Projects/GenSet%20Pro/genbid-hsmt/node_modules/playwright-core/index.mjs";
    const where = process.env.PLAYWRIGHT_CORE ? pathToFileURL(process.env.PLAYWRIGHT_CORE).href : process.platform === "win32" ? kit : "playwright-core";
    const { chromium } = await import(where);
    browser = await chromium.launch({ headless: true });
  }
  const page = await browser.newPage({ userAgent: UA });
  try {
    const r = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30000 });
    if (!r || !r.ok()) throw new Error("HTTP " + (r && r.status()));
    await page.waitForTimeout(2500);
    return { html: await page.content(), url: page.url() };
  } finally { await page.close().catch(() => {}); }
}
// ---- NHÁNH THỬ thu-cao/dot6 (web-dot-6, 13/12/2026), KHÔNG merge: lịch sự theo brief điều phối ----
// robots.txt (nhóm Chrome / Mozilla, không có thì "*"), ≥ 1,5 s giữa hai yêu cầu cùng host (Crawl-delay nếu lớn hơn,
// trần 10 s); 401 / 403 / 429 / TLS / CAPTCHA / trang đăng nhập → DỪNG cả host (không hỏi thêm gì), ghi dòng "POLITE";
// địa chỉ robots cấm → lỗi "robots.txt cấm" (bảng cũ giữ). Không vào wincogen.com.
const POLITE_GAP = 1500, robotsCache = new Map(), lastHit = new Map(), stoppedHosts = new Map();
const polHost = (u) => { try { return new URL(u).hostname.replace(/^www\.|^m\./, ""); } catch { return ""; } };
const CAPTCHA_RE = /captcha|cf-chl|challenge-platform|verify you are human|are you a robot|attention required|安全验证|滑动验证|人机验证/i;
const LOGIN_RE = /(^|\/)(login|signin|sign-in|member\/login|passport)(\/|\.|\?|$)/i;
async function robotsOf(u) {
  const o = new URL(u).origin;
  if (robotsCache.has(o)) return robotsCache.get(o);
  let txt = "", status = 0;
  try { await politeWait(o + "/robots.txt", 0); const r = await fetch(o + "/robots.txt", { headers: { "User-Agent": UA }, redirect: "follow", signal: AbortSignal.timeout(20000) }); status = r.status; if (r.ok) txt = await r.text(); } catch { status = -1; }
  const groups = []; let cur = null, lastUA = false;
  for (const raw of txt.split(/\r?\n/)) {
    const l = raw.replace(/#.*/, "").trim(); const m = l.match(/^([a-z-]+)\s*:\s*(.*)$/i); if (!m) continue;
    const k = m[1].toLowerCase(), v = m[2].trim();
    if (k === "user-agent") { if (!lastUA) groups.push((cur = { agents: [], rules: [], delay: 0 })); cur.agents.push(v.toLowerCase()); lastUA = true; continue; }
    lastUA = false;
    if (!cur) continue;
    if (k === "disallow" && v) cur.rules.push([false, v]);
    else if (k === "allow" && v) cur.rules.push([true, v]);
    else if (k === "crawl-delay") cur.delay = Number(v) || 0;
  }
  const g = groups.find((x) => x.agents.some((a) => a !== "*" && /chrome|mozilla/.test(a))) || groups.find((x) => x.agents.includes("*")) || { rules: [], delay: 0 };
  const rec = { status, rules: g.rules, delay: Math.min(10, g.delay || 0) };
  robotsCache.set(o, rec);
  console.log(`POLITE robots ${o} status=${status} rules=${rec.rules.length} crawlDelay=${rec.delay}`);
  return rec;
}
const ruleRe = (p) => new RegExp("^" + p.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\\\$$/, "$"));
async function robotsAllow(u) {
  const r = await robotsOf(u), { pathname, search } = new URL(u), p = pathname + search;
  let best = null;
  for (const [a, pre] of r.rules) if (ruleRe(pre).test(p) && (!best || pre.length > best[1].length || (pre.length === best[1].length && a))) best = [a, pre];
  return !best || best[0];
}
async function politeWait(u, delay) {
  const o = new URL(u).origin, gap = Math.max(POLITE_GAP, (delay || 0) * 1000), d = (lastHit.get(o) || 0) + gap - Date.now();
  if (d > 0) await new Promise((r) => setTimeout(r, d));
  lastHit.set(o, Date.now());
}
const politeStop = (u, why) => { const h = polHost(u); if (!stoppedHosts.has(h)) { stoppedHosts.set(h, why); console.log(`POLITE DỪNG ${h}: ${why} (${u})`); } };
async function politeAsk(u) {
  const h = polHost(u);
  if (/(^|\.)wincogen\.com$/i.test(h)) throw new Error("không vào wincogen.com (brief)");
  if (stoppedHosts.has(h)) throw new Error(`site đã dừng: ${stoppedHosts.get(h)}`);
  if (!(await robotsAllow(u))) { console.log(`POLITE robots cấm ${u}`); throw new Error("robots.txt cấm"); }
  await politeWait(u, (await robotsOf(u)).delay);
}
function politeCheck(u, e, html, finalUrl) {
  if (e) {
    const f = failOf(e);
    if (f.kind === "http" && [401, 403, 429].includes(f.status)) politeStop(u, f.label);
    else if (f.kind === "conn" && /TLS/.test(f.label)) politeStop(u, f.label);
    return;
  }
  const title = (String(html).match(/<title[^>]*>([\s\S]{0,300}?)<\/title>/i) || [, ""])[1];
  const text = htmlToText(html);
  if (/cf-chl|challenge-platform/i.test(html) || CAPTCHA_RE.test(title) || (text.length < 1500 && CAPTCHA_RE.test(text))) { politeStop(u, "CAPTCHA"); throw new Error("CAPTCHA"); }
  if (finalUrl && finalUrl !== u && LOGIN_RE.test(new URL(finalUrl).pathname)) { politeStop(u, "trang đăng nhập"); throw new Error("trang đăng nhập"); }
}
const getRaw = async (url) => {
  if (RENDER) return getRendered(url);
  const r = await fetch(url, { headers: { "User-Agent": UA, "Accept-Language": "en,zh-CN;q=0.8" }, redirect: "follow", signal: AbortSignal.timeout(25000) });
  if (!r.ok || !/html/i.test(r.headers.get("content-type") || "html")) throw new Error("HTTP " + r.status);
  const buf = Buffer.from(await r.arrayBuffer());
  const head = buf.subarray(0, 4000).toString("latin1");
  const cs = ((r.headers.get("content-type") || "").match(/charset=([\w-]+)/i) || head.match(/charset=["']?([\w-]+)/i) || [, "utf-8"])[1].toLowerCase();
  let html; try { html = new TextDecoder(cs === "gb2312" || cs === "gbk" ? "gb18030" : cs).decode(buf); } catch { html = buf.toString("utf8"); }
  return { html, url: r.url || url };
};
export async function get(url) {
  await politeAsk(url);
  let page;
  try { page = await getRaw(url); } catch (e) { politeCheck(url, e); throw e; }
  politeCheck(url, null, page.html, page.url);
  return page;
}
async function getUnused(url) {
  if (RENDER) return getRendered(url);
  const r = await fetch(url, { headers: { "User-Agent": UA, "Accept-Language": "en,zh-CN;q=0.8" }, redirect: "follow", signal: AbortSignal.timeout(25000) });
  if (!r.ok || !/html/i.test(r.headers.get("content-type") || "html")) throw new Error("HTTP " + r.status);
  const buf = Buffer.from(await r.arrayBuffer());
  const head = buf.subarray(0, 4000).toString("latin1");
  const cs = ((r.headers.get("content-type") || "").match(/charset=([\w-]+)/i) || head.match(/charset=["']?([\w-]+)/i) || [, "utf-8"])[1].toLowerCase();
  let html; try { html = new TextDecoder(cs === "gb2312" || cs === "gbk" ? "gb18030" : cs).decode(buf); } catch { html = buf.toString("utf8"); }
  return { html, url: r.url || url };
}
// Same-site links whose address or visible text names a product (CMS addresses like ?pageId=... say nothing).
// The address may be unquoted (<a href=/products/>). lang: a language part of the address the site itself sent us to
// (a site that answers every visit from Vietnam with /vi/), followed like an English one.
// Relative links resolve against the page's <base href> when it has one, as a browser does (trinh-cao-vong-link,
// 12/12/2026): every page of powerpackgenerator.com has <base href="https://www.powerpackgenerator.com/"> and links
// "products/diesel-generators.html" / "../baudouin-diesel-generator-pg50-b.html". Read against the page address they
// became /products/products/…, which the site answers with its "Tüm Ürünler" page (0 tables): 4,030 of 4,032 pages of
// run 48964093190, and the machine pages were never read again.
// Only a real <base> (soát #1532 M1): the first one with an href in <head> (all of the page when it has no <head>), not
// one inside a comment or a <script> ("<!-- <base href="http://dev.local/"> -->" took every link off the site), and not
// one naming another host than the page's ("<base href="http://staging.other.com/">"): the page address then.
export const baseOf = (html, url) => {
  const s = String(html || "").replace(/<!--[\s\S]*?(-->|$)/g, " ").replace(/<(script|style|noscript|template)\b[\s\S]*?(<\/\1\s*>|$)/gi, " ");
  const head = (s.match(/<head\b[\s\S]*?(<\/head\s*>|<body\b)/i) || [s])[0];
  const m = head.match(/<base\b[^>]*?\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>"']+))/i);
  if (!m) return url;
  try {
    const b = new URL((m[1] ?? m[2] ?? m[3]).replace(/&amp;/g, "&").trim(), url);
    return /^https?:$/.test(b.protocol) && hostOf(b.href) === hostOf(url) ? b.href : url;
  } catch { return url; }
};
// How many times a run of path parts follows itself ("/products/products/x" → 1, "/a/b/a/b/x" → 1, "/p/p/p/x" → 2).
export const repeats = (pathname) => {
  const s = String(pathname || "").split("/").filter(Boolean);
  let n = 0;
  for (let k = 1; 2 * k <= s.length; k++) for (let i = 0; i + 2 * k <= s.length; i++) if (s.slice(i, i + k).join("/") === s.slice(i + k, i + 2 * k).join("/")) n++;
  return n;
};
// A relative link that makes the address repeat a part more than the page it is on and the link itself do: the mark of
// a link read against the wrong folder, each page one folder deeper (/products/products/products/…). An address the
// site writes out in full ("/products/products/x", "https://…") is read as written, and so is a relative link from a
// page whose own address has the repeat already ("y.html" on /products/products/x.html): a real page with two parts of
// the same name is not lost.
export const loopLink = (href, url, base) => {
  if (/^([a-z][a-z0-9+.-]*:|\/)/i.test(href)) return false;
  try {
    const n = repeats(new URL(url).pathname);
    return n > 0 && n > Math.max(repeats(new URL(".", base).pathname), repeats(new URL(href, "http://h.invalid/").pathname));
  } catch { return false; }
};
export const linksOf = (html, page, host, lang = null) => { const base = baseOf(html, page); return [...new Set([...html.matchAll(/<a\b[^>]*?href\s*=\s*(?:"([^"#]+)[^"]*"|'([^'#]+)[^']*'|([^\s>"'#]+)[^\s>]*)[^>]*>([\s\S]{0,400}?)<\/a>/gi)].map((m) => {
  m = [m[0], (m[1] || m[2] || m[3]).replace(/&amp;/g, "&").trim(), m[4]];
  try { const u = new URL(m[1], base).href; if (loopLink(m[1], u, base)) return null; const label = m[2].replace(/<[^>]+>/g, " "); return LINK.test(u) || (LINK.test(label) && !SKIP.test(label)) ? (STRONG.test(label) && !STRONG.test(u) ? u + "#0kva" : u) : null; } catch { return null; }
}).filter((u) => u && sameSite(u, host, lang)))]; };
const hostOf = (u) => { try { return new URL(u).hostname.replace(/^www\.|^m\./, ""); } catch { return ""; } };
const sameSite = (u, host, lang) => /^https?:/.test(u) && hostOf(u) === host && !SKIP.test(lang ? u.replace(`/${lang}/`, "/") : u);

// The reading order of one site (cao-keypower, 12/12/2026). Links naming a power used to go to the very front of one
// queue, so the group found last (Yuchai, the last entry of keypower.com's menu) took the whole page budget and 16 other
// engine makes were never read. Now the links stand in groups and the groups take turns:
// - "menu": links of the start pages that name no power (category pages). Every second page read is one of these, so
//   each category is opened early;
// - the other links, grouped by the engine make in the address, else by the page they were found on. The group with the
//   fewest pages read goes first (the older one when equal), and inside it the page whose links were read least, so two
//   categories of one make share that make's turns.
// Within a group: a power in the address or text, then pages that look like one model or series, then the rest; links
// seen on a page go before addresses only the sitemap names.
// Before all that, pages of one machine go before list pages (trinh-cao lần 3, soát #1478 lần 2 N1): a list, a page of
// a list, a category / brand / tag / search page or a keyword page ("<words>_sp") is read only when no other page is
// waiting (the menu still takes its turns). keypower.com makes thousands of keyword and paging addresses with "300kw" in
// them, which ranked with the machine pages: 1,845 of the 5,000 pages read were lists repeating machines that have
// their own page, and ~140 machine pages were never reached.
// A list address (path without ".html", or its query): "_sp" / "_sp_2" keyword pages, "_c23" / "_c23_2" / "_br1_2"
// category and brand pages, "products_9" / "product-2" (a small page number; "Products-38737575" is one product),
// "/page/33/", "?page=2", ".../category/", ".../tag/", ".../search/", "...-list".
export const LIST_URL = /(_sp(_\d+)?|_(c|br)\d+(_\d+)?|\bproducts?[_-]\d{1,3}|\/page\/\d+|\/(category|categories|product-category|tag|tags|search|list)(\/.*)?|[-_]list)\/?$|[?&](page|paged|pg)=\d+/i;
export const isListUrl = (u) => { try { const x = new URL(String(u).replace(/#0kva$/, "")); return LIST_URL.test(x.pathname.replace(/\.html?$/i, "") + x.search); } catch { return false; } };
const MAKE_IN_URL = /(cummins|perkins|weichai|yuchai|sdec|shangchai|deutz|volvo|mtu|mitsubishi|doosan|hyundai|baudouin|kubota|yanmar|isuzu|ricardo|fawde|lovol|scania|kohler|iveco|fpt)/i;
const bareUrl = (u) => String(u || "").replace(/#0kva$/, "").replace(/\/$/, "");
// The address asked for is the one the page wrote, "/" at the end kept (trinh-cao-dia-chi, 12/12/2026): it used to be
// asked without it, and starlightgenset.com answers "/300z1000", "/1000z4000", "/cummins" with 404 where "/300z1000/"
// is the page (88 × 404 in run 49005018849; 136 models of xingguang-jiangsu were never reached). urlKey still treats
// both spellings as one page. Only the "#0kva" mark of linksOf is taken off.
export const askUrl = (u) => String(u || "").replace(/#0kva$/, "");
// The same address with the last "/" of its path written the other way ("/x" ↔ "/x/"); null for the home page.
export const otherSlash = (u) => {
  try {
    const x = new URL(askUrl(u));
    if (x.pathname === "/" || !x.pathname) return null;
    x.pathname = x.pathname.endsWith("/") ? x.pathname.slice(0, -1) : x.pathname + "/";
    return x.href;
  } catch { return null; }
};
// One page however a site writes its address: http / https, with or without "www." / "m.", with or without the last "/"
// (crawl-so-tran.test.mjs: a site linking both "www.x.com/p" and "x.com/p" had every page read twice). Only to tell
// addresses apart; the address fetched and saved is the one first seen.
export const urlKey = (u) => bareUrl(u).replace(/^https?:\/\/(?:www\.|m\.)?/i, "//").replace(/^(\/\/[^/?#]+)/, (h) => h.toLowerCase());
export function crawlQueue() {
  const items = new Map(), reads = new Map(), done = new Set();
  let seq = 0, menuTurn = true;
  // from: the page the link was found on; null = the sitemap. start: that page is one of the start pages.
  const add = (link, from = null, start = false) => {
    const u = askUrl(link), k = urlKey(u), was = items.get(k);
    if (done.has(k) || (was && (was.from !== null || from === null))) return;
    const strong = STRONG.test(link), make = (new URL(u).pathname.match(MAKE_IN_URL) || [])[1];
    const group = start && !strong ? "menu" : make ? make.toLowerCase() : from ?? "sitemap";
    const sub = group + " " + (from ?? "");
    for (const g of [group, sub]) if (!reads.has(g)) reads.set(g, { n: 0, seq: seq++ });
    items.set(k, { url: u, from, group, sub, seq: seq++, tier: isListUrl(u) ? 1 : 0, rank: (from === null ? 3 : 0) + (strong ? 0 : MODELISH.test(u) ? 1 : 2) });
  };
  const first = (ok) => { let best = null; for (const [k, x] of items) if (ok(x) && (!best || x.rank < best.x.rank || (x.rank === best.x.rank && x.seq < best.x.seq))) best = { k, x }; return best; };
  const next = () => {
    if (!items.size) return null;
    const menu = first((x) => x.group === "menu");
    let pick = menuTurn ? menu : null;
    if (!pick) {
      const all = [...items.values()].filter((x) => x.group !== "menu"), linked = (x) => x.from !== null;
      // Machine pages first: only the lowest tier waiting takes part.
      const tier = Math.min(...all.map((x) => x.tier)), left = all.filter((x) => x.tier === tier);
      const least = (keys) => [...new Set(keys)].sort((a, b) => reads.get(a).n - reads.get(b).n || reads.get(a).seq - reads.get(b).seq)[0];
      const g = least(left.map((x) => x.group)), mine = left.filter((x) => x.group === g);
      const sub = least((mine.some(linked) ? mine.filter(linked) : mine).map((x) => x.sub));
      pick = g === undefined ? menu : first((x) => x.sub === sub && x.tier === tier);
    }
    menuTurn = !menuTurn;
    items.delete(pick.k); done.add(pick.k); reads.get(pick.x.group).n++; reads.get(pick.x.sub).n++;
    return pick.x.url;
  };
  return { add, next, left: () => items.size, skip: (u) => { done.add(urlKey(u)); items.delete(urlKey(u)); } };
}
// Addresses of /sitemap.xml (an index: its first 5 files, those named after products first) that look like a product or
// a series. No sitemap, or one that does not answer: none.
const SITEMAP_MAX = 5000, SITEMAP_FILES = 5;
export async function sitemapUrls(site, host, read = readXml) {
  const locs = (xml) => [...String(xml || "").matchAll(/<loc>\s*(?:<!\[CDATA\[)?\s*([^<\]\s]+)/gi)].map((m) => m[1].replace(/&amp;/g, "&"));
  const xml = await read(new URL("/sitemap.xml", site).href).catch(() => "");
  let urls = locs(xml), dropped = 0;
  if (/<sitemapindex/i.test(xml)) {
    const all = urls.filter((u) => hostOf(u) === host).sort((a, b) => /product/i.test(b) - /product/i.test(a)), files = all.slice(0, SITEMAP_FILES);
    dropped = all.length - files.length;
    urls = []; for (const f of files) urls.push(...locs(await read(f).catch(() => "")));
  }
  const ok = [...new Set(urls)].filter((u) => sameSite(u, host, null) && LINK.test(u) && (STRONG.test(u) || MODELISH.test(u)));
  // What was left out is said in the result line (soát #1478 N6: it used to be cut without a word).
  const out = ok.slice(0, SITEMAP_MAX);
  Object.defineProperty(out, "cut", { enumerable: false, value: [dropped ? `bỏ ${dropped} tệp sitemap sau ${SITEMAP_FILES} tệp đầu` : "", ok.length > SITEMAP_MAX ? `bỏ ${ok.length - SITEMAP_MAX} địa chỉ sitemap sau ${SITEMAP_MAX}` : ""].filter(Boolean).join(", ") });
  return out;
}
async function readXml(url) {
  await politeAsk(url);
  let r;
  try { r = await fetch(url, { headers: { "User-Agent": UA }, redirect: "follow", signal: AbortSignal.timeout(25000) }); } catch (e) { politeCheck(url, e); throw e; }
  if ([401, 403, 429].includes(r.status)) politeStop(url, "HTTP " + r.status + " (sitemap)");
  return r.ok ? await r.text() : "";
}
// Reads one site: the start pages, then the links in the order of crawlQueue, at most `max` pages. With `follow` false
// only the start pages are read, and a page refused with 403 / 429 ends the reading (a chosen list is not pushed
// through a site that refuses). Returns { read: addresses asked for, failed, fetched, fails: Map(why → count), ended }.
// A site ends early (ended = why): none of its start pages gives an answer, each asked again after the pauses of
// `retry` (one start page that hangs while another answers ends nothing); a 429 (the site
// asks us to slow down); `inARow` pages in a row with no answer or 401 / 403 / 429. Nothing is asked of it after that
// (no sitemap, no old pages); crawl() keeps the old tables of every page not read.
export async function readSite({ site, starts, max = Infinity, extra = [], onPage, stop = {}, follow = true, delay = 0, deadline = Infinity, getPage = get, readSitemap = sitemapUrls, retry = RETRY_MS, inARow = IN_A_ROW }) {
  const host = hostOf(site), q = crawlQueue(), asked = new Set(), seen = new Set(), failed = [], paths = new Map(), fails = new Map();
  const had = (u) => seen.has(urlKey(u));
  let cut = 0, ended = "", refused = null, row = 0, sitemapCut = "";
  const silent = [], moved = [], oldKeys = new Set(extra.map(urlKey));
  const limit = follow ? Math.min(max, PAGE_GUARD) : Infinity, time = () => !stop.done && Date.now() < deadline && !ended && !refused;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  let lang = null, fetched = 0, answered = 0;
  const open = async (u, start) => {
    asked.add(u); seen.add(urlKey(u)); q.skip(u);
    if (delay) await sleep(delay);
    let page, f = null;
    // Only while the site has not answered once: a page that gives no answer is asked again after a pause.
    for (let i = 0; ; i++) {
      try { page = await getPage(u); f = null; break; } catch (e) {
        f = failOf(e);
        if (process.env.DEBUG) console.log("  x", u, f.label, e.message);
        if (answered || f.kind !== "conn" || i >= retry.length || !time()) break;
        await sleep(retry[i]);
      }
    }
    // A 404 / 410 is asked once more with the other spelling of the last "/" (soát #1540 N1): a site that serves only
    // "/x" (or only "/x/") while its links write the other one. The page is gone only when both are.
    const alt = f && f.kind === "http" && [404, 410].includes(f.status) ? otherSlash(u) : null;
    if (alt && time()) {
      if (delay) await sleep(delay);
      try { page = await getPage(alt); f = null; } catch (e) {
        const g = failOf(e);
        if (process.env.DEBUG) console.log("  x", alt, g.label, e.message);
        // Gone only when both are; any other failure of the second spelling is a failure (the old tables stay).
        if (!(g.kind === "http" && [404, 410].includes(g.status))) f = g;
      }
    }
    if (f) {
      fails.set(f.label, (fails.get(f.label) || 0) + 1);
      const gone = f.kind === "http" && [404, 410].includes(f.status), refuses = f.kind === "http" && [401, 403, 429].includes(f.status);
      if (!gone) failed.push(u);
      if (f.kind === "http" && !refuses) answered++;
      row = f.kind === "conn" || refuses ? row + 1 : 0;
      if (!follow) { if (f.kind === "http" && [403, 429].includes(f.status)) refused = u; return; }
      // A start page with no answer ends nothing by itself (an old source page may hang while the home page answers,
      // soát #1478 lần 2 N3): the site ends after the start pages when none of them answered (below).
      if (!answered && f.kind === "conn") { if (start) silent.push(f.label); else ended = `trang đầu không trả lời (${f.label}${retry.length ? `, thử ${retry.length + 1} lần` : ""})`; }
      else if (f.kind === "http" && f.status === 429) ended = "HTTP 429: site đòi chậm lại, không đọc tiếp";
      else if (row >= inARow) ended = `${row} trang liền không trả lời / từ chối (lần cuối ${f.label})`;
      return;
    }
    // Sent to another host (trinh-cao-vong-link, 12/12/2026: every page of pcjx8.com went to wanwang.aliyun.com's
    // "hosting stopped" page, which was read as the supplier's): a failure, so the page keeps its old tables and
    // nothing of that host is read or followed. "www." / "m." and http / https of one name are one host.
    const to = askUrl(page.url || u);
    if (hostOf(to) !== hostOf(u)) {
      const label = `chuyển sang host khác (${hostOf(to) || to})`;
      // Both addresses: a page saved before under the address it was sent to (xingguang-jiangsu n120–123 are
      // starlightgenset.com pages reached from jsxggx.com) keeps its tables too.
      fails.set(label, (fails.get(label) || 0) + 1); failed.push(u, to); row++;
      if (start) silent.push(label);
      if (follow && answered && row >= inARow) ended = `${row} trang liền không trả lời / từ chối / chuyển đi (lần cuối ${label})`;
      return;
    }
    fetched++; answered++; row = 0;
    if (process.env.DEBUG) console.log("  +", u);
    // Sent to another page of the site: the text is that page's, saved under its own address (page.url), never under
    // the one asked for. A page with tables last time (`extra`) that now sends elsewhere is said in the result line
    // ("trang đã gỡ, chuyển về <url>": ettes /40kW-gas-generator.html → the Cummins series page, elitech
    // 125kva-isuzu → /100kva-diesel-generator/). A page read already is not read again (13 ettes pages to one).
    if (urlKey(to) !== urlKey(u)) {
      if (oldKeys.has(urlKey(u))) moved.push({ from: u, to });
      if (had(to)) return;
    }
    asked.add(askUrl(page.url)); seen.add(urlKey(page.url)); q.skip(page.url);
    // The home page answered in another language (/vi/ for a visit from Vietnam): that language is followed too.
    if (urlKey(u) === urlKey(site)) lang = (new URL(page.url).pathname.match(/^\/([a-z]{2})(\/|$)/) || [])[1] || null;
    onPage(page);
    if (follow) for (const l of linksOf(page.html, page.url, host, lang)) q.add(l, u, start);
  };
  let tried = 0;
  for (const s of starts.map(askUrl)) if (fetched < limit && time() && !had(s)) { tried++; await open(s, true); }
  if (refused) return { read: asked, failed, fetched, fails, refused, moved };
  if (follow && !ended && tried && !answered && silent.length === tried)
    ended = `${tried > 1 ? `cả ${tried} trang bắt đầu` : "trang đầu"} ${silent.every((x) => x.startsWith("chuyển sang host khác")) ? "chuyển sang host khác" : "không trả lời"} (${[...new Set(silent)].join(", ")}${retry.length && silent.some((x) => !x.startsWith("chuyển sang host khác")) ? `, thử ${retry.length + 1} lần mỗi trang` : ""})`;
  if (follow && fetched < limit && time()) { const sm = await readSitemap(site, host); sitemapCut = sm.cut || ""; for (const l of sm) q.add(l); }
  // A site where most addresses fail ends too: four addresses for each page of the limit.
  while (fetched < limit && asked.size < limit * 4 && time()) {
    const u = q.next(); if (!u) break;
    if (had(u)) continue;
    const { pathname, search } = new URL(u), k = search ? paths.get(pathname) || 0 : 0;
    if (k >= QUERY_GUARD) { cut++; continue; }
    if (search) paths.set(pathname, k + 1);
    await open(u, false);
  }
  // Pages with tables from the last crawl that nothing links to any more: asked once, so a page that is gone (404) goes.
  for (const u of extra.map(askUrl)) if (hostOf(u) === host && !had(u) && !q.left() && fetched < limit && time()) await open(u, false);
  const left = follow ? q.left() + cut : starts.filter((u) => !had(u)).length;
  const why = !left ? "" : ended ? "site dừng sớm" : cut && !q.left() ? `một địa chỉ có hơn ${QUERY_GUARD} bộ lọc / phân trang` : !time() ? "hết giờ" : fetched >= limit || asked.size >= limit * 4 ? `chạm chốt ${limit} trang` : "";
  return { read: asked, failed, fetched, fails, ended, sitemapCut, left, why, moved };
}
// The title a table is saved under. Some sites fill <title> with the page heading twice for search engines
// ("X Manufacturer,X supplier", keypower.com): there the heading alone is the title.
export function pageTitle(html) {
  const t = decode((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [, ""])[1]).replace(/\s+/g, " ").trim();
  const twice = t.match(/^(.+?) Manufacturer,\s*(.+?) supplier$/i);
  if (!twice || twice[1].trim() !== twice[2].trim()) return t.slice(0, 200);
  const h1 = decode((html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i) || [, ""])[1].replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
  return (h1 || twice[1].trim()).slice(0, 200);
}
const isNumCell = (c) => /\d/.test(c) && c.replace(/[\d.,~\-–/()%\s]|kva|kw|v|hz|rpm|l\/h|mm|kg|db|a\b/gi, "").length <= 3;
// A machine row: its first cell with text is a model code (letters and digits) and at least two cells are plain numbers
// ("| BF-V770-T2 | 770 | 700 | VOLVO | TWD1645GE | …"). A title line has no two plain numbers ("| Model | 50Hz | 60Hz").
export const isMachineRow = (l) => {
  const c = String(l).split("|").map((x) => x.trim()).filter(Boolean);
  return c.length >= 3 && /[a-z]/i.test(c[0]) && /\d/.test(c[0]) && c.filter((x) => /^\d+(\.\d+)?$/.test(x)).length >= 2;
};
// Where the header of a table ends: the index of the first machine row after the first line, else the number of lines.
// Used on the leading lines of a block (tablesOf) and on a saved table's `header` (the test over cn/).
export const headerEnd = (lines) => { const i = lines.findIndex((l, j) => j >= 1 && isMachineRow(l)); return i < 0 ? lines.length : i; };
const cellsIn = (l) => l.split("|").map((x) => x.trim()).filter(Boolean);
const widthOf = (l) => l.split("|").length, nonBlank = (l) => l.replace(/[|\s]/g, "");
// A lone dash ("–", "-", "—") at the END of a line is an empty last column, not a text cell: "| MJPS-2000 S16R-PTAA2 | S16R-PTAA2 |
// 2000 | 2200 | 305 L/jam | –" (conductorjasa n101-103, the "Dimensi" column of a model with no size) has two numbers in six
// cells, and is a data line only without it. A dash in the middle of a line stays a cell ("| 60HZ Engine By Yuxing Series |
// 24 – 371 kW | 0 | — | — | — | View details →", eastern-lion: a category list, not machines).
const trimDash = (c) => { const k = [...c]; while (k.length && /^[-–—]$/.test(k[k.length - 1])) k.pop(); return k; };
const isData = (l) => { const c = trimDash(cellsIn(l)); return c.filter(isNumCell).length >= Math.max(2, c.length * 0.4); };
const plainNum = (x) => /^\d+(\.\d+)?$/.test(x);
// One table from the lines of one table: header = the leading lines that are mostly not numbers.
// byMachine (only for a part of a block being split): a part whose rows are all wide machine rows with few number cells
// (baifa-power n106 "| BF-V900TWIN-T3 | 900 | 820 | VOLVO PENTA | 2*TAD1355GE | EMS2 / ECU | …") has no "data" line, and
// starts at its first machine row. A whole block is read as before.
function tableOf(block, byMachine = false) {
  let k = block.findIndex(isData);
  if (k < 0 && byMachine) k = block.findIndex((l, j) => j >= 1 && isMachineRow(l));
  if (k < 0) return null;
  // A line as wide as the first data line stays even with few numbers: in a table with the models across
  // ("| Engine Model | YC4D60-D21 | YC4D80-D34") it is the engine or alternator of each model.
  const w = widthOf(block[k]);
  // A machine row above the first "data" line is a row, not a header line (baifa-power n101, 23/11/2026: a wide row
  // of mostly text cells, "| BF-C1540Q-T2 | 1540 | 1400 | QSK50-G3 | | S6L1D-H4 | TIER 2/ CHINA STAGE3 | UK/ CCEC", has
  // too few number cells for isData, so 31 rows were saved as header lines and never read). The header ends at the
  // first such line after the title line; every line from there to the first "data" line is kept as a row, in the
  // order of the page (no line is added or dropped by this).
  const h0 = headerEnd(block.slice(0, k));
  // A machine row with at most two cells fewer than the widest data line stays too (merged cells on the page: baifa's
  // brand cell). Its cells are kept as they are: nothing is filled in.
  const wide = Math.max(w, ...block.slice(k).filter(isData).map(widthOf));
  const header = block.slice(0, h0).filter(nonBlank), rows = [...block.slice(h0, k).filter(nonBlank), ...block.slice(k).filter((l) => isData(l) || (w >= 4 && widthOf(l) === w) || (w >= 4 && isMachineRow(l) && widthOf(l) >= wide - 2))];
  if (rows.length < 2 && !POWER.test(block.join(" "))) return null;
  if (!POWER.test(header.join(" ") + rows.join(" ")) && !(rows.length >= 2 && POWER_ZH.test(header.join(" ")))) return null;
  return { header, rows };
}
// Sub-tables joined in one block, each with its own titles (tach-bang-con, 23/11/2026: baifa "… BAUDOUIN MODEL | Gov. |
// VARIOUS" rows under "… STAMFORD", acepow-fuan 60 Hz rows under the 50 Hz title). A new sub-table starts at a line after
// a row that repeats the titles of the current one (3+ cells, at least 60 % of them among its title cells, and at least
// 60 % as many cells as its widest title line: the label pieces of a one-record card, "| Manufacturer | Model | Year"
// under an 11-cell title on younes-bros, are no new table), together with the title lines right above that line (no
// plain number in them: "| 3Phases/60Hz/220V/PF=0.8 | | Brand | Engine" of acepow-fuan). If any row of the whole block
// would be in no sub-table, or a part is no table, the block stays whole: splitting never loses a row.
const normCell = (c) => c.toLowerCase().replace(/\s+/g, "");
const repeatsTitle = (l, seen, most) => { const c = cellsIn(l).map(normCell); return c.length >= 3 && c.length >= most * 0.6 && !isData(l) && !isMachineRow(l) && c.filter((x) => seen.has(x)).length >= c.length * 0.6; };
const isRowLine = (l) => cellsIn(l).length > 1 && (isData(l) || isMachineRow(l));
// Titles at the very end of a block, with no row under them in this block (taihai-taizhou n107: the rows follow after a
// section line, in the next block). They are no part of the sub-tables here; tablesOf hands them on to that next block.
export function tailTitles(block) {
  const { starts } = splitPoints(block), s = starts[starts.length - 1];
  return starts.length > 1 && !block.slice(s).some(isRowLine) ? block.slice(s).filter((x) => cellsIn(x).length > 1) : null;
}
export function subTables(block) {
  const whole = tableOf(block);
  if (!whole) return [];
  const starts = splitPoints(block).starts;
  if (starts.length > 1 && !block.slice(starts[starts.length - 1]).some(isRowLine)) { block = block.slice(0, starts.pop()); }
  if (starts.length < 2) return [whole];
  const parts = starts.map((s, x) => tableOf(block.slice(s, starts[x + 1] ?? block.length), true));
  if (parts.some((t) => !t)) return [whole];
  const kept = new Set(parts.flatMap((t) => [...t.rows, ...t.header]));
  if (!whole.rows.every((r) => kept.has(r))) return [whole];
  // A row of the whole block stays a row after the split. A machine row with few plain numbers ("| R-DC113D5-S | 113 kVA /
  // 90 kW | 124 kVA / 99 kW | 6BTA5.9-G2 | TAL-A44-E | PDF", rcg-power; "| PWP2500P | 2000/2500 | NA/NA | …", pauway-tianjin)
  // is no "data" line, so a part would take it, and every line up to its first data line, as titles and lose the record.
  const wholeRows = new Set(whole.rows);
  const rowsBack = (t) => {
    const at = t.header.findIndex((h, j) => j >= 1 && wholeRows.has(h) && codeLine(h));
    return at < 0 ? t : { ...t, header: t.header.slice(0, at), rows: [...t.header.slice(at), ...t.rows] };
  };
  // A section line naming a range of output ("| PREMIUM | P≥560KW NOMINAL POWER …", baifa) is no column title: left in
  // the header of a later sub-table, its "KW" is read as the unit of columns the page titles "KVA | KVA".
  return parts.map(rowsBack).map((t, x) => (x ? { ...t, header: t.header.filter((h) => !/\bP\s*[≤≥<>]/.test(h)) } : t));
}
// First cell a model code (letters and digits, not a condition like "1500RPM" or "50Hz") and a number cell after it.
const codeLine = (l) => { const c = cellsIn(l); return c.length >= 3 && /[a-z]/i.test(c[0]) && /\d/.test(c[0]) && !/^\d[\d.,]*\s*(hz|rpm|v|kva|kw)\b/i.test(c[0]) && c.slice(1).some(isNumCell); };
// A two-cell section line that names a frequency, right above a title line, opens a sub-table even when those titles
// differ from the ones before (kaihua-genset n124 / n125: "| Powered by VOLVO | 440V, 1800RPM, 60Hz" over "| Genset Model |
// Standby kVA | Prime kVA | …", a 60 Hz table under different columns than the first one).
const hzSection = (l, next) => {
  const c = cellsIn(l);
  return c.length === 2 && !isRowLine(l) && c.some((x) => /(^|[^\d.])\d{2}\s*hz\b/i.test(x)) && next != null && cellsIn(next).length >= 3 && !isRowLine(next) && !cellsIn(next).some(plainNum);
};
function splitPoints(block) {
  // A machine row with few plain numbers is a row here too: taken for a title line, its cells joined the titles and later
  // rows "repeated" them (rcg-power n101, a false split), or it was pulled into the next sub-table's titles (pauway n104).
  const isRow = (l) => isRowLine(l) || codeLine(l);
  const starts = [0];
  let seen = new Set(), inHead = true, most = 0;
  for (let i = 0; i < block.length; i++) {
    const l = block[i];
    if (isRow(l)) { inHead = false; continue; }
    if (!inHead && (hzSection(l, block[i + 1]) || repeatsTitle(l, seen, most))) {
      let s = i;
      while (s - 1 > starts[starts.length - 1] && !isRow(block[s - 1]) && nonBlank(block[s - 1]) && !cellsIn(block[s - 1]).some(plainNum)) s--;
      starts.push(s); seen = new Set(); inHead = true; most = 0;
      for (const x of block.slice(s, i)) { for (const c of cellsIn(x)) seen.add(normCell(c)); most = Math.max(most, cellsIn(x).length); }
    }
    if (inHead) { for (const c of cellsIn(l)) seen.add(normCell(c)); most = Math.max(most, cellsIn(l).length); }
  }
  return { starts };
}
// Rows cut off from their titles (crawl-dropped, 23/11/2026: 1,661 machine rows of 27 suppliers were in no table). A
// line of fewer than two cells ends a block, and the rows after it, with no titles of their own and no word for an
// output, were dropped. Such a line is
// - a SECTION line, one cell of words ("| Perkins Series（60HZ）", "| Three phase", "| StageⅢ": awt-aiweite,
//   lees-power, mecca-power), or
// - a blank "|" line, or a piece of a row the page cut in two ("| 750", longkai-power).
// The rows after it are now a table OF THEIR OWN, with the titles of the block before plus the section lines as its
// header. Never joined to the rows before: the section line says what they are (60 Hz, single phase). Pieces of a cut
// row are not put together again. Every block that was a table before is the same table, line for line: this only adds.
const rowLike = (l) => cellsIn(l).length > 1 && (isData(l) || isMachineRow(l));
const wordCell = (c) => /[a-z]{3}|[一-鿿]{2}/i.test(c);
const codeRow = (l) => { const c = cellsIn(l)[0] || ""; return rowLike(l) && /[a-z]/i.test(c) && /\d/.test(c) && !/^\d[\d.,]*\s*(hz|rpm|v|kva|kw)\b/i.test(c); };
// Table blocks: 2+ consecutive lines of 3+ cells; header = the leading lines that are mostly not numbers.
function titleAbove(lines, start, block) {
  const prev = lines[start - 1];
  if (!prev || prev.startsWith("|") || !prev.includes("|") || !codeRow(block[0])) return null;
  const n = cellsIn(block[0]).length, c = cellsIn(prev);
  if (c.length < n || n < 3) return null;
  const tail = c.slice(c.length - n);
  if (tail.some((x) => plainNum(x) || !wordCell(x)) || !POWER.test(tail.join(" "))) return null;
  return "| " + tail.join(" | ");
}
export function tablesOf(text) {
  const lines = text.split(/\r?\n/), out = [];
  // titles = the title lines of the last block of this run of "|" lines that had any; tw = the width of the rows under
  // them; sect = the section lines since the last block.
  let titles = null, tw = 0, sect = [], last = [];
  const cut = [];
  for (let i = 0; i < lines.length;) {
    const l = lines[i];
    if (!l.startsWith("|")) { titles = null; sect = []; last = []; i++; continue; }
    if (widthOf(l) < 4) {
      // A one-cell line that is not words ("| 726", "| 25.18") is a piece of a cut row, and then so are the word
      // lines around it ("| Electric", "| JET634C", jet-power n136): none of them is a section line.
      if (widthOf(l) >= 3) { titles = null; sect = []; last = []; } else { const c = cellsIn(l); if (c.length) sect.push(wordCell(c[0]) ? l : null); }
      i++; continue;
    }
    let j = i; while (j < lines.length && lines[j].startsWith("|") && widthOf(lines[j]) >= 3) j++;
    const bs = i; let block = lines.slice(i, j); i = j;
    if (sect.includes(null)) sect = [];
    const t = tableOf(block);
    let joined = null, above = null;
    // The last pieces of a cut row at the head of a block that is no table ("| 630 | DP222LP | OP…" and then full
    // rows, longkai-power n123): at most two lines, narrower than the rows and with a bare number. Left out, so the
    // full rows after them are read like any block that starts with a row.
    if (!t && titles && tw) { const h = block.findIndex((x) => widthOf(x) === tw && codeRow(x)); if (h > 0 && h <= 2 && block.slice(0, h).every((x) => widthOf(x) < tw && cellsIn(x).some(plainNum))) block = block.slice(h); }
    const r0 = block.findIndex(rowLike), own = block.slice(0, r0 < 0 ? block.length : r0).filter(nonBlank);
    // A block that opens with rows and has repeated titles further down (taihai-taizhou n107): its first rows stand under
    // the titles of the block before. Only then are those titles used; any other block is read as it was.
    if (t) {
      const pre = titles && r0 === 0 ? [...titles, ...(sect.length ? sect : last), ...block] : null;
      const parts = pre && splitPoints(pre).starts.length > 1 ? subTables(pre) : [];
      if (parts.length > 1) { joined = pre; out.push(...parts); }
      // Rows with no titles of their own that stand right under a glued label + titles line ("BBM 75% (prime): 305–315 L/jam
      // 3 model | | Model | Mesin | Prime kVA | Standby kVA | BBM 75% | Dimensi open", conductorjasa n101-115; same rule as the
      // block below that is no table): the titles are the last N cells of that line. Only a block that had no titles.
      else { const ab = !t.header?.length && r0 === 0 && !own.length ? titleAbove(lines, bs, block) : null; out.push(...subTables(ab ? [ab, ...block] : block)); }
    }
    // A block that is no table by itself, starts with the row of a model (codeRow: "Length (mm) | 2240 | 2700" under
    // the "label | value" lines of a one-model page is not one, tecgen-fujian) and stands under the titles of the
    // block before it in the same run: a table of its own with those titles and the section lines in between as its
    // header (the comment above). Kept apart and put last, so that what the rest of this function does with the
    // tables found so far (the one-model sheet below, only when there is none) is what it did before.
    // The joined lines can themselves hold sub-tables (taihai-taizhou n107), split like any block.
    // A block of rows with no titles of its own whose titles stand in the line right above it, on the same line as a
    // label that has no "|" cell structure ("Seri 400 3 model | | Model | Mesin | Prime kVA | Standby kVA", conductorjasa
    // n116: the page glued the section label and the titles). Taken only when the last N cells of that line, N = the cells
    // of the first row, are all words (no bare number), say an output (kVA / kW ...), and the line sits right above the block.
    // Anything else is read as before. A table of its own, put last like the cut tables.
    else if (!t && r0 === 0 && !own.length && (above = titleAbove(lines, bs, block))) cut.push(...subTables([above, ...block]));
    else if (titles && r0 >= 0 && !own.length && codeRow(block[r0]) && (!tw || widthOf(block[r0]) === tw)) {
      // The section line stands over the whole block: each sub-table keeps it ("| Weichai Series--Baudouin Engine", longkai-power n126).
      const over = sect.length ? sect : last;
      joined = [...titles, ...over, ...block];
      cut.push(...subTables(joined).map((u, x) => (x && over.length ? { ...u, header: [...u.header, ...over] } : u)));
    }
    // A one-cell line among the titles of a block ("| | MTU2000系例") names the rows of that block like a section line:
    // not one of the titles handed on. `last` = the section the rows before stand under: rows cut off by a blank line
    // or a piece of a row, with no new section line, are still under it (60 Hz rows stay 60 Hz).
    if (own.length) { titles = own.filter((x) => cellsIn(x).length > 1); last = own.filter((x) => cellsIn(x).length === 1 && wordCell(cellsIn(x)[0])); tw = r0 < 0 ? 0 : widthOf(block[r0]); }
    else { if (sect.length) last = sect; if (titles && !tw && r0 >= 0) tw = widthOf(block[r0]); }
    const tail = joined ? tailTitles(joined) : t ? tailTitles(block) : null;
    if (tail) { titles = tail; last = []; tw = 0; }
    sect = [];
  }
  // Tables built from divs come out one cell per line between "|" lines: the leading text cells are the header, and
  // the cells after it are cut into rows of that many cells.
  for (let i = 0; i < lines.length; i++) {
    if (lines[i] !== "|") continue;
    const cells = []; let j = i;
    while (j + 1 < lines.length && lines[j] === "|" && lines[j + 1] !== "|") { cells.push(lines[j + 1]); j += 2; }
    if (cells.length >= 12) {
      const first = cells.findIndex(isNumCell), k = first - 1;
      if (k >= 3 && POWER.test(cells.slice(0, k).join(" "))) {
        const rows = [];
        for (let r = k; r + k <= cells.length; r += k) rows.push("| " + cells.slice(r, r + k).join(" | "));
        if (rows.length >= 1) out.push({ header: ["| " + cells.slice(0, k).join(" | ")], rows });
      }
    }
    i = Math.max(i, j - 1);
  }
  // A product page of one model: its spec sheet as "label | value" rows or "Label: value" lines (at least 4, two of
  // them about power). Kept as a table without header, one line per spec, exactly as on the page.
  if (!out.length) {
    const LABEL = /^(\|\s*)?(model|genset model|prime|standby|rated|continuous|output|power|engine|engine model|engine brand|alternator|alternator model|generator|voltage|frequency|speed|rpm|phase|current|fuel|consumption|cylinder|displacement|bore|governor|cooling|controller|dimension|size|weight|noise|tank|emission|starting|insulation|protection|机组型号|常用功率|备用功率|额定功率|柴油机|发动机|发电机|电压|频率|转速|油耗|尺寸|重量|噪音)[^|:：]{0,40}(\||:|：)/i;
    const sheet = (ls) => { const k = ls.filter((l) => LABEL.test(l) && /\d/.test(l) && l.length < 200); return k.length >= 4 && k.filter((l) => POWER.test(l)).length >= 2 ? k : null; };
    // Under "Related Products" the page repeats the spec lines of OTHER models (keypower.com: 8 lines of its own, then 8
    // more sets). When the lines above that heading are a sheet by themselves, only they are this page's model.
    // A page whose own sheet writes a rating "N.A." ("Prime Power (kW/kVA): N.A.", keypower 77432608: 67 machine pages) has
    // too few lines with a figure above that heading to be a sheet alone, and the whole page was read: the other models'
    // lines came in and their ratings filled the blank one (KP-C687S prime 20/25 of KP-C25P). So when the page is a sheet
    // and at least one of its spec lines stands ABOVE the heading, the lines from the heading on are left out (gas page
    // KPG-C500P: "Engine Model: K19N-G4", "Frequency: 50Hz" above, then the HMT13F set's "Prime Power Rating: 250kW";
    // elitech-power n112: only "Model: EPS400VVA-3S | 400kVA | …" above, then "Power(kVA): 125.0" of a YTO set).
    // A page where the heading stands before all its spec lines (a menu, a side bar: victory-generator, wagna-power n103)
    // is read whole, as before: its sheet is below the heading. Tables of "|" lines are not touched.
    const rel = lines.findIndex((l) => /^related products?:?$/i.test(l.trim()));
    const whole = sheet(lines), above = rel > 0 ? lines.slice(0, rel) : [];
    const mine = whole && whole.filter((l) => above.includes(l));
    const spec = (rel > 0 && sheet(above)) || (mine && mine.length >= 1 ? mine : whole);
    if (spec) out.push({ header: [], rows: [...new Set(spec)], sheet: true });
  }
  return [...out, ...cut];
}

// The old tables and saved text of the pages that failed, numbered from `n` on. A page with no saved file is left out
// (merge-specs dropped it as a repeat of another page's table).
export function carryOver(old, failed, found, n, read) {
  const bare = (u) => String(u || "").replace(/\/$/, ""), lost = new Set(failed.map(bare)), have = new Set(found.map((t) => bare(t.url)));
  const out = { found: [], pages: [] }, numbered = new Map();
  for (const t of old) {
    if (!lost.has(bare(t.url)) || have.has(bare(t.url))) continue;
    if (!numbered.has(t.n)) {
      const body = read(t.n);
      // The file of that number must be this page's own (numbers are given again on every crawl).
      numbered.set(t.n, body && bare(body.split("\n", 1)[0].replace(/^URL:\s*/, "")) === bare(t.url) ? n : null);
      if (numbered.get(t.n)) { out.pages.push({ n, body }); n = nextPageNo(n); }
    }
    if (numbered.get(t.n)) out.found.push({ ...t, n: numbered.get(t.n) });
  }
  return out;
}

const SOFT_MS = (Number(process.env.CRAWL_SUPPLIER_MIN) || 90) * 60e3;
async function crawl(id, stop = {}) {
  const rec = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", `${id}.json`), "utf8"));
  if (!rec.website) return { id, pages: 0, rows: 0 };
  // Pages are kept in memory and written only at the end, and only when this crawl found at least as many table
  // lines as the last one (a site that is down or blocks the crawler never wipes what was found before).
  // A company with a second website (otherWebsites: hichaipower.com of kaihua-genset) has each site crawled in turn,
  // each with its own page budget.
  const found = [], pages = [], fresh = [], failed = [], asked = new Set(), hosts = new Set(), left = [], fails = new Map(), ended = [], notes = [], moved = []; let fetched = 0, n = 101, refused = null;
  const specFile = path.join(ROOT, "specs", `${id}.json`), dir = path.join(ROOT, "sources", id);
  const old = fs.existsSync(specFile) ? JSON.parse(fs.readFileSync(specFile, "utf8")) : [], oldUrls = [...new Set(old.map((t) => t.url))];
  const deadline = Date.now() + SOFT_MS;
  const list = URLS ? fs.readFileSync(URLS, "utf8").split(/\r?\n/).map((l) => l.trim()).filter(Boolean) : null;
  for (const site of websitesOf(rec)) {
    const host = hostOf(site);
    hosts.add(host);
    const starts = list ? list.filter((u) => hostOf(u) === host) : [...rec.sources.filter((s) => s.n < 101).map((s) => s.url).filter((u) => hostOf(u) === host), site];
    const r = await readSite({ site, starts, max: MAX, extra: oldUrls, stop, follow: !list, delay: DELAY, deadline, onPage: (page) => {
      const text = htmlToText(page.html), tables = tablesOf(text);
      if (!tables.length || tables.reduce((a, t) => a + t.rows.length, 0) < 2) return;
      for (const t of tables) delete t.sheet;
      fresh.push({ url: page.url, title: pageTitle(page.html), list: isListUrl(page.url), tables, body: `URL: ${page.url}\nAccessed: ${new Date().toISOString().slice(0, 10)}\n\n${text}\n` });
    } });
    fetched += r.fetched; failed.push(...r.failed); for (const u of r.read) asked.add(u);
    refused ||= r.refused;
    for (const [k, v] of r.fails || []) fails.set(k, (fails.get(k) || 0) + v);
    moved.push(...(r.moved || []));
    if (r.ended) ended.push(`${host}: ${r.ended}`);
    if (r.sitemapCut) notes.push(`${host}: ${r.sitemapCut}`);
    if (r.left) left.push({ site, n: r.left, why: r.why });
  }
  const why = { fails, ended, notes, moved };
  // Past its time limit: this supplier was reported as keeping its old tables, so nothing is written.
  if (stop.done) return { id, fetched, pages: 0, rows: 0, ...why };
  // A page whose every table line (under the same header) is on a page kept already is not saved: machine pages are kept
  // first, so a list page repeating them goes, and a list page with one line of its own stays whole (dropRepeats).
  const { kept, dropped } = dropRepeats(fresh);
  for (const p of kept) { pages.push({ n, body: p.body }); for (const t of p.tables) found.push({ n, url: p.url, title: p.title, ...t }); n = nextPageNo(n); }
  const droppedRows = dropped.reduce((a, p) => a + p.tables.reduce((b, t) => b + t.rows.length, 0), 0);
  // A page that did not answer this time keeps its tables, even when other pages make up the number of lines. So does a
  // page of the same site this crawl did not come to: past the page budget is not gone.
  const askedKeys = new Set([...asked].map(urlKey)), unread = oldUrls.filter((u) => hosts.has(hostOf(u)) && !askedKeys.has(urlKey(u)));
  const back = carryOver(old, [...failed, ...unread], found, n, (m) => { const f = path.join(dir, `${m}.md`); return fs.existsSync(f) ? fs.readFileSync(f, "utf8") : null; });
  found.push(...back.found); pages.push(...back.pages);
  const rows = found.reduce((a, t) => a + t.rows.length, 0);
  const oldRows = old.reduce((a, t) => a + t.rows.length, 0);
  const more = { left, refused, carried: back.pages.length, repeats: dropped.length, ...why };
  // The lines of a page left out as a repeat are still on another page: they count for "fewer lines than last time".
  if ((rows + droppedRows < oldRows && !(FORCE && only.length)) || (!rows && !oldRows && fs.existsSync(specFile))) return { id, fetched, pages: pages.length, rows, kept: oldRows, ...more };
  for (const f of fs.existsSync(dir) ? fs.readdirSync(dir) : []) if (isPageNo(fileNo(f))) fs.rmSync(path.join(dir, f));
  if (pages.length) fs.mkdirSync(dir, { recursive: true });
  for (const p of pages) fs.writeFileSync(path.join(dir, `${p.n}.md`), p.body, "utf8");
  fs.mkdirSync(path.join(ROOT, "specs"), { recursive: true });
  fs.writeFileSync(specFile, JSON.stringify(found, null, 1) + "\n", "utf8");
  return { id, fetched, pages: pages.length, rows, ...more };
}

// Pages read with tables ({ url, title, list, tables: [{ header, rows }] }) → { kept, dropped }. A list page (isListUrl)
// is dropped when every line of its tables, under the same header lines, the same page title and the same frequency /
// fuel words in the address, is on a page kept before it; pages of one machine are taken first,
// then list pages, each in reading order. So nothing only a list page has is lost: such a page stays whole.
export function dropRepeats(pages) {
  const order = pages.map((p, i) => ({ p, i })).sort((a, b) => Number(!!a.p.list) - Number(!!b.p.list) || a.i - b.i);
  const have = new Set(), drop = new Set();
  // web/catalog.js reads more of a page than its lines: the engine make ("tên trang") and the frequency from the page
  // title, the fuel from the title and the address. So the title is part of every line (keypower list pages: 1,852 with
  // 897 titles, "CUMMINS Series suppliers,50Hz manufacturer"; without the title, 343 records lost their make in a trial),
  // and so are the frequency / fuel words of the address.
  const ctx = (p) => [...new Set((String(p.url || "").toLowerCase().match(/(?<![0-9])[56]0\s*-?hz(?![a-z])|(?<![a-z])((bio)?gas|lpg|lng|cng|dual|petrol|gasoline)(?![a-z])/g) || []).map((x) => x.replace(/[\s-]/g, "")))].sort().join(",");
  const keys = (p) => { const c = `${ctx(p)}\n${p.title || ""}`; return p.tables.flatMap((t) => t.rows.map((r) => `${c}\n${(t.header || []).join("\n")}\n\u0000${r}`)); };
  // Only a list page is left out: two pages of machines with the same lines (one table on every page of a series) stay,
  // since the catalog reads more of a page than its lines (measured 12/12/2026 on every specs/: dropping those changed
  // 165 records of 8 suppliers).
  for (const { p, i } of order) {
    const k = keys(p);
    if (p.list && k.length && k.every((x) => have.has(x))) { drop.add(i); continue; }
    for (const x of k) have.add(x);
  }
  return { kept: pages.filter((_, i) => !drop.has(i)), dropped: pages.filter((_, i) => drop.has(i)) };
}

// The result line of one supplier. supplier-crawl.yml reads "<id>: <N> trang đọc" (N = 0 → the run is red), so that
// start stays as it is. Then why pages failed ("lỗi: 103 × hết giờ kết nối (UND_ERR_CONNECT_TIMEOUT)") and why a site
// ended early ("DỪNG www.x.com: …"), so a run that read nothing says why.
// Pages with tables last time that now send to another page of the site, by where they go:
// ", 13 trang đã gỡ, chuyển về https://x/series.html (https://x/40kW.html, …)". At most 5 addresses each, then "+ N".
export const movedText = (moved) => {
  const by = new Map();
  for (const m of moved || []) by.set(m.to, [...(by.get(m.to) || []), m.from]);
  return [...by].map(([to, from]) => `, ${from.length} trang đã gỡ, chuyển về ${to} (${from.slice(0, 5).join(", ")}${from.length > 5 ? ` + ${from.length - 5} trang` : ""})`).join("");
};
export function resultLine(r) {
  const fails = r.fails && r.fails.size ? `, lỗi: ${tallyText(r.fails)}` : "";
  return `${r.id}: ${r.fetched ?? 0} trang đọc, ${r.pages} trang có bảng, ${r.rows} dòng${r.kept != null ? ` (ít hơn lần trước, giữ ${r.kept} dòng cũ)` : ""}${r.carried ? `, giữ ${r.carried} trang cũ chưa đọc lại` : ""}${r.repeats ? `, bỏ ${r.repeats} trang mà mọi dòng đã có ở trang khác` : ""}${fails}${(r.ended || []).map((x) => `, DỪNG ${x}`).join("")}${(r.left || []).map((x) => `, CÒN ${x.n} link chưa đọc ở ${x.site} (${x.why || "dừng giữa chừng"})`).join("")}${(r.notes || []).map((x) => `, ${x}`).join("")}${movedText(r.moved)}${r.refused ? `, DỪNG vì trang từ chối: ${r.refused}` : ""}`;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const ids = only.length ? only : fs.readdirSync(path.join(ROOT, "cn")).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5));
  // A site can hold a page (or Chromium) for hours (2026-11-09: the render pass of crawl/g7-2026-11 ran past 2 h): each
  // supplier gets CRAWL_SUPPLIER_MIN minutes (default 90), then what it read is written and the links left over are
  // reported; a page that hangs past 5 minutes more makes the worker move on, and the supplier keeps its old tables. Each supplier writes its specs/<id>.json as soon as it is done, so a run stopped from outside (the workflow's
  // `timeout`) still leaves the suppliers done before it for merge-specs.mjs.
  const PER_MS = SOFT_MS + 5 * 60e3;
  if (URLS && only.length !== 1) { console.error("--urls cần đúng một nhà cung cấp"); process.exit(2); }
  const limit = (p, ms, what, stop) => { let t; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => { stop.done = true; no(new Error(what)); }, ms); })]).finally(() => clearTimeout(t)); };
  let next = 0;
  const work = async () => { while (next < ids.length) { const id = ids[next++], stop = {}; try { const r = await limit(crawl(id, stop), PER_MS, `quá ${PER_MS / 60e3} phút, bỏ qua (giữ bảng cũ)`, stop); console.log(resultLine(r)); } catch (e) { console.log(`${id}: lỗi ${e.message}`); } } };
  await Promise.all(Array.from({ length: RENDER ? 4 : 6 }, work));
  // Closing Chromium has hung before: a minute at most, then the process ends anyway (a crawl still running after its
  // time limit would otherwise keep it alive).
  if (browser) await limit(browser.close(), 60e3, "close").catch(() => {});
  process.exit(0);
}
