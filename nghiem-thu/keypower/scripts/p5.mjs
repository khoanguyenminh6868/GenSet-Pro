import fs from "node:fs";
const R = "C:/Projects/GenSet Pro/wt-crawl-luot/suppliers/";
const edit = (f, reps) => { let s = fs.readFileSync(R + f, "utf8"); const crlf = s.includes("\r\n"); s = s.replace(/\r\n/g, "\n"); for (const [a, b] of reps) { if (s.split(a).length !== 2) throw new Error(f + ": " + a.slice(0, 90)); s = s.replace(a, () => b); } fs.writeFileSync(R + f, crlf ? s.replace(/\n/g, "\r\n") : s); };
edit("crawl-specs.mjs", [
[`node suppliers/crawl-specs.mjs [id ...] [--max 40]
// From the website in cn/<id>.json it follows same-site product/series links (two levels), saves every page that
// has a power table as sources/<id>/<n>.md (n from 101), and`, `node suppliers/crawl-specs.mjs [id ...] [--max <pages>]
// From the website in cn/<id>.json it follows same-site product/series links until none is left (no page limit, Khoa
// 12/12/2026; --max sets one for a trial), saves every page that has a power table as sources/<id>/<n>.md (n from 101,
// see pageNo), and`],
[`const MAX = Number(args[args.indexOf("--max") + 1]) || 40;`, `const MAX = (args.includes("--max") && Number(args[args.indexOf("--max") + 1])) || Infinity;
// Only against sites that make new addresses for ever (filters, calendars, endless paging): a site stops at PAGE_GUARD
// pages, and one path is opened with at most QUERY_GUARD different "?…" parts. What is left over is always reported.
const PAGE_GUARD = Number(process.env.CRAWL_PAGE_GUARD) || 5000, QUERY_GUARD = Number(process.env.CRAWL_QUERY_GUARD) || 300;
// Numbers of the saved files. 101–999 and 1001–1999 were enough while a crawl stopped at 150 pages; a site with more goes
// on at 10001 (product pages) and 20001 (datasheets). 2001–9999 belong to other tools (suppliers/CLAUDE.md "Số nguồn").
export const pageNo = (i) => (i < 899 ? 101 + i : 10001 + i - 899);
export const sheetNo = (i) => (i < 999 ? 1001 + i : 20001 + i - 999);
export const isPageNo = (n) => (n >= 101 && n <= 999) || (n >= 10001 && n <= 19999);
export const isSheetNo = (n) => (n >= 1001 && n <= 1999) || (n >= 20001 && n <= 29999);
export const nextPageNo = (n) => (n === 999 ? 10001 : n + 1);
export const nextSheetNo = (n) => (n === 1999 ? 20001 : n + 1);
// The number of a saved file ("10001.md" → 10001), null for another file.
export const fileNo = (f) => (/^\\d+\\.md$/.test(f) ? parseInt(f, 10) : null);`],
[`  return { add, next, skip:`, `  return { add, next, left: () => items.size, skip:`],
[`readSite({ site, starts, max, onPage, stop = {}, follow = true, delay = 0, getPage = get, readSitemap = sitemapUrls }) {`, `readSite({ site, starts, max = Infinity, extra = [], onPage, stop = {}, follow = true, delay = 0, deadline = Infinity, getPage = get, readSitemap = sitemapUrls }) {`],
[`  const host = hostOf(site), q = crawlQueue(), asked = new Set(), failed = [];`, `  const host = hostOf(site), q = crawlQueue(), asked = new Set(), failed = [], paths = new Map();
  let cut = 0;
  const limit = follow ? Math.min(max, PAGE_GUARD) : Infinity, time = () => !stop.done && Date.now() < deadline;`],
[`if (fetched < max && !stop.done && !asked.has(s) && !(await open(s, true)))`, `if (fetched < limit && time() && !asked.has(s) && !(await open(s, true)))`],
[`  if (follow && fetched < max && !stop.done) for (const l`, `  if (follow && fetched < limit && time()) for (const l`],
[`  // A site where most addresses fail does not go through its whole sitemap: four addresses for each page of the budget.
  for (let u; fetched < max && asked.size < max * 4 && !stop.done && (u = q.next()); ) if (!asked.has(u)) await open(u, false);
  return { read: asked, failed, fetched };`, `  // A site where most addresses fail ends too: four addresses for each page of the limit.
  while (fetched < limit && asked.size < limit * 4 && time()) {
    const u = q.next(); if (!u) break;
    if (asked.has(u)) continue;
    const { pathname, search } = new URL(u), k = search ? paths.get(pathname) || 0 : 0;
    if (k >= QUERY_GUARD) { cut++; continue; }
    if (search) paths.set(pathname, k + 1);
    await open(u, false);
  }
  // Pages with tables from the last crawl that nothing links to any more: asked once, so a page that is gone (404) goes.
  for (const u of extra.map(bareUrl)) if (hostOf(u) === host && !asked.has(u) && !q.left() && fetched < limit && time()) await open(u, false);
  const left = follow ? q.left() + cut : starts.filter((u) => !asked.has(bareUrl(u))).length;
  return { read: asked, failed, fetched, left, why: !left ? "" : cut && !q.left() ? \`một địa chỉ có hơn \${QUERY_GUARD} bộ lọc / phân trang\` : !time() ? "hết giờ" : fetched >= limit || asked.size >= limit * 4 ? \`chạm chốt \${limit} trang\` : "" };`],
[`asked = new Set(), hosts = new Set(); let fetched = 0, n = 101, full = 0, refused = null;`, `asked = new Set(), hosts = new Set(), left = []; let fetched = 0, n = 101, refused = null;
  const specFile = path.join(ROOT, "specs", \`\${id}.json\`), dir = path.join(ROOT, "sources", id);
  const old = fs.existsSync(specFile) ? JSON.parse(fs.readFileSync(specFile, "utf8")) : [], oldUrls = [...new Set(old.map((t) => t.url))];
  const deadline = Date.now() + SOFT_MS;`].map((x) => x),
[`max: list ? Infinity : MAX, stop, follow: !list, delay: DELAY, onPage:`, `max: MAX, extra: oldUrls, stop, follow: !list, delay: DELAY, deadline, onPage:`],
[`      if (n > 999) { full++; return; }
`, ``],
[`      n++;
    } });`, `      n = nextPageNo(n);
    } });`],
[`    refused ||= r.refused;`, `    refused ||= r.refused;
    if (r.left) left.push({ site, n: r.left, why: r.why });`],
[`  const specFile = path.join(ROOT, "specs", \`\${id}.json\`), dir = path.join(ROOT, "sources", id);
  const old = fs.existsSync(specFile) ? JSON.parse(fs.readFileSync(specFile, "utf8")) : [];
  // A page that`, `  // A page that`],
[`  const unread = [...new Set(old.map((t) => t.url))].filter(`, `  const unread = oldUrls.filter(`],
[`  const more = { full, refused,`, `  const more = { left, refused,`],
[`if (/^\\d{3}\\.md$/.test(f)) fs.rmSync(path.join(dir, f));
  if (pages.length)`, `if (isPageNo(fileNo(f))) fs.rmSync(path.join(dir, f));
  if (pages.length)`],
[`      const body = n <= 999 ? read(t.n) : null;`, `      const body = read(t.n);`],
[`bare(t.url) ? n : null);
      if (numbered.get(t.n)) out.pages.push({ n: n++, body });`, `bare(t.url) ? n : null);
      if (numbered.get(t.n)) { out.pages.push({ n, body }); n = nextPageNo(n); }`],
[`\${r.full ? \`, BỎ \${r.full} trang có bảng vì hết số 101–999\` : ""}`, `\${(r.left || []).map((x) => \`, CÒN \${x.n} link chưa đọc ở \${x.site} (\${x.why || "dừng giữa chừng"})\`).join("")}`],
[`  // supplier gets CRAWL_SUPPLIER_MIN minutes (default 20), then the worker moves on and the supplier keeps its old
  // tables.`, `  // supplier gets CRAWL_SUPPLIER_MIN minutes (default 90), then what it read is written and the links left over are
  // reported; a page that hangs past 5 minutes more makes the worker move on, and the supplier keeps its old tables.`],
[`  const PER_MS = (Number(process.env.CRAWL_SUPPLIER_MIN) || 20) * 60e3;`, `  const PER_MS = SOFT_MS + 5 * 60e3;`],
[`async function crawl(id, stop = {}) {`, `const SOFT_MS = (Number(process.env.CRAWL_SUPPLIER_MIN) || 90) * 60e3;
async function crawl(id, stop = {}) {`],
]);
edit("merge-specs.mjs", [
[`import { fileURLToPath } from "node:url";
`, `import { fileURLToPath } from "node:url";
import { isPageNo, isSheetNo, fileNo } from "./crawl-specs.mjs";
`],
[`  const kept = (rec.specTables || []).filter((t) => t.n >= 2000);`, `  const ours = (n) => isPageNo(n) || isSheetNo(n);
  const kept = (rec.specTables || []).filter((t) => t.n >= 101 && !ours(t.n));`],
[`rec.sources.filter((s) => s.n < 101 || s.n >= 2000);`, `rec.sources.filter((s) => !ours(s.n));`],
[`if (/^\\d{3}\\.md$/.test(p) && !used.includes(Number(p.slice(0, 3)))`, `if (isPageNo(fileNo(p)) && !used.includes(fileNo(p))`],
]);
edit("crawl-datasheets.mjs", [
[`import { get, htmlToText, tablesOf, closeBrowser } from`, `import { get, htmlToText, tablesOf, closeBrowser, isSheetNo, nextSheetNo, fileNo } from`],
[`[id ...] [--max 40] [--render]`, `[id ...] [--max <links>] [--render]`],
[`const MAX = Number(args[args.indexOf("--max") + 1]) || 40;`, `// No limit by default (Khoa 12/12/2026); --max for a trial, and then the links left over are reported.
const MAX = (args.includes("--max") && Number(args[args.indexOf("--max") + 1])) || Infinity;`],
[`|| tried >= MAX || n > 9999) continue;`, `) continue;
      if (tried >= MAX) { left++; continue; }`],
[`  let n = FIRST, read = 0, tried = 0, failed = 0;`, `  let n = FIRST, read = 0, tried = 0, failed = 0, left = 0;`],
[`    if (tried >= MAX) break;
`, ``],
[`tables.length, sheet.length);
      n++;`, `tables.length, sheet.length);
      n = nextSheetNo(n);`],
[`if (/^1\\d{3}\\.md$/.test(f)) fs.rmSync`, `if (isSheetNo(fileNo(f))) fs.rmSync`],
]);
edit("controllers.mjs", [[`import { get, htmlToText, linksOf, closeBrowser, websitesOf } from`, `import { get, htmlToText, linksOf, closeBrowser, websitesOf, isPageNo } from`], [`own.filter((s) => s.n >= 101 && s.n < 1000)`, `own.filter((s) => isPageNo(s.n))`]]);
edit("rebuild-specs.mjs", [[`import { get, htmlToText, tablesOf } from`, `import { get, htmlToText, tablesOf, isPageNo } from`], [`specs.filter((t) => t.n < 1000)`, `specs.filter((t) => isPageNo(t.n))`]]);
edit("maker-datasheets.mjs", [[`import { htmlToText, tablesOf } from`, `import { htmlToText, tablesOf, isSheetNo, nextSheetNo } from`], [`let n = Math.max(1000, ...fs.readdirSync(dir).map((f) => parseInt(f, 10)).filter((x) => x >= 1001 && x < 2000)) + 1;`, `let n = nextSheetNo(Math.max(1000, ...fs.readdirSync(dir).map((f) => parseInt(f, 10)).filter(isSheetNo)));`]]);
