// Khảo sát PDF / trang sản phẩm của NCC (Khoa 12/12/2026). CHỈ ĐỌC: không sửa suppliers/, không lưu PDF.
// node khao-sat/khao-sat-pdf.mjs --lib <thư mục suppliers của nhánh fix/crawl-chia-luot> --out khao-sat/ket-qua id ...
// Mỗi NCC một tệp <out>/<id>.json; tệp đã có `done: true` thì bỏ qua (chạy tiếp được).
// Lịch sự: tuân robots.txt (User-agent *), giãn cách ≥ 1,5 s mỗi host (Crawl-delay nếu lớn hơn, trần 10 s); 401 / 403 /
// 429 / CAPTCHA / trang đăng nhập thì ghi nhận, 3 lần là dừng site đó, không lách.
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const LIB = path.resolve(opt("--lib", path.join(HERE, "..", "suppliers")));
const OUT = path.resolve(opt("--out", path.join(HERE, "ket-qua")));
const SITE_MIN = Number(opt("--site-min", "100")); // phút tối đa mỗi NCC (mọi site cộng lại)
const ALL_MIN = Number(opt("--all-min", "320")); // phút tối đa của cả lượt
const GAP = Number(opt("--gap", "1500")); // ms giữa hai yêu cầu cùng host
const ids = args.filter((a, i) => !a.startsWith("--") && !["--lib", "--out", "--site-min", "--all-min", "--gap"].includes(args[i - 1]));

process.argv = [process.argv[0], "khao-sat"]; // crawl-specs.mjs đọc argv lúc nạp: không cờ nào của nó
const CS = await import(pathToFileURL(path.join(LIB, "crawl-specs.mjs")).href);
await import(pathToFileURL(path.join(LIB, "..", "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const DS = await import(pathToFileURL(path.join(LIB, "crawl-datasheets.mjs")).href).catch(() => null);
const FIELDS = JSON.parse(fs.readFileSync(path.join(LIB, "spec-fields.json"), "utf8")).parts.genset.filter((f) => f.req);
const COVER = JSON.parse(fs.readFileSync(path.join(HERE, "do-phu-ncc.json"), "utf8"));
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";
const T0 = Date.now();
// decodeURIComponent không ném lỗi với "%" lẻ (cummins-china-investment: URI malformed).
const dec = (s) => { try { return decodeURIComponent(s); } catch { return s; } };
const hostOf = (u) => { try { return new URL(u).hostname.replace(/^www\.|^m\./, ""); } catch { return ""; } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- robots.txt + giãn cách ----------
const robots = new Map(); // host gốc (có www) → { rules: [[allow, prefix]], delay, sitemaps }
async function robotsOf(u) {
  const o = new URL(u).origin;
  if (robots.has(o)) return robots.get(o);
  let txt = "", status = 0;
  try { const r = await fetch(o + "/robots.txt", { headers: { "User-Agent": UA }, redirect: "follow", signal: AbortSignal.timeout(20000) }); status = r.status; if (r.ok) txt = await r.text(); } catch { status = -1; }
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
  const sitemaps = [...txt.matchAll(/^\s*sitemap\s*:\s*(\S+)/gim)].map((m) => m[1]);
  // Nhóm dành cho trình duyệt Chrome (UA của bộ cào) hoặc "*".
  const g = groups.find((x) => x.agents.some((a) => a !== "*" && /chrome|mozilla/.test(a))) || groups.find((x) => x.agents.includes("*")) || { rules: [], delay: 0 };
  const rec = { status, rules: g.rules, delay: Math.min(10, g.delay || 0), sitemaps, blockedAll: g.rules.some(([a, p]) => !a && p === "/") && !g.rules.some(([a]) => a) };
  robots.set(o, rec);
  return rec;
}
const ruleRe = (p) => new RegExp("^" + p.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\\\$$/, "$"));
async function allowed(u) {
  const r = await robotsOf(u), { pathname, search } = new URL(u), p = pathname + search;
  let best = null;
  for (const [a, pre] of r.rules) if (ruleRe(pre).test(p) && (!best || pre.length > best[1].length || (pre.length === best[1].length && a))) best = [a, pre];
  return !best || best[0];
}
const lastHit = new Map(), slow = new Map();
async function wait(u) {
  const o = new URL(u).origin, r = await robotsOf(u), gap = Math.max(GAP, r.delay * 1000, slow.get(o) || 0);
  const t = lastHit.get(o) || 0, d = t + gap - Date.now();
  if (d > 0) await sleep(d);
  lastHit.set(o, Date.now());
}

// ---------- trạng thái một NCC ----------
const CAPTCHA = /captcha|cf-chl|challenge-platform|verify you are human|are you a robot|attention required|安全验证|滑动验证|人机验证/i;
const LOGIN = /(^|\/)(login|signin|sign-in|member\/login|passport)(\/|\.|\?|$)/i;
function newState() { return { status: {}, refusals: [], robotsSkipped: 0, stop: { done: false } }; }
function refuse(st, u, why) { st.refusals.push({ url: u, why }); if (st.refusals.length >= 3) st.stop.done = true; }

const pageCache = new Map();
function getter(st) {
  return async (u) => {
    if (pageCache.has(CS.urlKey(u))) return pageCache.get(CS.urlKey(u));
    if (!(await allowed(u))) { st.robotsSkipped++; throw new Error("ROBOTS"); }
    if (st.stop.done) throw new Error("STOPPED");
    await wait(u);
    let page;
    try { page = await CS.get(u); } catch (e) {
      const code = (e.message.match(/HTTP (\d+)/) || [, e.name === "TimeoutError" ? "timeout" : "err"])[1];
      st.status[code] = (st.status[code] || 0) + 1;
      if (/^(401|403|429)$/.test(code)) refuse(st, u, "HTTP " + code);
      // 429 = site xin đi chậm: giãn cách host đó lên 4 lần (trần 20 s); vẫn đếm vào 3 lần dừng.
      if (code === "429") { const o = new URL(u).origin; slow.set(o, Math.min(20000, Math.max(GAP, slow.get(o) || 0) * 4)); }
      throw e;
    }
    st.status["200"] = (st.status["200"] || 0) + 1;
    const head = page.html.slice(0, 20000);
    if (CAPTCHA.test(head) && page.html.length < 60000) { refuse(st, u, "CAPTCHA"); throw new Error("CAPTCHA"); }
    if (LOGIN.test(new URL(page.url).pathname) && /type=["']?password/i.test(page.html)) { refuse(st, u, "đăng nhập"); throw new Error("LOGIN"); }
    return page;
  };
}

// ---------- nhận trang sản phẩm, link PDF ----------
const norm = (s) => String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
// Từ của một văn bản để khớp TRỌN mã model: mỗi ô, mỗi từ, mỗi cặp hai từ liền nhau, đã chuẩn hoá.
function tokensOf(text) {
  const toks = new Set();
  for (const l of String(text).split("\n")) {
    for (const c of C.cellsOf(l)) toks.add(norm(c));
    const w = l.split(/[\s|,;/()（）:：]+/).filter(Boolean);
    for (let i = 0; i < w.length; i++) { toks.add(norm(w[i])); if (i + 1 < w.length) toks.add(norm(w[i] + w[i + 1])); }
  }
  return toks;
}
const POWER_T =/\d+(\.\d+)?\s*(k\s?va|kw|kwe)\b/i;
const CODE_T = /\b[A-Z]{1,6}[- ]?\d{2,5}[A-Z0-9-]*\b/;
const SPECWORD = /k\s?va|kw|prime|standby|备用功率|常用功率|额定功率/i;
const DL_PAGE = /download|catalog|catalogue|brochure|resource|datasheet|data-sheet|下载|资料|样本/i;
const DL_LINK = /download|datasheet|data\s*sheet|spec(ification)?\s*sheet|catalog|catalogue|brochure|\bpdf\b|下载|资料|样本|技术参数|说明书|attachment|getfile|\/uploads?\/|\/files?\//i;
const NOT_FILE = /\.(jpe?g|png|gif|webp|svg|mp4|zip|rar|docx?|xlsx?|css|js)(\?|$)/i;
const CERT = /certif|licen[cs]e|patent|\biso\s*\d|\bce\b|\bsgs\b|\btuv\b|\bul\b|test\s*report|award|honou?r|证书|认证/i;
const CATA = /catalog|catalogue|brochure|profile|product\s*list|selection|range|样本|画册|产品目录/i;
const MANUAL = /manual|instruction|wiring|drawing|install|maintenance|operation|说明书|手册/i;

function linksAll(html, base) {
  const out = [];
  html = html.replace(/\\u002F/gi, "/").replace(/\\\//g, "/"); // địa chỉ trong JSON / JS của trang (landtop: "//yunpan…pdf")
  for (const m of html.matchAll(/<a\b([^>]*)>([\s\S]{0,400}?)<\/a>/gi)) {
    const attrs = m[1], text = m[2].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    for (const h of attrs.matchAll(/(?:href|data-href|data-url|data-src)\s*=\s*(?:"([^"#]+)"|'([^'#]+)'|([^\s>"'#]+))/gi)) {
      try { const u = new URL((h[1] || h[2] || h[3]).replace(/&amp;/g, "&"), base); if (/^https?:$/.test(u.protocol)) out.push({ url: u.href, text }); } catch {}
    }
    for (const h of attrs.matchAll(/window\.open\(\s*['"]([^'"]+)['"]/gi)) { try { out.push({ url: new URL(h[1], base).href, text }); } catch {} }
  }
  for (const m of html.matchAll(/["'(]([^"'()\s<>]+\.pdf(\?[^"'()\s<>]*)?)["')]/gi)) { try { out.push({ url: new URL(m[1].replace(/&amp;/g, "&"), base).href, text: "" }); } catch {} }
  return out;
}
const isPdfUrl = (u) => { try { return /\.pdf$/i.test(new URL(u).pathname); } catch { return false; } };
function kindOf(name) {
  if (CERT.test(name)) return "chung-chi";
  if (MANUAL.test(name)) return "huong-dan";
  if (CATA.test(name)) return "catalogue";
  if (POWER_T.test(name) || CODE_T.test(name.toUpperCase()) || /data\s*-?sheet|spec|technical|参数/i.test(name)) return "to-may";
  return "khac";
}

// Trường của spec-fields.json mà một văn bản ghi: nhãn qua C.specKey (khoá `key` của trường), thêm mẫu chữ cho trường
// chưa có khoá đọc. Chỉ để đếm trường có mặt, không đọc giá trị.
const BYKEY = new Map(FIELDS.filter((f) => f.key).map((f) => [f.key, f.id]));
const RX = {
  power: /prime|stand\s*-?by|rated\s*(power|output)|k\s?va\b|常用功率|备用功率|额定功率/i,
  frequency: /\bfrequency\b|\b(50|60)\s*hz\b|频率/i,
  voltage: /\bvoltage\b|\b(220|230|380|400|415|440|480)\s*v\b|电压/i,
  phases: /\bphase\b|3\s*-?phase|three\s*phase|相数/i,
  power_factor: /power\s*factor|\bcos\s*[φΦϕ]|功率因数/i,
  current: /rated\s*current|\bcurrent\b.*\bA\b|电流/i,
  freq_regulation: /frequency\s*(regulation|stability|variation|band)|steady\s*state\s*(frequency|speed)|频率(调整率|稳定|波动)/i,
  fuel: /fuel\s*(type|kind)|fuel\s*[:|：]|燃料(类型|种类)|燃油(类型|种类)/i, // không nhận "Diesel generator" của tiêu đề
  fuel_100: /fuel\s*consumption|consumption.*100\s*%|100\s*%.*(l\/h|g\/kw)|油耗/i,
  fuel_75: /75\s*%.*(l\/h|load|g\/kw)|(load|consumption).*75\s*%/i,
  fuel_50: /50\s*%.*(l\/h|load|g\/kw)|(load|consumption).*50\s*%/i,
  tank: /fuel\s*tank|tank\s*capacity|油箱/i,
  dimensions: /dimension|L\s*[×x*]\s*W\s*[×x*]\s*H|外形尺寸|尺寸/i,
  weight: /\bweight\b|\bmass\b|重量/i,
  noise: /noise|sound\s*(level|pressure)|\bdb\s*\(?a\)?|噪音|噪声/i,
  genset_type: /open\s*(type|frame)|silent|sound\s*-?proof|canopy|container|trailer|静音|开架/i,
  overload: /overload|过载/i,
  load_step: /load\s*(step|acceptance)|first\s*step|block\s*load|突加负载/i,
  iso8528_class: /iso\s*8528\s*-?\s*5|performance\s*class|\bG[1-4]\s*class|class\s*G[1-4]/i,
  ambient: /ambient|altitude|海拔|环境温度/i,
  breaker: /breaker|\bMCCB\b|\bACB\b|断路器|空开/i,
  battery: /battery|蓄电池|电瓶/i,
  standards: /\biso\s*8528\b|\biso\s*3046\b|\biec\s*60034\b|\bbs\s*5000\b|\bgb\/?t\s*2820\b|\bCE\b/i,
  brand: /\bbrand\b|品牌/i,
  made_in: /made\s*in|country\s*of\s*origin|origin|产地/i,
};
// Nhãn của một dòng: ô đầu khi dòng có cột ("| Weight | 1200 kg"); không có cột thì phần trước dấu ":" hay trước số đầu.
const labelOf = (l) => { const c = C.cellsOf(l); if (c.length >= 2) return c[0]; const s = l.split(/[:：]/)[0]; return (s.length < l.length ? s : l.replace(/\s\d.*$/, "")).trim(); };
function fieldsIn(text) {
  const found = new Set(), order = [];
  for (const l of text.split("\n")) {
    if (l.length > 300) continue;
    const lab = labelOf(l);
    const k = lab && lab.length <= 80 ? C.specKey(lab) : null;
    if (k && BYKEY.has(k)) { const f = BYKEY.get(k); if (!found.has(f)) { found.add(f); order.push(f); } }
    for (const [f, re] of Object.entries(RX)) if (!found.has(f) && re.test(l)) { found.add(f); order.push(f); }
  }
  return { fields: [...found], order };
}
// Mẫu bố cục: thứ tự các khoá nhãn (specKey, cả trường động cơ / đầu phát) của 25 dòng nhãn đầu + Producer của PDF.
function layoutOf(text, producer = "") {
  const keys = [];
  for (const l of text.split("\n")) {
    const lab = labelOf(l); if (!lab || lab.length > 60) continue;
    const k = C.specKey(lab); if (k && !keys.includes(k)) keys.push(k);
    if (keys.length >= 12) break;
  }
  const prod = String(producer).replace(/[\d.]+/g, "").trim().slice(0, 40);
  return { keys, producer: prod, sig: keys.length >= 4 ? crypto.createHash("sha1").update(keys.join(",")).digest("hex").slice(0, 8) : null };
}

// ---------- PDF ----------
async function probe(st, u, full = false) {
  if (!(await allowed(u))) { st.robotsSkipped++; return { url: u, err: "robots" }; }
  await wait(u);
  try {
    const r = await fetch(u, { method: full ? "GET" : "GET", headers: { "User-Agent": UA, ...(full ? {} : { Range: "bytes=0-2047" }) }, redirect: "follow", signal: AbortSignal.timeout(full ? 90000 : 25000) });
    if (!r.ok) { const code = String(r.status); st.status[code] = (st.status[code] || 0) + 1; if (/^(401|403|429)$/.test(code)) refuse(st, u, "HTTP " + code + " (PDF)"); try { await r.body?.cancel(); } catch {} return { url: u, err: "HTTP " + r.status }; }
    const type = r.headers.get("content-type") || "", range = r.headers.get("content-range") || "";
    const size = Number((range.match(/\/(\d+)$/) || [])[1]) || Number(r.headers.get("content-length")) || null;
    if (!full) {
      const reader = r.body.getReader(); const { value } = await reader.read(); try { await reader.cancel(); } catch {}
      const magic = value ? Buffer.from(value).subarray(0, 5).toString("latin1") : "";
      return { url: u, final: r.url, pdf: /pdf/i.test(type) || magic === "%PDF-", type, size: range ? size : (r.status === 206 ? null : size) };
    }
    const len = Number(r.headers.get("content-length")) || 0;
    if (len > 30 << 20) { try { await r.body?.cancel(); } catch {} return { url: u, err: "quá 30 MB", size: len }; }
    const buf = Buffer.from(await r.arrayBuffer());
    return { url: u, final: r.url, buf, size: buf.length, pdf: buf.subarray(0, 5).toString("latin1") === "%PDF-", type };
  } catch (e) { return { url: u, err: e.name === "TimeoutError" ? "timeout" : e.message }; }
}
const run = (cmd, a) => { try { return execFileSync(cmd, a, { maxBuffer: 128 << 20, timeout: 120000 }).toString("utf8"); } catch (e) { return e.stdout ? e.stdout.toString("utf8") : ""; } };
function readPdf(buf, keys) {
  const tmp = path.join(os.tmpdir(), `ks-${process.pid}-${Math.random().toString(36).slice(2)}.pdf`);
  fs.writeFileSync(tmp, buf);
  try {
    const info = run("pdfinfo", [tmp]), pages = Number((info.match(/^Pages:\s*(\d+)/m) || [])[1]) || 0;
    const producer = ((info.match(/^Producer:[ \t]*(.*)$/m) || [])[1] || "").trim(), creator = ((info.match(/^Creator:[ \t]*(.*)$/m) || [])[1] || "").trim();
    const fonts = run("pdffonts", [tmp]).split("\n").slice(2).filter((l) => l.trim()).length;
    const raw = run("pdftotext", ["-layout", "-enc", "UTF-8", tmp, "-"]);
    const chars = raw.replace(/\s/g, "").length;
    const text = DS?.pdfText ? DS.pdfText(raw) : raw;
    const perPage = pages ? Math.round(chars / pages) : chars;
    const textLayer = fonts > 0 && perPage >= 80;
    const T = tokensOf(text), models = keys.filter((k) => T.has(k)).length;
    const powers = new Set([...raw.matchAll(/(\d{1,4}(?:\.\d+)?)\s*k\s?va\b/gi)].map((m) => m[1])).size;
    const f = fieldsIn(text), lay = layoutOf(text, producer || creator);
    return { pages, producer, creator, fonts, chars, perPage, textLayer, ocr: !textLayer, ourModels: models, kvaValues: powers, fields: f.fields, layout: lay };
  } finally { fs.rmSync(tmp, { force: true }); }
}

// ---------- một NCC ----------
async function survey(id) {
  const cov = COVER.suppliers[id] || { models: 0, fields: {}, keys: [] };
  const rec = JSON.parse(fs.readFileSync(path.join(LIB, "cn", `${id}.json`), "utf8"));
  const sites = process.env.KS_SITE ? [process.env.KS_SITE] : CS.websitesOf(rec); // KS_SITE: chỉ để thử với máy chủ giả
  const keys = [...new Set(cov.keys.map(norm))].filter((k) => k.length >= 4);
  const res = { id, at: new Date().toISOString(), sites, models: cov.models, have: cov.fields, perSite: [], productPages: 0, productPagesMatched: 0, ourModelsOnWeb: 0, tablePages: 0, pdf: [], probes: 0, samples: [], pageSamples: [], status: {}, refusals: [], robotsSkipped: 0 };
  if (!sites.length) return { ...res, done: true, note: "không có website" };
  const st = newState(), getPage = getter(st), seenModels = new Set(), pdfs = new Map(), maybe = new Map(), product = [];
  const keySet = new Set(cov.keys.map(norm)), webNew = new Set();
  const deadline = Date.now() + SITE_MIN * 60e3;
  for (const site of sites) {
    if (st.stop.done) break;
    const host = hostOf(site), rb = await robotsOf(site).catch(() => ({}));
    const one = { site, robots: rb.status, robotsBlocksAll: !!rb.blockedAll, crawlDelay: rb.delay || 0, sitemapsInRobots: (rb.sitemaps || []).length, fetched: 0, left: 0, why: "", sitemapPdf: 0 };
    res.perSite.push(one);
    if (rb.blockedAll) { one.why = "robots.txt chặn cả site"; continue; }
    // Trang tải về / catalogue của trang chủ đọc đầu tiên.
    const starts = [site];
    try {
      const home = await getPage(site); pageCache.set(CS.urlKey(site), home);
      for (const l of linksAll(home.html, home.url)) if (hostOf(l.url) === host && !isPdfUrl(l.url) && !NOT_FILE.test(l.url) && DL_PAGE.test(l.url + " " + l.text) && starts.length < 8) starts.push(l.url.replace(/#.*/, ""));
    } catch (e) { one.home = e.message; }
    // Sitemap: địa chỉ sản phẩm như #1478; thêm PDF có trong sitemap (cả sitemap ghi trong robots.txt).
    const readXml = async (u) => {
      if (/\/sitemap\.xml$/.test(new URL(u).pathname) && rb.sitemaps?.length && hostOf(rb.sitemaps[0]) === host) u = rb.sitemaps[0];
      if (!(await allowed(u))) return ""; await wait(u);
      const r = await fetch(u, { headers: { "User-Agent": UA }, redirect: "follow", signal: AbortSignal.timeout(25000) }).catch(() => null);
      const xml = r && r.ok ? await r.text() : "";
      for (const m of xml.matchAll(/<loc>\s*(?:<!\[CDATA\[)?\s*([^<\]\s]+\.pdf)\b/gi)) { const u2 = m[1].replace(/&amp;/g, "&"); if (!pdfs.has(u2)) { pdfs.set(u2, { url: u2, text: "", from: "sitemap", kind: kindOf(dec(u2)) }); one.sitemapPdf++; } }
      return xml;
    };
    const r = await CS.readSite({ site, starts, stop: st.stop, deadline, getPage, readSitemap: (s, h) => CS.sitemapUrls(s, h, readXml), onPage: (page) => {
      pageCache.clear();
      const html = page.html, text = CS.htmlToText(html), title = CS.pageTitle(html) || "";
      const h1 = ((html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || [])[1] || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
      const tables = CS.tablesOf(text), rows = tables.reduce((a, t) => a + t.rows.length, 0);
      if (rows >= 2) res.tablePages++;
      const name = (h1 || title).slice(0, 160);
      // Trang sản phẩm: tiêu đề nêu công suất / mã, hoặc trang có bảng ≥ 2 dòng; và trang có chữ công suất.
      const isProduct = (POWER_T.test(name) || CODE_T.test(name.toUpperCase()) || rows >= 2) && SPECWORD.test(text);
      // Model của mình có trên trang: khớp TRỌN một từ / một ô / hai từ liền nhau (chuẩn hoá bỏ dấu, khoảng trắng),
      // không khớp chuỗi con (PWC100 không khớp PWC1000).
      const toks = tokensOf(name + "\n" + new URL(page.url).pathname.replace(/[/_.-]/g, " ") + "\n" + text);
      const hit = keys.filter((k) => toks.has(k));
      for (const k of hit) seenModels.add(k);
      // Mã ở ô đầu các dòng bảng mà dữ liệu mình chưa có (ước "cào thiếu"; có thể lẫn mã động cơ khi cột đầu là động cơ).
      for (const t of tables) for (const row of t.rows) {
        const c0 = C.cellsOf(row)[0] || "", k = norm(c0);
        if (k.length >= 4 && k.length <= 20 && /[A-Z]/.test(k) && /\d/.test(k) && !/^\d/.test(k) && !/(KVA|KW|HZ|RPM|MM|KG)$/.test(k) && !keySet.has(k)) webNew.add(k);
      }
      if (isProduct) { res.productPages++; if (hit.length) res.productPagesMatched++; product.push({ url: page.url, name, rows, matched: hit.length > 0, fields: fieldsIn(text).fields }); }
      for (const l of linksAll(html, page.url)) {
        const u = l.url.replace(/#.*/, ""), label = (l.text + " " + dec(u.split("/").pop() || "")).slice(0, 200);
        if (isPdfUrl(u)) { const was = pdfs.get(u); if (!was || (was.from === "sitemap")) pdfs.set(u, { url: u, text: l.text.slice(0, 120), from: page.url, onProduct: isProduct, kind: kindOf(label) }); }
        else if (!NOT_FILE.test(u) && DL_LINK.test(l.text + " " + u) && !maybe.has(u) && !/\.html?(\?|$)/i.test(u)) maybe.set(u, { url: u, text: l.text.slice(0, 120), from: page.url, onProduct: isProduct, kind: kindOf(label) });
      }
    } });
    one.fetched = r.fetched; one.left = r.left || 0; one.why = r.why || (r.refused ? "trang đầu bị từ chối" : "");
  }
  res.ourModelsOnWeb = seenModels.size;
  res.webNewCodes = webNew.size; res.webNewExamples = [...webNew].slice(0, 12);
  // Link tải không đuôi .pdf: hỏi 2 KB đầu, tối đa 150 link mỗi NCC.
  for (const m of [...maybe.values()].slice(0, 150)) {
    if (st.stop.done || Date.now() > deadline + 20 * 60e3) break;
    const p = await probe(st, m.url); res.probes++;
    if (p.pdf) pdfs.set(m.url, { ...m, noExt: true, size: p.size });
  }
  res.maybeLinks = maybe.size;
  // Dung lượng: hỏi tối đa 300 PDF (Range 2 KB); phần còn lại ước theo trung bình.
  let asked = 0;
  for (const p of pdfs.values()) {
    if (p.size != null || asked >= 300 || st.stop.done || Date.now() > deadline + 30 * 60e3) continue;
    const q = await probe(st, p.url); asked++;
    if (q.err) p.err = q.err; else { p.size = q.size; p.isPdf = q.pdf; }
  }
  // Mẫu 3 tờ: ưu tiên tờ một tổ máy trên trang sản phẩm, rồi catalogue, rồi khác; không lấy chứng chỉ / hướng dẫn.
  const rank = (p) => (p.kind === "to-may" ? (p.onProduct ? 0 : 1) : p.kind === "catalogue" ? 2 : p.kind === "khac" ? (p.onProduct ? 3 : 4) : 9);
  const pool = [...pdfs.values()].filter((p) => rank(p) < 9 && !p.err).sort((a, b) => rank(a) - rank(b));
  const pick = [], kinds = new Set();
  for (const p of pool) { if (pick.length >= 3) break; if (pick.length < 2 || !kinds.has(p.kind) || pool.length <= 3) { pick.push(p); kinds.add(p.kind); } }
  for (const p of pool) { if (pick.length >= 3) break; if (!pick.includes(p)) pick.push(p); }
  for (const p of pick) {
    if (st.stop.done) break;
    const d = await probe(st, p.url, true);
    if (d.err || !d.pdf) { res.samples.push({ url: p.url, kind: p.kind, err: d.err || "không phải PDF: " + d.type }); continue; }
    p.size = d.size;
    res.samples.push({ url: p.url, kind: p.kind, from: p.from, size: d.size, ...readPdf(d.buf, keys) });
  }
  // Trang sản phẩm mẫu (cho NCC không có PDF và để so): 3 trang, ưu tiên trang khớp model của mình có bảng.
  res.pageSamples = product.sort((a, b) => b.matched - a.matched || b.rows - a.rows).slice(0, 3);
  const pf = {}; for (const p of product) for (const f of p.fields) pf[f] = (pf[f] || 0) + 1;
  res.productFieldPages = pf;
  res.pdf = [...pdfs.values()].map((p) => ({ url: p.url, kind: p.kind, from: p.from === "sitemap" ? "sitemap" : p.onProduct ? "product" : "page", noExt: !!p.noExt, size: p.size ?? null, err: p.err || undefined }));
  res.status = st.status; res.refusals = st.refusals; res.robotsSkipped = st.robotsSkipped; res.stopped = st.stop.done;
  res.minutes = Math.round((Date.now() - (deadline - SITE_MIN * 60e3)) / 6e4);
  return { ...res, done: true };
}

fs.mkdirSync(OUT, { recursive: true });
for (const id of ids) {
  const f = path.join(OUT, `${id}.json`);
  if (fs.existsSync(f) && JSON.parse(fs.readFileSync(f, "utf8")).done) { console.log(`${id}: đã có, bỏ qua`); continue; }
  if (Date.now() - T0 > ALL_MIN * 60e3) { console.log(`${id}: hết giờ của lượt, để lượt sau`); continue; }
  try {
    const r = await survey(id);
    fs.writeFileSync(f, JSON.stringify(r, null, 1) + "\n");
    console.log(`${id}: ${r.perSite.map((s) => s.fetched).join("+")} trang, ${r.productPages} trang sản phẩm (${r.productPagesMatched} khớp model), ${r.pdf.length} PDF, mẫu ${r.samples.length}${r.refusals.length ? `, TỪ CHỐI ${r.refusals.length}` : ""}`);
  } catch (e) { console.log(`${id}: lỗi ${e.stack || e.message}`); // Lỗi lần 2 trở đi: ghi done để lượt sau không chạy lại mãi (báo cáo xếp vào "không làm được: lỗi script").
    let tries = 0; try { tries = JSON.parse(fs.readFileSync(f, "utf8")).tries || 0; } catch {}
    fs.writeFileSync(f, JSON.stringify({ id, done: tries >= 1, tries: tries + 1, error: String(e.message), stack: String(e.stack || "").slice(0, 1500) }) + "\n"); }
}
await CS.closeBrowser?.().catch(() => {});
process.exit(0);
