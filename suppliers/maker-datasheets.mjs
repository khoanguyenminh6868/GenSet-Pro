// Datasheets of an engine or alternator maker that name the model only in their title (Stamford: "UCI274F - Winding
// 311", no "Alternator model" line), which crawl-datasheets.mjs leaves out (Khoa, 2026-11-02):
//   node suppliers/maker-datasheets.mjs <id> <pdf url> [<pdf url> ...]
// Each PDF is read as crawl-datasheets.mjs reads one (pdftotext -table, pdfText) and saved as sources/<id>/<n>.md
// (n from 1001, after the datasheets already there). Its first line (the title naming the model) and its spec lines
// (a label web/catalog.js specKey knows, with a value of the right shape) go to datasheets/<id>.json; then run
// merge-specs.mjs <id> and verify.mjs as for the other datasheets. config-bot.mjs modelFacts reads a maker's table
// whose title names one model of the catalog as the figures of that model.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { pdfText } from "./crawl-datasheets.mjs";
import { brochureRatings } from "./brochure-ratings.mjs";
import { htmlToText, tablesOf, isSheetNo, nextSheetNo } from "./crawl-specs.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(ROOT, "..", "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
// cong-suat-c1-tiep (Khoa duyệt 17/12/2026, C5): trang máy khí Weichai (12M26NG, 12M55 khí, WP13NG, WP6NG) chỉ có bảng HAI dòng model
// (50 / 60 Hz) với đúng tiêu đề này. Trang --html dưới 3 dòng bảng vẫn bị bỏ, TRỪ khi mọi bảng của trang mang đúng tiêu đề này
// (ngoại lệ theo bố cục, không hạ ngưỡng chung). Ô "单缸气门数" (xu páp / xi lanh) không có khoá.
export const WEICHAI_GAS_HEAD = "| 机型 | 排量(L) | 单缸气门数 | 常用功率/转速(kWm/rpm) | 备用功率/转速(kWm/rpm) | 建议机组常用功率(kWe) | 建议机组备用功率（kWe） | 燃料";
// Đủ dòng bảng để nạp trang --html: ≥ 3 dòng, hoặc mọi bảng là bảng máy khí Weichai (WEICHAI_GAS_HEAD) có dòng.
export function enoughRows(sheets) {
  if (sheets.reduce((a, t) => a + t.rows.length, 0) >= 3) return true;
  return sheets.length > 0 && sheets.every((t) => t.rows.length && t.header.length === 1 && t.header[0] === WEICHAI_GAS_HEAD);
}
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";

// A controller's datasheet (role controller_maker, Khoa 2026-11-02) is a list of functions, not "label | value" lines:
// every line is kept except the page footer (offices, phone, legal), with the first line that names a controller
// model as its title, and the line after it when that lists the series' models (SmartGen: "HGM6100N SERIES" then
// "(HGM6110N/6120N/6110NC/...)"). config-bot.mjs modelFacts gives each line to the model of its section. A long manual
// is kept whole: no cap on the number of lines (Khoa 24/11/2026).
const FOOTER = /^(\|\s*)?(T|E|W|Tel|Fax|Web|Email)\s*:|DEEP SEA ELECTRONICS (UK|USA|UAE|INDIA|CHINA)|Registered in England|maintains a policy|details shown on this data sheet|contents are intended for guidance|^(\|\s*)?(\d{3}-\d{3}\b)|Page \d+ of \d+|Xuemei Street|Registered trademark|^(\|\s*)?www\./i;
// A line repeated in the manual (R154): only the first copy stays, unless `factsOf` (rows → controllerSheetFacts of the sheet,
// config-bot.mjs) gives a later copy to a model that no kept copy is given to: the same feature line under the next model's
// section ("VOLTAGE RANGE" of the mains block "DSE4620 ONLY" after the generator block) is that model's evidence too. Running
// page headers and footers given to the same models stay one row, as before. No `factsOf`: one row per line, as before.
export function controllerSheet(text, factsOf = null) {
  const lines = text.split("\n").map((l) => l.trim()).filter((l) => l && l.length <= 220 && /[a-z]{2}/i.test(l) && !FOOTER.test(l));
  const i = lines.findIndex((l) => C.controllersIn(l).some((c) => c.model));
  const next = i >= 0 ? lines[i + 1] || "" : "";
  // ComAp writes its name on two lines ("InteliLite 4" then "AMF 25").
  // ... and its number may stand alone on the next line ("InteliGen" then "1000"), a line the filter above drops.
  const raw = text.split("\n").map((l) => l.trim()).filter(Boolean);
  const top2 = lines[0] === raw[0] && /^\d{3,4}$/.test(raw[1] || "") ? `${raw[0]} ${raw[1]}` : `${lines[0] || ""} ${lines[1] || ""}`, modelsIn = (s) => C.controllersIn(s).filter((c) => c.model).map((c) => C.keyOf(c.model));
  const title = modelsIn(top2).some((k) => !modelsIn(lines[0] || "").includes(k)) ? top2
    : i < 0 ? lines[0] || "" : /^\(.*\)$/.test(next) && C.controllersIn(next).length ? `${lines[i]} ${next}` : lines[i];
  // Every line stays a row, word for word (the title may join two lines); the first row is the source's quote, so it
  // is a line of 8 characters or more (merge-specs.mjs, verify.mjs).
  const first = [...new Set(lines)];
  while (first.length && first[0].length < 8) first.shift();
  if (!factsOf) return { title, rows: first };
  const all = [...lines];
  while (all.length && all[0].length < 8) all.shift();
  return { title, rows: ownRepeats(all, factsOf(title, all)) };
}
// The rows of `all` kept by controllerSheet: every first copy, and a later copy given to a model no kept copy of it is given to.
export function ownRepeats(all, facts) {
  const at = new Map();
  for (const { model, f } of facts || []) at.set(f.row, [...(at.get(f.row) || []), model]);
  const given = new Map(), rows = [];
  all.forEach((r, i) => {
    const had = given.get(r), ms = at.get(i) || [];
    if (had && !ms.some((m) => !had.has(m))) return;
    given.set(r, new Set([...(had || []), ...ms]));
    rows.push(r);
  });
  return rows;
}

// The title line (the first that names a model or frame: Stamford "UCI274F - Winding 311", Leroy-Somer "TAL-A46"), the
// spec lines and, for a frame's datasheet, the lines that name the frame's models ("TAL-A46-C  kVA  230 ..."), word for word.
export function makerSheet(text) {
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  // Mecc Alte's old range sheets: the frame alone ("ECO 40", "ECO43N") on the line above "| MECCALTE spa … | 4 POLE".
  const mi = lines.findIndex((l) => /MECCALTE spa\b.*\|\s*\d POLE$/.test(l)), mecc = mi > 0 && /^EC[OP] ?\d{2}N?$/.test(lines[mi - 1]) ? lines[mi - 1] : null;
  const title = mecc || lines.find((l) => l.split(/[\s|]+/).some((w) => C.isCode(w))) || lines[0] || "";
  const frame = mecc ? C.keyOf(mecc).replace(/N$/, "") : C.keyOf(title.split(/[\s|]+/).find((w) => C.isCode(w)) || "");
  const rows = [];
  for (const l of lines) {
    // Câu lớp ổn tần ISO 8528-5 của động cơ (lop-g-dong-co, Khoa duyệt 15/12/2026; C.govClassOf): giữ đúng đoạn câu nguyên văn ("l\tGoverning
    // to ISO 8528-5 class G2 with isochronous capability" → bỏ dấu đầu dòng), config-bot.mjs modelFacts đọc thành fact `govClass`.
    const gc = C.govClassOf(l);
    if (gc) { if (!rows.includes(gc.quote)) rows.push(gc.quote); continue; }
    const c = C.cellsOf(l);
    if (c.length < 2 || l.length > 220 || rows.includes(l)) continue;
    const key = C.specKey(c[0]);
    if (key && c.slice(1).some((v) => C.SPEC[key].ok.test(v))) rows.push(l);
    else if (frame.length >= 4 && c.some((v) => C.isCode(v) && C.keyOf(v).startsWith(frame) && C.keyOf(v) !== frame)) rows.push(l);
  }
  return { title, rows };
}

// A maker's product PAGE (HTML, tờ hãng 08/12): its text as htmlToText gives it (crawl-specs.mjs, fetch-source.mjs), of which
// only the table lines ("| …") are kept, word for word: they are the source saved, under the page's title.
//   - one model per page (Lister Petter "Venus Series LP443G1 - Lister Petter", Kubota "D1105-E4B | Product Search"): the
//     page title names exactly one model and makerSheet finds 3+ "label | value" lines → one sheet "Datasheet: <title>", its
//     rows given to that model by config-bot.mjs modelFacts, as a PDF datasheet's.
//   - a table of several models (Yuchai "| Model | YCA4.8140-G30 | YCA4.8155-G30 …" across, Weichai / Kofo one model a row):
//     each table as crawl-specs.mjs reads a product page (tablesOf: header + rows), under the page title. Each model takes
//     only its own row or column (web/catalog.js); nothing is split or rewritten here.
// A page whose title names no model, or two, and has no such table, gives no sheet.
export function pageSheets(text) {
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  const title = lines[0] || "", table = [...new Set(lines.filter((l) => l.startsWith("|") && l.replace(/[|\s]/g, "")))];
  const codes = [...new Set(title.split(/[\s|()/]+/).filter((w) => C.isCode(w)).map((w) => C.keyOf(w)))];
  // Only "label | value" lines: a series page ("20M33 Series …", one model a row) gives makerSheet its frame's rows too.
  const one = { rows: makerSheet(table.join("\n")).rows.filter((l) => C.specKey(C.cellsOf(l)[0])) };
  // … nor a table of several models: a row opening with another model, or a line naming two models ("| Model | YC6T660-D31 | …").
  const machineRows = table.some((l) => { const c = C.cellsOf(l); return (C.isCode(c[0] || "") && C.keyOf(c[0]) !== codes[0]) || c.filter((x) => C.isCode(x)).length >= 2; });
  if (codes.length === 1 && one.rows.length >= 3 && !machineRows) return { title, table, sheets: [{ title: `Datasheet: ${title}`, header: [], rows: one.rows }] };
  return { title, table, sheets: tablesOf(table.join("\n")).map((t) => ({ title, header: t.header, rows: t.rows })) };
}

// The HTML of a page: the file saved on this PC when one is given (agy, 08/12/2026), else fetched once. A refused page
// (401 / 403 / 429 / sign-in) is left out, never fetched another way.
function htmlOf(buf, type = "") {
  const head = buf.subarray(0, 4000).toString("latin1");
  const cs = (type.match(/charset=([\w-]+)/i) || head.match(/charset=["']?([\w-]+)/i) || [, "utf-8"])[1].toLowerCase();
  try { return new TextDecoder(cs === "gb2312" || cs === "gbk" ? "gb18030" : cs).decode(buf); } catch { return buf.toString("utf8"); }
}
async function pageOf(url, file) {
  if (file && file !== "-") return { url, text: htmlToText(htmlOf(fs.readFileSync(file))), accessed: fs.statSync(file).mtime.toISOString().slice(0, 10) };
  const r = await fetch(url, { headers: { "User-Agent": UA, "Accept-Language": "en,zh-CN;q=0.8" }, redirect: "follow", signal: AbortSignal.timeout(60000) });
  if (!r.ok) throw new Error("HTTP " + r.status);
  const type = r.headers.get("content-type") || "";
  if (!/html/i.test(type)) throw new Error("not HTML: " + type);
  return { url: r.url || url, text: htmlToText(htmlOf(Buffer.from(await r.arrayBuffer()), type)), accessed: new Date().toISOString().slice(0, 10) };
}

// Leroy-Somer prints two A4 pages side by side on one wide page; each half is read on its own, else pdftotext -table
// runs the left column's words into the right column's table.
function pdfTextOf(file) {
  const run = (args) => execFileSync("pdftotext", ["-table", "-enc", "UTF-8", ...args, file, "-"], { maxBuffer: 64 << 20, timeout: 60000 }).toString("utf8");
  let pages = [];
  try { pages = [...execFileSync("pdfinfo", ["-f", "1", "-l", "9999", file]).toString().matchAll(/^Page\s+(\d+)\s+size:\s+([\d.]+) x ([\d.]+)/gm)].map((m) => ({ n: m[1], w: +m[2], h: +m[3] })); } catch { /* one run */ }
  if (!pages.some((p) => p.w > p.h * 1.2)) return run([]);
  return pages.map((p) => (p.w > p.h * 1.2
    ? run(["-f", p.n, "-l", p.n, "-marginr", String(p.w / 2)]) + "\n" + run(["-f", p.n, "-l", p.n, "-marginl", String(p.w / 2)])
    : run(["-f", p.n, "-l", p.n]))).join("\n");
}

async function pdfOf(url, file = null) {
  let buf, final = url;
  if (file && file !== "-") buf = fs.readFileSync(file);
  else {
    const r = await fetch(url, { headers: { "User-Agent": UA }, redirect: "follow", signal: AbortSignal.timeout(60000) });
    if (!r.ok) throw new Error("HTTP " + r.status);
    buf = Buffer.from(await r.arrayBuffer()); final = r.url || url;
  }
  if (buf.subarray(0, 5).toString("latin1") !== "%PDF-") throw new Error("not a PDF");
  const tmp = path.join(os.tmpdir(), `mds-${process.pid}-${Math.random().toString(36).slice(2)}.pdf`);
  fs.writeFileSync(tmp, buf);
  // raw: the plain `pdftotext -table` text (spacing kept), what a brochure is read from and saved as.
  try { const raw = execFileSync("pdftotext", ["-table", "-enc", "UTF-8", tmp, "-"], { maxBuffer: 64 << 20, timeout: 60000 }).toString("utf8"); return { url: final, raw, text: file ? null : pdfText(pdfTextOf(tmp)) }; }
  finally { fs.rmSync(tmp, { force: true }); }
}

// Brochure / rating card of MANY models (brochure-nhieu-model, 09/12/2026):
//   node suppliers/maker-datasheets.mjs <id> --brochure <pdf url> <local pdf | -> [<url> <file> ...]
// The plain `pdftotext -table` text is saved WORD FOR WORD (spacing kept, not `pdfText`) as sources/<id>/<n>.md, n from 7001
// (merge-specs keeps sources n ≥ 2000, so a later merge does not drop it), and the source is added to cn/<id>.json with the
// first row the reader takes as its quote. No specTables: `sourceRatings` (config-bot) reads the engine outputs of each row
// with `brochureRatings` from that file; the single-model readers never see it. A file the reader takes no row from is not saved.
export async function saveBrochures(id, pairs, { root = ROOT, today = new Date().toISOString().slice(0, 10), isModel = C.isCode } = {}) {
  const recFile = path.join(root, "cn", `${id}.json`), rec = JSON.parse(fs.readFileSync(recFile, "utf8")), dir = path.join(root, "sources", id);
  fs.mkdirSync(dir, { recursive: true });
  const out = [];
  for (const [url, file] of pairs) {
    if ((rec.sources || []).some((s) => s.url === url)) { out.push({ url, skip: "đã có" }); continue; }
    let d; try { d = await pdfOf(url, file); } catch (e) { out.push({ url, skip: e.message }); continue; }
    const { ratings, dropped } = brochureRatings(d.raw, { isModel });
    if (!ratings.length) { out.push({ url, skip: `0 hàng đọc được (${dropped.length} hàng bỏ)` }); continue; }
    const n = Math.max(7000, ...(rec.sources || []).map((s) => s.n).filter((x) => x >= 7001 && x <= 7999)) + 1;
    const rel = `sources/${id}/${n}.md`;
    // A PDF downloaded earlier: accessed on the day the file was saved (UTC), not today.
    const accessed = file && file !== "-" ? fs.statSync(file).mtime.toISOString().slice(0, 10) : today;
    fs.writeFileSync(path.join(root, rel), `URL: ${url}\nAccessed: ${accessed}\n\n${d.raw.replace(/\r\n/g, "\n")}\n`, "utf8");
    (rec.sources ||= []).push({ n, url, accessedAt: accessed, tier: "A", quote: [ratings[0].line], file: rel });
    out.push({ url, n, models: new Set(ratings.map((r) => r.model)).size, ratings: ratings.length, dropped: dropped.length });
  }
  fs.writeFileSync(recFile, JSON.stringify(rec, null, 2) + "\n", "utf8");
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [id, ...urls] = process.argv.slice(2);
  // HTML pages: maker-datasheets.mjs <id> --html <page url> <saved .html file, or - to fetch> [<url> <file|-> ...]
  const html = urls[0] === "--html";
  if (!id || !urls.length || (html && (urls.length < 3 || urls.length % 2 === 0)) || !fs.existsSync(path.join(ROOT, "cn", `${id}.json`))) { console.error("usage: maker-datasheets.mjs <id> <pdf url> ...\n       maker-datasheets.mjs <id> --html <page url> <file|-> ...\n       maker-datasheets.mjs <id> --brochure <pdf url> <file|-> ..."); process.exit(2); }
  if (urls[0] === "--brochure") {
    const rest = urls.slice(1), pairs = [];
    for (let i = 0; i + 1 < rest.length; i += 2) pairs.push([rest[i], rest[i + 1]]);
    for (const o of await saveBrochures(id, pairs)) console.log(o.skip ? `x ${o.url} ${o.skip}` : `+ ${o.n} ${o.url} ${o.models} model, ${o.ratings} số, bỏ ${o.dropped} hàng`);
    process.exit(0);
  }
  const isCtl = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", `${id}.json`), "utf8")).role === "controller_maker";
  const dir = path.join(ROOT, "sources", id), out = path.join(ROOT, "datasheets", `${id}.json`);
  fs.mkdirSync(dir, { recursive: true });
  const found = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, "utf8")) : [];
  let n = nextSheetNo(Math.max(1000, ...fs.readdirSync(dir).map((f) => parseInt(f, 10)).filter(isSheetNo)));
  if (html) for (let i = 1; i < urls.length; i += 2) {
    const [url, file] = [urls[i], urls[i + 1]];
    if (found.some((t) => t.url === url)) { console.log("đã có", url); continue; }
    let d; try { d = await pageOf(url, file); } catch (e) { console.log("x", url, e.message); continue; }
    const { title, table, sheets } = pageSheets(d.text);
    const rows = sheets.reduce((a, t) => a + t.rows.length, 0);
    if (!enoughRows(sheets)) { console.log("x", url, `chỉ ${rows} dòng bảng`); continue; }
    fs.writeFileSync(path.join(dir, `${n}.md`), `URL: ${d.url}\nAccessed: ${d.accessed}\n\n# ${title}\n\n${table.join("\n")}\n`, "utf8");
    for (const t of sheets) found.push({ n, url: d.url, title: t.title, from: url, header: t.header, rows: t.rows });
    console.log("+", n, title, sheets.length, "bảng", rows, "dòng");
    n = nextSheetNo(n);
  }
  for (const url of html ? [] : urls) {
    if (found.some((t) => t.url === url)) { console.log("đã có", url); continue; }
    let d; try { d = await pdfOf(url); } catch (e) { console.log("x", url, e.message); continue; }
    // A sheet whose rows name two or more models with their own figures is a brochure: makerSheet would give every figure
    // to the first model it names (to-hang-0812 bẫy 3, Stamford S4 / S7 leaflet). Not saved here.
    if (!isCtl) { const b = brochureRatings(d.raw, { isModel: C.isCode }), ms = new Set([...b.ratings, ...b.dropped].map((r) => C.keyOf(r.model))); if (ms.size >= 2) { console.log("x", url, `tờ nhiều model (${ms.size}): dùng --brochure`); continue; } }
    // config-bot.mjs is imported here only (it is heavy, and the other importers of this file need none of it).
    const csf = isCtl ? (await import("./config-bot.mjs")).controllerSheetFacts : null;
    const { title, rows } = isCtl ? controllerSheet(d.text, (t, r) => csf({ id }, { title: `Datasheet: ${t}`, n, rows: r })) : makerSheet(d.text);
    if (rows.length < 3) { console.log("x", url, `chỉ ${rows.length} dòng thông số`); continue; }
    // A link that redirects to a signed, expiring address (ComAp: /productfile/<id> → a blob URL with sig=… and se=…) is
    // recorded as the link given, which stays valid.
    const stable = /[?&](sig|se|Expires|X-Amz-Signature)=/i.test(d.url) ? url : d.url;
    fs.writeFileSync(path.join(dir, `${n}.md`), `URL: ${stable}\nAccessed: ${new Date().toISOString().slice(0, 10)}\n\n${d.text}\n`, "utf8");
    found.push({ n, url: stable, title: `Datasheet: ${title}`, from: url, header: [], rows: isCtl || title.length < 8 ? rows : [title, ...rows] });
    console.log("+", n, title, rows.length, "dòng");
    n = nextSheetNo(n);
  }
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify(found, null, 1) + "\n", "utf8");
}
