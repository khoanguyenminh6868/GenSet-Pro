// Áp các thay đổi vào crawl-specs.mjs (mỗi đoạn cũ phải có đúng một chỗ).
import fs from "node:fs";
const f = "C:/Projects/GenSet Pro/wt-crawl-luot/suppliers/crawl-specs.mjs";
let s = fs.readFileSync(f, "utf8"); const crlf = s.includes("\r\n"); s = s.replace(/\r\n/g, "\n");
const rep = (a, b) => { if (s.split(a).length !== 2) throw new Error("không đúng một chỗ: " + a.slice(0, 80)); s = s.replace(a, () => b); };

rep(`// with the table lines exactly as saved. merge-specs.mjs then adds them to the record; verify.mjs checks each line.
`, `// with the table lines exactly as saved. merge-specs.mjs then adds them to the record; verify.mjs checks each line.
// --urls <file>: reads exactly the addresses of the file (one a line, in that order), follows no link; for a site read
// from a chosen list of pages. --delay <ms>: a pause before each page. --force: write even when there are fewer table
// lines than last time (only with a supplier named; compare the records yourself).
`);
rep(`const only = args.filter((a, i) => !a.startsWith("--") && args[i - 1] !== "--max");`,
`const valueOf = (k) => (args.includes(k) ? args[args.indexOf(k) + 1] : null);
const DELAY = Number(valueOf("--delay")) || 0, URLS = valueOf("--urls"), FORCE = args.includes("--force");
const only = args.filter((a, i) => !a.startsWith("--") && !["--max", "--delay", "--urls"].includes(args[i - 1]));`);
rep(`  try { const u = new URL(m[1].replace(/&amp;/g, "&"), base).href;`, `  try { const u = new URL(m[1].replace(/&amp;/g, "&"), base).href;`);
rep(`}).filter((u) => u && /^https?:/.test(u) && new URL(u).hostname.replace(/^www\\.|^m\\./, "") === host && !SKIP.test(lang ? u.replace(\`/\${lang}/\`, "/") : u)))];`,
`}).filter((u) => u && sameSite(u, host, lang)))];
const hostOf = (u) => { try { return new URL(u).hostname.replace(/^www\\.|^m\\./, ""); } catch { return ""; } };
const sameSite = (u, host, lang) => /^https?:/.test(u) && hostOf(u) === host && !SKIP.test(lang ? u.replace(\`/\${lang}/\`, "/") : u);

// The reading order of one site (cao-keypower, 12/12/2026). Links naming a power used to go to the very front of one
// queue, so the group found last (Yuchai, the last entry of keypower.com's menu) took the whole page budget and 16 other
// engine makes were never read. Now the links stand in groups and the groups take turns:
// - "menu": links of the start pages that name no power (category pages). Every second page read is one of these, so
//   each category is opened early;
// - the other links, grouped by the engine make in the address, else by the page they were found on. The group with the
//   fewest pages read goes first (the older one when equal).
// Within a group: a power in the address or text, then pages that look like one model or series, then the rest; links
// seen on a page go before addresses only the sitemap names.
const MAKE_IN_URL = /(cummins|perkins|weichai|yuchai|sdec|shangchai|deutz|volvo|mtu|mitsubishi|doosan|hyundai|baudouin|kubota|yanmar|isuzu|ricardo|fawde|lovol|scania|kohler|iveco|fpt)/i;
const bareUrl = (u) => String(u || "").replace(/#0kva$/, "").replace(/\\/$/, "");
export function crawlQueue() {
  const items = new Map(), reads = new Map(), done = new Set();
  let seq = 0, menuTurn = true;
  // from: the page the link was found on; null = the sitemap. start: that page is one of the start pages.
  const add = (link, from = null, start = false) => {
    const u = bareUrl(link), was = items.get(u);
    if (done.has(u) || (was && (was.from !== null || from === null))) return;
    const strong = STRONG.test(link), make = (new URL(u).pathname.match(MAKE_IN_URL) || [])[1];
    const group = start && !strong ? "menu" : make ? make.toLowerCase() : from ?? "sitemap";
    if (!reads.has(group)) reads.set(group, { n: 0, seq: seq++ });
    items.set(u, { from, group, seq: seq++, rank: (from === null ? 3 : 0) + (strong ? 0 : MODELISH.test(u) ? 1 : 2) });
  };
  const first = (ok) => { let best = null; for (const [u, x] of items) if (ok(x) && (!best || x.rank < best.x.rank || (x.rank === best.x.rank && x.seq < best.x.seq))) best = { u, x }; return best; };
  const next = () => {
    if (!items.size) return null;
    const menu = first((x) => x.group === "menu");
    let pick = menuTurn ? menu : null;
    if (!pick) {
      const open = new Set([...items.values()].map((x) => x.group)); open.delete("menu");
      const g = [...open].sort((a, b) => reads.get(a).n - reads.get(b).n || reads.get(a).seq - reads.get(b).seq)[0];
      pick = g === undefined ? menu : first((x) => x.group === g);
    }
    menuTurn = !menuTurn;
    items.delete(pick.u); done.add(pick.u); reads.get(pick.x.group).n++;
    return pick.u;
  };
  return { add, next, skip: (u) => { done.add(bareUrl(u)); items.delete(bareUrl(u)); } };
}
// Addresses of /sitemap.xml (an index: its first 5 files, those named after products first) that look like a product or
// a series. No sitemap, or one that does not answer: none.
const SITEMAP_MAX = 5000;
export async function sitemapUrls(site, host, read = readXml) {
  const locs = (xml) => [...String(xml || "").matchAll(/<loc>\\s*(?:<!\\[CDATA\\[)?\\s*([^<\\]\\s]+)/gi)].map((m) => m[1].replace(/&amp;/g, "&"));
  const xml = await read(new URL("/sitemap.xml", site).href).catch(() => "");
  let urls = locs(xml);
  if (/<sitemapindex/i.test(xml)) {
    const files = urls.filter((u) => hostOf(u) === host).sort((a, b) => /product/i.test(b) - /product/i.test(a)).slice(0, 5);
    urls = []; for (const f of files) urls.push(...locs(await read(f).catch(() => "")));
  }
  return [...new Set(urls)].filter((u) => sameSite(u, host, null) && LINK.test(u) && (STRONG.test(u) || MODELISH.test(u))).slice(0, SITEMAP_MAX);
}
async function readXml(url) {
  const r = await fetch(url, { headers: { "User-Agent": UA }, redirect: "follow", signal: AbortSignal.timeout(25000) });
  return r.ok ? await r.text() : "";
}
// Reads one site: the start pages, then the links in the order of crawlQueue, at most \`max\` pages. With \`follow\` false
// only the start pages are read, and a page refused with 403 / 429 ends the reading (a chosen list is not pushed
// through a site that refuses). Returns { read: addresses asked for, failed, fetched }.
export async function readSite({ site, starts, max, onPage, stop = {}, follow = true, delay = 0, getPage = get, readSitemap = sitemapUrls }) {
  const host = hostOf(site), q = crawlQueue(), asked = new Set(), failed = [];
  let lang = null, fetched = 0;
  const open = async (u, start) => {
    asked.add(u); q.skip(u);
    if (delay) await new Promise((r) => setTimeout(r, delay));
    let page; try { page = await getPage(u); fetched++; } catch (e) {
      if (!/^HTTP (404|410)\\b/.test(e.message)) failed.push(u);
      if (process.env.DEBUG) console.log("  x", u, e.message);
      return follow || !/^HTTP (403|429)\\b/.test(e.message);
    }
    if (process.env.DEBUG) console.log("  +", u);
    asked.add(bareUrl(page.url)); q.skip(page.url);
    // The home page answered in another language (/vi/ for a visit from Vietnam): that language is followed too.
    if (u === bareUrl(site)) lang = (new URL(page.url).pathname.match(/^\\/([a-z]{2})(\\/|$)/) || [])[1] || null;
    onPage(page);
    if (follow) for (const l of linksOf(page.html, page.url, host, lang)) q.add(l, u, start);
    return true;
  };
  for (const s of starts.map(bareUrl)) if (fetched < max && !stop.done && !asked.has(s) && !(await open(s, true))) return { read: asked, failed, fetched, refused: s };
  if (follow && fetched < max && !stop.done) for (const l of await readSitemap(site, host)) q.add(l);
  for (let u; fetched < max && !stop.done && (u = q.next()); ) if (!asked.has(u)) await open(u, false);
  return { read: asked, failed, fetched };
}
// The title a table is saved under. Some sites fill <title> with the page heading twice for search engines
// ("X Manufacturer,X supplier", keypower.com): there the heading alone is the title.
export function pageTitle(html) {
  const t = decode((html.match(/<title[^>]*>([\\s\\S]*?)<\\/title>/i) || [, ""])[1]).replace(/\\s+/g, " ").trim();
  const twice = t.match(/^(.+?) Manufacturer,\\s*(.+?) supplier$/i);
  if (!twice || twice[1].trim() !== twice[2].trim()) return t.slice(0, 200);
  const h1 = decode((html.match(/<h1\\b[^>]*>([\\s\\S]*?)<\\/h1>/i) || [, ""])[1].replace(/<[^>]+>/g, " ")).replace(/\\s+/g, " ").trim();
  return (h1 || twice[1].trim()).slice(0, 200);
}`);
rep(`    const spec = lines.filter((l) => LABEL.test(l) && /\\d/.test(l) && l.length < 200);
    if (spec.length >= 4 && spec.filter((l) => POWER.test(l)).length >= 2) out.push(`,
`    const sheet = (ls) => { const k = ls.filter((l) => LABEL.test(l) && /\\d/.test(l) && l.length < 200); return k.length >= 4 && k.filter((l) => POWER.test(l)).length >= 2 ? k : null; };
    // Under "Related Products" the page repeats the spec lines of OTHER models (keypower.com: 8 lines of its own, then 8
    // more sets). When the lines above that heading are a sheet by themselves, only they are this page's model.
    const rel = lines.findIndex((l) => /^related products?:?$/i.test(l.trim()));
    const spec = (rel > 0 && sheet(lines.slice(0, rel))) || sheet(lines);
    if (spec) out.push(`);
rep(`  const seen = new Set(), found = [], pages = [], failed = []; let fetched = 0, n = 101;
  for (const site of websitesOf(rec)) {`, `  const found = [], pages = [], failed = [], asked = new Set(), hosts = new Set(); let fetched = 0, n = 101, full = 0, refused = null;
  const list = URLS ? fs.readFileSync(URLS, "utf8").split(/\\r?\\n/).map((l) => l.trim()).filter(Boolean) : null;
  for (const site of websitesOf(rec)) {`);
const a = s.indexOf(`  const host = new URL(site).hostname.replace`), b = s.indexOf(`  // Past its time limit: this supplier`);
if (a < 0 || b < 0) throw new Error("khối crawl");
s = s.slice(0, a) + `    const host = hostOf(site);
    hosts.add(host);
    const starts = list ? list.filter((u) => hostOf(u) === host) : [...rec.sources.filter((s) => s.n < 101).map((s) => s.url).filter((u) => hostOf(u) === host), site];
    const r = await readSite({ site, starts, max: list ? Infinity : MAX, stop, follow: !list, delay: DELAY, onPage: (page) => {
      const text = htmlToText(page.html), tables = tablesOf(text);
      if (!tables.length || tables.reduce((a, t) => a + t.rows.length, 0) < 2) return;
      if (n > 999) { full++; return; }
      const title = pageTitle(page.html);
      pages.push({ n, body: \`URL: \${page.url}\\nAccessed: \${new Date().toISOString().slice(0, 10)}\\n\\n\${text}\\n\` });
      for (const t of tables) { delete t.sheet; found.push({ n, url: page.url, title, ...t }); }
      n++;
    } });
    fetched += r.fetched; failed.push(...r.failed); for (const u of r.read) asked.add(u);
    refused ||= r.refused;
  }
` + s.slice(b);
rep(`  // A page that did not answer this time keeps its tables, even when other pages make up the number of lines.
  const back = carryOver(old, failed, found, n,`, `  // A page that did not answer this time keeps its tables, even when other pages make up the number of lines. So does a
  // page of the same site this crawl did not come to: past the page budget is not gone.
  const unread = [...new Set(old.map((t) => t.url))].filter((u) => hosts.has(hostOf(u)) && !asked.has(bareUrl(u)));
  const back = carryOver(old, [...failed, ...unread], found, n,`);
rep(`  if (rows < oldRows || (!rows && !oldRows && fs.existsSync(specFile))) return { id, fetched, pages: pages.length, rows, kept: oldRows };`,
`  const more = { full, refused, carried: back.pages.length };
  if ((rows < oldRows && !(FORCE && only.length)) || (!rows && !oldRows && fs.existsSync(specFile))) return { id, fetched, pages: pages.length, rows, kept: oldRows, ...more };`);
rep(`  return { id, fetched, pages: pages.length, rows };
}`, `  return { id, fetched, pages: pages.length, rows, ...more };
}`);
rep(`, giữ \${r.kept} dòng cũ)\` : ""}\`); }`, `, giữ \${r.kept} dòng cũ)\` : ""}\${r.carried ? \`, giữ \${r.carried} trang cũ chưa đọc lại\` : ""}\${r.full ? \`, BỎ \${r.full} trang có bảng vì hết số 101–999\` : ""}\${r.refused ? \`, DỪNG vì trang từ chối: \${r.refused}\` : ""}\`); }`);
rep(`const PER_MS = (Number(process.env.CRAWL_SUPPLIER_MIN) || 20) * 60e3;`, `const PER_MS = (Number(process.env.CRAWL_SUPPLIER_MIN) || 20) * 60e3;
  if (URLS && only.length !== 1) { console.error("--urls cần đúng một nhà cung cấp"); process.exit(2); }`);
fs.writeFileSync(f, crlf ? s.replace(/\n/g, "\r\n") : s);
