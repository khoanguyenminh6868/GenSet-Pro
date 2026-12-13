// A supplier's catalog PDF (many models in one table) read from its saved text (pdftotext -table, PDF đợt 2, 13/12/2026):
//   node suppliers/catalog-text.mjs <id> --text <dir> --accessed <date> [--log <file>] [--dry]
// <dir> holds the text the download branch saved (pdf-dot-1b/text/<id>/: "<name>.txt" + "_index.tsv", URL in column 1,
// text name in column 7). Only the files and sections listed in CATALOG_TEXT are read, each by its own marker: the
// section's header lines, word for word, in the order the text has them (a re-extraction that changes them reads nothing).
// A row is kept only when (1) it has exactly as many cells as the section's header has titles (a label of the page run
// into the row, "| PLW SERIES | PLW206/B8 | …", or a row the PDF splits over two lines, "| PLW125/B1 | 125" + "| / | …",
// is LEFT OUT and listed: which cell is which is not known), (2) each cell has the shape its column needs (figures,
// codes, sizes), (3) the figure of the model fits its power (as catalog-pdf.mjs: the model "PLC700Q" over 3575 kVA is a
// row copied wrong, left out). Every cell is copied as printed: nothing is converted or worked out. A row whose model and
// every code are already on a row of the record (`known`, catalog-pdf.mjs) is not added again (Khoa 2026-11-11).
// Two tables side by side on one line (long-gen "DOOSAN 50Hz 3P | DOOSAN 60Hz 3P"): `twin` — the line must have twice the
// cells, each half read under its own frequency.
// The text is saved as sources/<id>/<n>.md (n from 5001, the n of the same URL kept), the rows go to specTables.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { known } from "./catalog-pdf.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const C = globalThis.GenbidCatalog;
const FIRST = 5001;

const NUM = /^\d+(\.\d+)?$/, NA = /^(N\/A|NA|\/|-)$/i;
const SHAPES = {
  model: (c, f) => f.model.test(c),
  num: (c) => NUM.test(c),
  numNa: (c) => NUM.test(c) || NA.test(c),
  code: (c) => /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z0-9.\-/() ]{3,}$/.test(c),
  dims: (c) => /^\d{3,5}\s*[*xX]\s*\d{3,5}\s*[*xX]\s*\d{3,5}$/.test(c),
  any: () => true,
};
// The figure in the model fits one of the row's kVA / kW figures (catalog-pdf.mjs keptRow `fits`: 0.85–1.15).
const fits = (model, figs) => {
  const m = String(model).match(/\d+(\.\d+)?/);
  if (!m || !figs.length) return true;
  const v = +m[0], lo = Math.min(...figs), hi = Math.max(...figs);
  return v >= lo * 0.85 - 1 && v <= hi * 1.15 + 1;
};

// The catalogs read (supplier → file → sections). A section: `start` (its first header line, `nth` occurrence), `head`
// (every header line from `start` on, word for word: the marker), `header` (the one header line written, the PDF's own
// titles in the column order of the rows), `shape` (one per column), `power` (the columns read as kVA / kW, for `fits`),
// `freq`, `label` (the table title), `end` (a line that ends the section, else the next section's start).
const PL_HEAD = (a, b, c, d, e) => [a, b, c, d, e, "Soundproof Type"];
const PL_SHAPE = ["model", "num", "num", "code", "code", "dims", "any"];
const plHeader = (alt) => `| Penlucky Model | Standby(KVA) | Prime（KVA) | Engine Model | Alternator ${alt} | Dimension mm Open Type | Dimension mm Soundproof Type`;
export const CATALOG_TEXT = {
  penlucky: [{
    file: "PENLUCKY-POWER-CATALOG",
    model: /^PL-?[A-Z]*\d/,
    sections: [
      { label: "trang 7 — PLW SERIES", freq: 50, start: "| 50HZ/400V | Alternator", nth: 1, head: PL_HEAD("| 50HZ/400V | Alternator", "Dimension mm", "| Penlucky Model | Engine Model", "| Standby(KVA) | Prime（KVA)", "| Leroy-Somer | Open Type"), header: plHeader("Leroy-Somer"), shape: PL_SHAPE, power: [1, 2] },
      { label: "trang 8 — PLW SERIES", freq: 60, start: "| Penlucky Model | 60HZ/440V", nth: 1, head: PL_HEAD("| Penlucky Model | 60HZ/440V", "| Engine Model | Alternator", "Dimension mm", "| Standby(KVA) | Prime（KVA)", "| Leroy-Somer | Open Type"), header: plHeader("Leroy-Somer"), shape: PL_SHAPE, power: [1, 2] },
      { label: "trang 9–10 — PLC SERIES", freq: 50, start: "| Penlucky Model | 50HZ/400V", nth: 1, head: PL_HEAD("| Penlucky Model | 50HZ/400V", "| Engine Model | Alternator", "| Dimension | mm", "| Standby(KVA) | Prime（KVA)", "| Stamford | Open Type"), header: plHeader("Stamford"), shape: PL_SHAPE, power: [1, 2] },
      { label: "trang 11 — PLC SERIES", freq: 60, start: "| 60HZ/440V | Alternator", nth: 1, head: PL_HEAD("| 60HZ/440V | Alternator", "| Dimension | mm", "| Penlucky Model | Standby(KVA)", "| Prime（KVA) | Engine Model", "| Stamford | Open Type"), header: plHeader("Stamford"), shape: PL_SHAPE, power: [1, 2] },
      { label: "trang 12–13 — PLY SERIES", freq: 50, start: "| Penlucky | Model | 50HZ/400V", nth: 1, head: PL_HEAD("| Penlucky | Model | 50HZ/400V", "| Engine Model | Alternator", "Dimension mm", "| Standby(KVA) | Prime（KVA)", "| Leroy-Somer | Open Type"), header: plHeader("Leroy-Somer"), shape: PL_SHAPE, power: [1, 2] },
      { label: "trang 13 — PLR SERIES", freq: 50, start: "| 50HZ/400V | Alternator", nth: 2, head: ["| 50HZ/400V | Alternator", "Dimension mm", "| Penlucky | Model", "| Engine | Model", "| Standby(KVA) | Prime（KVA)", "| SURIRELLA | Open Type", "Soundproof Type"], header: plHeader("SURIRELLA"), shape: PL_SHAPE, power: [1, 2], end: "| PROTABLE | 10KVA----3750KVA" },
    ],
  }],
};

// long-gen "Product-catalogue": KW | KVA under PrimePower then Standby Power; two alternator columns (the reader takes the
// one it knows, as on long-gen's web rows); "N/A" prime cells fail the figure shape (the row would read as one rating).
const LG_POW = ["PrimePower KW", "PrimePower KVA", "Standby Power KW", "Standby Power KVA"];
const lgHeader = (eng, alts, weight = true) => `| Model | ${LG_POW.join(" | ")} | Engine ${eng} | ${alts.map((a) => `Alternator ${a}`).join(" | ")} | ${weight ? "Dimension L*W*H(mm) (open) | Weight KG (open) | Dimension L*W*H(mm) (silent) | Weight KG (silent)" : "Dimension L*W*H(mm) (open) | Dimension L*W*H(mm) (silent)"}`;
const LG_SHAPE = (alts, weight = true) => ["model", "num", "num", "num", "num", "code", ...alts.map(() => "code"), ...(weight ? ["dims", "num", "any", "num"] : ["dims", "any"])];
const lg = (label, freq, head, eng, alts, o = {}) => ({ label, freq, start: head[0], head, header: lgHeader(eng, alts, o.weight !== false), shape: LG_SHAPE(alts, o.weight !== false), power: [1, 2, 3, 4], ...o });
const LG_TAIL = ["| (open) | (open)", "| (silent) | (silent)"];
CATALOG_TEXT["long-gen"] = [{
  file: "Product-catalogue",
  model: /^LG[A-Z]+-\d/,
  sections: [
    lg("trang 13–14 — CUMMINS", 50, ["| CUMMINS | 50Hz | 3P", "| Model | PrimePower", "| Standby | Power", "| Engine | Alternator", "| Dimension | &", "Weight", "| CUMMINS | KW", "| KVA | KW", "| KVA | CUMMINS", "| Stamford | Longen", "| L*W*H(mm) | KG", "| L*W*H(mm) | KG", ...LG_TAIL], "CUMMINS", ["Stamford", "Longen"]),
    lg("trang 15–16 — CUMMINS", 60, ["| CUMMINS | CUMMINS 60 Hz | 3P", "| Model | PrimePower", "| StandbyPower | Engine", "| Alternator | Dimension", "| & | Weight", "| GENERATOR | KW", "| KVA | KW", "| KVA | CUMMINS", "| Stamford | Longen", "| L*W*H(mm) | KG", "| L*W*H(mm) | KG", ...LG_TAIL], "CUMMINS", ["Stamford", "Longen"]),
    lg("trang 17–18 — PERKINS", 50, ["| PERKINS | PERKINS 50 Hz 3P", "| GENERATOR | Model", "| PrimePower | Standby", "| Power | Engine", "| Alternator | Dimension", "| & | Weight", "| KW | KVA", "| KW | KVA", "| PERKINS | Leroy Somer", "| Longen | L*W*H(mm)", "| KG | L*W*H(mm)", "KG", ...LG_TAIL], "PERKINS", ["Leroy Somer", "Longen"]),
    lg("trang 19–20 — PERKINS", 60, ["| PERKINS | PERKINS 60 Hz 3P", "| GENERATOR | Model", "| PrimePower | Standby", "| Power | Engine", "| Alternator | Dimension", "| & | Weight", "| KW | KVA", "| KW | KVA", "| PERKINS | Leroy Somer", "| Longen | L*W*H(mm)", "| KG | L*W*H(mm)", "KG", ...LG_TAIL], "PERKINS", ["Leroy Somer", "Longen"]),
    lg("trang 21–22 — DOOSAN", 50, ["| DOOSAN 50Hz 3P | DOOSAN 60Hz 3P", "| Model | PrimePower", "| Standby | Power", "| Engine | Alternator", "| Dimension | &", "| Weight | Model", "| PrimePower | Standby Power", "| Engine | Alternator", "Dimension & Weight", "| KW | KVA", "| KW | KVA", "| DOOSAN | Longen", "| TAL | L*W*H(mm)", "| KG | L*W*H(mm)", "| KG | KW", "| KVA | KW", "| KVA | DOOSAN", "| LONGEN | TAL", "| L*W*H(mm) | KG", "| L*W*H(mm) | KG", ...LG_TAIL, ...LG_TAIL], "DOOSAN", ["Longen", "TAL"], { twin: 60 }),
    lg("trang 23–24 — MTU", 50, ["| MTU | MTU 50Hz 3P", "| Model | PrimePower", "| Standby | Power", "| Engine | Alternator", "| Dimension | &", "Weight", "| GENERATOR | KW", "| KVA | KW", "| KVA | MTU", "| Stamford | Leroy Somer", "| L*W*H(mm) | KG", "| L*W*H(mm) | KG", ...LG_TAIL], "MTU", ["Stamford", "Leroy Somer"]),
    lg("trang 23–24 — MTU", 60, ["MTU 60Hz 3P", "| Powered by MTU. | Model", "| PrimePower | Standby", "| Power | Engine", "| Alternator | Dimension", "| & | Weight", "| Vibration isolators between the engine , alternator and base. | KW", "| KVA | KW", "| KVA | MTU", "| Stamford | Leroy Somer", "| L*W*H(mm) | KG", "| L*W*H(mm) | KG", ...LG_TAIL], "MTU", ["Stamford", "Leroy Somer"]),
    lg("trang 25–26 — MITSUBISHI Made in China", 50, ["| GENERATOR | MITSUBISHI | 50Hz | 3P", "| Model | PrimePower", "| Standby | Power", "| MITSUBISH | Alternator", "Dimension", "| KW | KVA", "| KW | KVA", "| Made in China | Stamford", "| Leroy Somer | L*W*H(mm) | L*W*H(mm)", "| (open) | (silent)"], "MITSUBISH", ["Stamford", "Leroy Somer"], { weight: false }),
    lg("trang 25–26 — MITSUBISHI Made in Japan", 50, ["| MITSUBISHI | 50Hz | 3P", "| Model | PrimePower", "| Standby | Power", "| MITSUBISH | Alternator", "Dimension", "| KW | KVA", "| KW | KVA", "| Made in Japan | Stamford", "| Leroy Somer | L*W*H(mm) | L*W*H(mm)", "| (open) | (silent)"], "MITSUBISH", ["Stamford", "Leroy Somer"], { weight: false }),
    // The Yanmar / Kubota / FPT pages: engine "Model | Brand" in two columns; the PDF splits nearly every row (all left out, listed).
    { label: "trang 27–28 — YANMAR / KUBOTA / FPT", freq: 50, twin: 60, start: "| 50Hz 3P | 60Hz 3P", head: ["| 50Hz 3P | 60Hz 3P", "| Model | PrimePower", "| Standby | Power", "| Engine | Alternator", "| Dimension | & Weight", "| Model | PrimePower", "| Standby | Power", "| Engine | Alternator", "| Dimension | & Weight", "| KW | KVA", "| KW | KVA", "| Model | Brand", "| Stamford | L*W*H(mm)", "| KG | L*W*H(mm)", "| KG | KW", "| KVA | KW", "| KVA | Model", "| Brand | Stamford", "| L*W*H(mm) | KG", "| L*W*H(mm) | KG", ...LG_TAIL, ...LG_TAIL],
      header: `| Model | ${LG_POW.join(" | ")} | Engine Model | Engine Brand | Alternator Stamford | Dimension L*W*H(mm) (open) | Weight KG (open) | Dimension L*W*H(mm) (silent) | Weight KG (silent)`, shape: ["model", "num", "num", "num", "num", "code", "any", "code", "dims", "num", "any", "num"], power: [1, 2, 3, 4] },
    lg("trang 29–30 — VOLVO", 50, ["| VOLVO | 50Hz | 3P", "| VOLVO | 60Hz | 3P", "| Model | PrimePower", "| Standby | Power", "| Engine | Alternator", "| Dimension | &", "| Weight | Model", "| PrimePower | Standby", "| Power | Engine", "| Alternator | Dimension", "| & | Weight", "| KW | KVA", "| KW | KVA", "| VOLVO | Stamford", "| Leroy Somer | L*W*H(mm)", "| KG | L*W*H(mm)", "| KG | KW", "| KVA | KW", "| KVA | VOLVO", "| Stamford | Leroy Somer", "| L*W*H(mm) | KG", "| L*W*H(mm) | KG", ...LG_TAIL, ...LG_TAIL], "VOLVO", ["Stamford", "Leroy Somer"], { twin: 60 }),
    lg("trang 31–32 — LONGEN", 50, ["| GENERATOR | LONGEN 50Hz 3P", "| Model | PrimePower", "| Standby | Power", "| Engine | Alternator", "| Dimension | &", "Weight", "| Powered by LONGEN. | KW", "| KVA | KW", "| KVA | LONGEN | LONGEN", "| L*W*H(mm) | KG", "| L*W*H(mm) | KG", ...LG_TAIL], "LONGEN", ["LONGEN"], { end: "| 35 | 36" }),
  ],
}];

const cellsOf = (l) => String(l).trim().replace(/^\|/, "").split("|").map((c) => c.trim());

// Read one catalog file: { tables: [{ title, header, rows }], dropped: [{ section, line, why }] }.
export function readCatalog(spec, text, base) {
  const lines = text.split(/\r?\n/);
  const starts = spec.sections.map((s) => {
    let k = 0;
    const at = lines.findIndex((l) => l.trim() === s.start && ++k === (s.nth || 1));
    return at;
  });
  const tables = [], dropped = [], missing = [];
  spec.sections.forEach((s, si) => {
    const at = starts[si];
    if (at < 0 || s.head.some((h, j) => (lines[at + j] || "").trim() !== h)) { missing.push(s.label); return; }
    const next = starts.filter((x) => x > at).sort((a, b) => a - b)[0] ?? lines.length;
    const endAt = s.end ? lines.findIndex((l, i) => i > at && l.trim() === s.end) : -1;
    const stop = endAt > at ? Math.min(endAt, next) : next;
    const n = s.shape.length, halves = s.twin ? 2 : 1;
    const groups = s.twin ? [{ freq: s.freq, rows: [] }, { freq: s.twin, rows: [] }] : [{ freq: s.freq, rows: [] }];
    for (const raw of lines.slice(at + s.head.length, stop)) {
      const l = raw.trim();
      if (!l.startsWith("|")) { if (/\d/.test(l) && spec.model.test(l.split(/\s+/)[0] || "")) dropped.push({ section: s.label, line: l, why: "dòng không có ô" }); continue; }
      const cells = cellsOf(l);
      const hasModel = cells.some((c) => spec.model.test(c));
      if (!hasModel) { if (cells.some((c) => /\d/.test(c))) dropped.push({ section: s.label, line: l, why: "dòng không có model (mảnh dòng tách / chữ trang)" }); continue; }
      if (cells.length !== n * halves) { dropped.push({ section: s.label, line: l, why: `${cells.length} ô, tiêu đề ${n * halves} cột` }); continue; }
      for (let h = 0; h < halves; h++) {
        const part = cells.slice(h * n, (h + 1) * n);
        const bad = part.map((c, i) => (SHAPES[s.shape[i]](c, spec) ? -1 : i)).filter((i) => i >= 0);
        if (bad.length) { dropped.push({ section: s.label, line: l, why: `ô không đúng dạng cột: ${bad.map((i) => `${i + 1} "${part[i]}"`).join(", ")}` }); continue; }
        const figs = (s.power || []).map((i) => part[i]).filter((c) => NUM.test(c)).map(Number);
        if (!fits(part[0], figs)) { dropped.push({ section: s.label, line: l, why: `số trong model ${part[0]} không khớp công suất ${figs.join(" / ")}` }); continue; }
        groups[h].rows.push(`| ${part.join(" | ")}`);
      }
    }
    for (const g of groups) if (g.rows.length) tables.push({ title: `${base} — ${s.label} (${g.freq}Hz)`, header: [s.header], rows: g.rows });
  });
  return { tables, dropped, missing };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), opt = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
  const id = args[0], dir = opt("--text"), accessed = opt("--accessed"), logFile = opt("--log"), dry = args.includes("--dry");
  const specs = CATALOG_TEXT[id];
  if (!id || !specs || !dir || !/^\d{4}-\d\d-\d\d$/.test(accessed || "")) { console.error("node suppliers/catalog-text.mjs <id> --text <dir> --accessed <yyyy-mm-dd> [--log <file>] [--dry]"); process.exit(2); }
  const index = fs.readFileSync(path.join(dir, "_index.tsv"), "utf8").split(/\r?\n/).filter(Boolean).map((l) => l.split("\t"));
  const recFile = path.join(ROOT, "cn", `${id}.json`);
  const rec = JSON.parse(fs.readFileSync(recFile, "utf8"));
  const log = [];
  for (const spec of specs) {
    const row = index.find((r) => r[6] === spec.file);
    if (!row) { console.error(`${id}: không thấy ${spec.file} trong _index.tsv`); process.exit(1); }
    const url = row[0], text = fs.readFileSync(path.join(dir, `${spec.file}.txt`), "utf8"), base = `Catalog ${spec.file}`;
    const old = (rec.sources || []).filter((s) => s.n >= FIRST && s.url === url).map((s) => s.n);
    rec.sources = (rec.sources || []).filter((s) => !old.includes(s.n));
    rec.specTables = (rec.specTables || []).filter((t) => !old.includes(t.n));
    const have = rec.specTables.flatMap((t) => t.rows).map((r) => new Set(C.cellsOf(r).map((c) => C.keyOf(c.trim()))));
    const { tables, dropped, missing } = readCatalog(spec, text, base);
    if (missing.length) { console.error(`${id}: không thấy mục ${missing.join("; ")} (dấu nhận không khớp chữ)`); process.exit(1); }
    let onWeb = 0;
    for (const t of tables) {
      const keep = [];
      for (const r of t.rows) { if (known(r, have)) { onWeb++; dropped.push({ section: t.title, line: r, why: "đã có trên web (cùng model + mọi mã)" }); } else if (!keep.includes(r)) keep.push(r); else dropped.push({ section: t.title, line: r, why: "dòng lặp" }); }
      t.rows = keep;
    }
    const kept = tables.filter((t) => t.rows.length), total = kept.reduce((a, t) => a + t.rows.length, 0);
    const n = old[0] ?? Math.max(FIRST - 1, ...rec.sources.map((s) => s.n).filter((x) => x >= FIRST)) + 1;
    log.push({ id, file: spec.file, url, n, tables: kept.length, rows: total, onWeb, dropped });
    console.log(`${id} ${spec.file}: n ${n}, ${kept.length} bảng, ${total} dòng; bỏ ${dropped.length - onWeb}, đã có trên web ${onWeb}`);
    if (dry) continue;
    for (const o of old) fs.rmSync(path.join(ROOT, "sources", id, `${o}.md`), { force: true });
    if (!total) continue;
    fs.mkdirSync(path.join(ROOT, "sources", id), { recursive: true });
    const body = [`URL: ${url}`, `Accessed: ${accessed}`, `Via: catalog PDF trên trang NCC; pdftotext -table (xpdf); chỉ giữ dòng đủ ô đúng dạng cột (catalog-text.mjs)`, "", base,
      ...kept.flatMap((t) => ["", t.title, ...t.header, ...t.rows]), "", "--- Toàn bộ chữ của PDF ---", text].join("\n");
    fs.writeFileSync(path.join(ROOT, "sources", id, `${n}.md`), body, "utf8");
    rec.sources.push({ n, url, accessedAt: accessed, tier: "A", quote: [kept[0].rows[0]], file: `sources/${id}/${n}.md` });
    for (const t of kept) rec.specTables.push({ n, title: t.title, header: t.header, rows: t.rows });
  }
  if (logFile) fs.writeFileSync(logFile, JSON.stringify(log, null, 1));
  if (!dry) fs.writeFileSync(recFile, JSON.stringify(rec, null, 2) + "\n", "utf8");
}
