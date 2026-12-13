// cgm-italia's catalog "2026-catalogo-industrial" (many models, two tables side by side on each page) read from its saved
// text (pdftotext -table, branch pdf-dot-1b/tai, pdf-dot-1b/text/cgm-italia/):
//   node suppliers/catalog-cgm.mjs --text <dir> --accessed <yyyy-mm-dd> [--log <file>] [--dry]
// Its own reader, by its own marker (`MARK`: the first lines of the text and the column titles of every page, word for word;
// a re-extraction or another supplier's text reads nothing). Each model takes two lines of the PDF:
//   "| 10P | 10 | 8 | 11 | 8,8 | 403A-11G"                    model | prime kVA | prime kW | stand-by kVA | stand-by kW | engine
//   "| M | 0 | 2 | 55 | B20 | 360 | 1400x700x1400 | C20 | 440 | 1580x735x1105 | 68 | QM45 | QA60 | 30F | 30 | 24 | 33 | 26,4 | S8000 AM1"
// the second one being the model's figures (governor | EU stage | ¾ load lt/hr | lt | open frame model | kg | size | canopy model
// | kg | size | dB(A) at 7 mt | manual panel | AMF panel), with the model line of the right-hand table run in after them (its
// figures are on the next line). A model line may also start with a label of the page ("| STAGE V | v100F | …"). The model's
// figures are the line RIGHT AFTER its model line (checked against the web table n101: same cells). A model line whose next line
// is not 13 cells of the right shape keeps its 6 cells only (table "chỉ dòng model"), the broken line is listed.
// Every cell is copied as printed ("8,8", "1.040" kg, "6M31G900/"): nothing is converted, completed or worked out.
// A model is kept only when (1) the figure of its name is its prime kVA (cgm names: "e63B" 63 kVA; else the line is read wrong),
// (2) its model + engine is on no row of the record yet (web n101 as written, before GP_CGM_TONG, the older catalog n1001,
// datasheets 1002+: PDF câu 8, same model + engine = not again; one genset, one row), (3) the genset has no datasheet of its own
// (GP_CGM_TONG, Khoa 08/12/2026: bảng tổng ≠ tờ riêng, the datasheet wins; a catalog engine ≠ the datasheet's is listed).
// Kept: a model not on the web (model riêng) or an engine other than the web's (cấu hình riêng `<model>@<engine>`).
// The text is saved as sources/cgm-italia/5001.md, the rows go to specTables n5001.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const ID = "cgm-italia", N = 5001, FILE = "2026-catalogo-industrial_1771315004";
export const MARK = {
  first: ["industrial", "1500 RPM", "IT - EN - FR", "Catalogo / Catalogue / Catalogue"],
  // Every page pair of models (pages 6–15) ends with its page numbers; each has the titles below (in its own order).
  pages: ["| 6 | 7", "| 8 | 9", "| 10 | 11", "| 12 | 13", "| 14 | 15"],
  titles: ["| [kVA] | [kW]", "| lt/hr | lt", "| Model | kg", "| LxLWxH [mm] | Model", "| kg | LxLWxH [mm]", "| dB(A) | Model | Model"],
  words: ["prime power", "stand-by power", "M/E Engine governor", "EU Emission standard", "OPEN BASE FRAME", "SOUNDPROOF CANOPY", "dB(A) at 7 mt", "manual panel", "AMF panel"],
};
export const HEADER = "| Model | Prime power kVA | Prime power kW | Stand-by power kVA | Stand-by power kW | Engine | M/E Engine governor | EU Emission standard | Consumption 3/4 load lt/hr | lt | Open base frame Model | Open base frame kg | Open base frame LxLWxH [mm] | Soundproof canopy Model | Soundproof canopy kg | Soundproof canopy LxLWxH [mm] | dB(A) at 7 mt | Manual panel Model | AMF panel Model";
export const HEADER_HEAD = "| Model | Prime power kVA | Prime power kW | Stand-by power kVA | Stand-by power kW | Engine";

export const MODEL = /^[ev]?\d+(,\d+)?[A-Z]{1,3}[a-z]?$/;
const NUM = /^\d+(,\d+)?$/, KG = /^\d{1,3}(\.\d{3})?$|^\d{4,5}$/, DIMS = /^\d{3,5}x\d{3,5}x\d{3,5}$/;
export const DATA_SHAPE = [/^[ME]$/, /^(0|2|3A|5|II|V)$/, NUM, NUM, /^B\d{2,4}$/, KG, DIMS, /^(C\d{2,4}\+?|CT\d{2}HC|SH\d{2})$/, KG, DIMS, /^\d{2}$/, /^QM\d{2,4}[A-Z_]*$/, /^QA\d{2,4}[A-Z0-9_]*$/];
const cellsOf = (l) => String(l).trim().replace(/^\|/, "").split("|").map((c) => c.trim());

// Does the text carry the marker? Returns the reason it does not, or null.
export function markMissing(text) {
  const lines = text.split(/\r?\n/).map((l) => l.trim());
  if (MARK.first.some((x, i) => lines[i] !== x)) return "4 dòng đầu khác";
  let from = 0;
  for (const p of MARK.pages) {
    const at = lines.indexOf(p, from);
    if (at < 0) return `không thấy dòng trang "${p}"`;
    const page = lines.slice(from, at), all = page.join(" ").toLowerCase();
    const t = MARK.titles.find((x) => !page.includes(x));
    if (t) return `trang "${p}" thiếu tiêu đề "${t}"`;
    const w = MARK.words.find((x) => !all.includes(x.toLowerCase()));
    if (w) return `trang "${p}" thiếu chữ "${w}"`;
    from = at + 1;
  }
  return null;
}

// The models of the text: [{ at (line index), model, head: [6 cells], data: [13 cells] | null, why }] + dropped lines.
export function readCgm(text) {
  const lines = text.split(/\r?\n/);
  const end = lines.findIndex((l) => l.trim() === MARK.pages[MARK.pages.length - 1]);
  const models = [], dropped = [];
  for (let i = 0; i < end; i++) {
    const l = lines[i].trim();
    if (!l.startsWith("|")) continue;
    const c = cellsOf(l), k = c.length - 6;
    if (k >= 0 && MODEL.test(c[k]) && c.slice(k + 1, k + 5).every((x) => NUM.test(x))) {
      const head = c.slice(k), d = cellsOf(lines[i + 1] || ""), data = d.slice(0, 13);
      const good = d.length >= 13 && DATA_SHAPE.every((re, j) => re.test(data[j]));
      const fig = +head[0].match(/\d+(,\d+)?/)[0].replace(",", "."), prime = +head[1].replace(",", ".");
      if (fig !== prime) { dropped.push({ line: l, why: `số trong model ${head[0]} ≠ prime ${head[1]} kVA` }); continue; }
      models.push({ at: i, model: head[0], head, data: good ? data : null, line: l, next: (lines[i + 1] || "").trim() });
      if (!good) dropped.push({ line: (lines[i + 1] || "").trim(), why: `dòng số liệu của ${head[0]} không đủ 13 ô đúng dạng: chỉ giữ dòng model` });
    } else if (c.some((x) => MODEL.test(x) && !/^[ME]$/.test(c[0])) && c.filter((x) => NUM.test(x)).length >= 4) dropped.push({ line: l, why: "dòng có model nhưng không ở dạng model | 4 số | động cơ" });
  }
  return { models, dropped };
}

export const rowOf = (m) => `| ${(m.data ? [...m.head, ...m.data] : m.head).join(" | ")}`;

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await import(pathToFileURL(path.join(ROOT, "..", "web", "catalog.js")).href);
  const C = globalThis.GenbidCatalog;
  const args = process.argv.slice(2), opt = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
  const dir = opt("--text"), accessed = opt("--accessed"), logFile = opt("--log"), dry = args.includes("--dry");
  if (!dir || !/^\d{4}-\d\d-\d\d$/.test(accessed || "")) { console.error("node suppliers/catalog-cgm.mjs --text <dir> --accessed <yyyy-mm-dd> [--log <file>] [--dry]"); process.exit(2); }
  const index = fs.readFileSync(path.join(dir, "_index.tsv"), "utf8").split(/\r?\n/).filter(Boolean).map((l) => l.split("\t"));
  const ix = index.find((r) => r[6] === FILE);
  if (!ix) { console.error(`không thấy ${FILE} trong _index.tsv`); process.exit(1); }
  const url = ix[0], text = fs.readFileSync(path.join(dir, `${FILE}.txt`), "utf8");
  const miss = markMissing(text);
  if (miss) { console.error(`${FILE}: dấu nhận không khớp (${miss})`); process.exit(1); }
  const recFile = path.join(ROOT, "cn", `${ID}.json`);
  const rec = JSON.parse(fs.readFileSync(recFile, "utf8"));
  rec.sources = rec.sources.filter((s) => s.n !== N);
  rec.specTables = rec.specTables.filter((t) => t.n !== N);
  const K = (x) => C.keyOf(String(x || "").trim());
  // Model + engine already on the record: records read (every n), and the web rows as written (before GP_CGM_TONG's setmodel).
  const recs = C.fromSupplier(rec), pairs = new Set(), sheets = new Map();
  for (const o of recs) if (o.kind === "engine" && o.genset) {
    pairs.add(`${K(o.genset)}@${K(o.model)}`);
    // n1001 is the older catalog (saved as "Datasheet: DOWNLOAD PDF"), not a genset's own datasheet.
    if (C.isSheetNo(+o.n) && +o.n !== 1001) { if (!sheets.has(K(o.genset))) sheets.set(K(o.genset), new Set()); sheets.get(K(o.genset)).add(o.model); }
  }
  for (const t of rec.specTables.filter((t) => t.n === 101 || t.n === 1001)) for (const r of t.rows) {
    const c = cellsOf(r).filter(Boolean), m = c.findIndex((x) => MODEL.test(x));
    if (m < 0) continue;
    // n101 "| 10P | | 10 | 8 | 11 | 8.8 | 403A-11G | M …"; n1001 "| e410S | 410 | 328 | 451 | 360,8 | DC13 | 071A | 02 | 02": the engine
    // is the cell after the 4 figures, or every cell after them when the older text split it.
    const after = c.slice(m + 5), eng = t.n === 101 ? after[0] : after.join(" ");
    if (eng) pairs.add(`${K(c[m])}@${K(eng)}`);
  }
  const web = new Set(recs.filter((o) => o.genset).map((o) => K(o.genset)));
  const webEng = new Map();
  for (const t of rec.specTables.filter((t) => t.n === 101)) for (const r of t.rows) { const c = cellsOf(r); web.add(K(c[0])); webEng.set(K(c[0]), webEng.get(K(c[0])) || c[6] || ""); }
  const { models, dropped } = readCgm(text);
  const full = [], heads = [], seen = new Set(), kept = [];
  for (const m of models) {
    const key = `${K(m.model)}@${K(m.head[5])}`;
    if (seen.has(key)) { dropped.push({ line: m.line, why: "dòng lặp trong catalog" }); continue; }
    seen.add(key);
    if (pairs.has(key)) { dropped.push({ line: m.line, why: "đã có (cùng model + động cơ)" }); continue; }
    const sh = sheets.get(K(m.model));
    if (sh) { dropped.push({ line: m.line, why: `tổ máy có tờ riêng (động cơ ${[...sh].join(" + ")}): theo tờ riêng (GP_CGM_TONG)` }); continue; }
    const kind = !web.has(K(m.model)) ? "model mới" : webEng.get(K(m.model)) ? "động cơ khác web" : "web không ghi động cơ";
    kept.push({ model: m.model, engine: m.head[5], kind, data: !!m.data, row: rowOf(m) });
    (m.data ? full : heads).push(rowOf(m));
  }
  const tables = [];
  if (full.length) tables.push({ n: N, title: "Catalog 2026-catalogo-industrial — DATI TECNICI / TECHNICAL DATA (1500 RPM)", header: [HEADER], rows: full });
  if (heads.length) tables.push({ n: N, title: "Catalog 2026-catalogo-industrial — DATI TECNICI / TECHNICAL DATA (1500 RPM), chỉ dòng model", header: [HEADER_HEAD], rows: heads });
  console.log(`${ID} ${FILE}: ${models.length} model đọc được; giữ ${kept.length} (${full.length} đủ ô, ${heads.length} chỉ dòng model); bỏ ${dropped.length}`);
  if (logFile) fs.writeFileSync(logFile, JSON.stringify({ url, models: models.length, kept, dropped }, null, 1));
  if (dry) process.exit(0);
  fs.rmSync(path.join(ROOT, "sources", ID, `${N}.md`), { force: true });
  if (!tables.length) { fs.writeFileSync(recFile, JSON.stringify(rec, null, 2) + "\n", "utf8"); process.exit(0); }
  const body = [`URL: ${url}`, `Accessed: ${accessed}`, "Via: catalog PDF trên trang NCC; pdftotext -table (xpdf); dòng model + dòng số liệu ngay sau nó (catalog-cgm.mjs)", "",
    ...tables.flatMap((t) => ["", t.title, ...t.header, ...t.rows]), "", "--- Toàn bộ chữ của PDF ---", text].join("\n");
  fs.writeFileSync(path.join(ROOT, "sources", ID, `${N}.md`), body, "utf8");
  rec.sources.push({ n: N, url, accessedAt: accessed, tier: "A", quote: [tables[0].rows[0]], file: `sources/${ID}/${N}.md` });
  rec.specTables.push(...tables);
  fs.writeFileSync(recFile, JSON.stringify(rec, null, 2) + "\n", "utf8");
}
