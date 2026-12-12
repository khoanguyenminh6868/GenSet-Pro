// Tổng hợp kết quả khảo sát: node khao-sat/tong-hop.mjs [thư mục ket-qua] > bảng.tsv ; ghi thêm <thư mục>/../tong-hop.json
// Mỗi NCC một dòng. "Ô bù được (ước)" = Σ trường (số model THIẾU trường đó) × tỉ lệ model với tới được, trên các trường
// mà tờ mẫu (PDF) hoặc ≥ 30 % trang sản phẩm có ghi. Là ƯỚC LƯỢNG để xếp thứ tự, không phải số đọc được.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DIR = path.resolve(process.argv[2] || path.join(HERE, "ket-qua"));
const FIELDS = JSON.parse(fs.readFileSync(path.join(HERE, "..", "suppliers", "spec-fields.json"), "utf8")).parts.genset.filter((f) => f.req && f.id !== "model").map((f) => f.id);
const COVER = JSON.parse(fs.readFileSync(path.join(HERE, "do-phu-ncc.json"), "utf8"));
const norm = (s) => String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
const rs = fs.readdirSync(DIR).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(fs.readFileSync(path.join(DIR, f), "utf8")));
const dec = (s) => { try { return decodeURIComponent(s); } catch { return s; } };
const MB = (b) => Math.round((b / 1048576) * 10) / 10;
const rows = [];
for (const r of rs) {
  if (r.error || !r.done) { rows.push({ id: r.id, error: r.error || "chưa xong" }); continue; }
  const kinds = {}; for (const p of r.pdf) kinds[p.kind] = (kinds[p.kind] || 0) + 1;
  const sized = r.pdf.filter((p) => p.size), avg = sized.length ? sized.reduce((a, p) => a + p.size, 0) / sized.length : 0;
  const okS = r.samples.filter((s) => !s.err), ocrS = okS.filter((s) => s.ocr).length;
  const pdfFields = new Set(okS.flatMap((s) => s.fields || []));
  const pp = r.productPages || 0, webFields = new Set(Object.entries(r.productFieldPages || {}).filter(([, n]) => pp && n / pp >= 0.3).map(([f]) => f));
  const M = r.models || 0, have = r.have || {};
  const useful = (k) => ["to-may", "catalogue", "khac"].includes(k);
  const sheets = r.pdf.filter((p) => useful(p.kind)).length;
  // Loại PDF "là tờ một tổ máy" theo MẪU đã đọc (≤ 8 trang, ≤ 1 model của mình, ≤ 4 mức kVA): mọi PDF cùng loại tên
  // (to-may / khac) của NCC đó tính là tờ (voltgent: tên tệp là mã băm nên loại theo tên ra "khac").
  const single = (s) => s.pages <= 8 && (s.ourModels || 0) <= 1 && (s.kvaValues || 0) <= 4 && (s.fields || []).length >= 5;
  const sheetKinds = new Set(okS.filter(single).map((s) => s.kind));
  const sheetLike = r.pdf.filter((p) => sheetKinds.has(p.kind) && !p.err).length;
  const reachPdf = M ? Math.min(1, (sheetLike + Math.max(0, ...okS.filter((s) => !single(s)).map((s) => s.ourModels || 0))) / M) : 0;
  // Mã trong tên tệp PDF mà dữ liệu mình chưa có (ước model / dòng máy chưa cào).
  const keys = new Set((COVER.suppliers[r.id]?.keys || []).map(norm));
  const pdfNew = [...new Set(r.pdf.filter((p) => sheetKinds.has(p.kind) || p.kind === "to-may").map((p) => norm(dec(p.url.split("/").pop()).replace(/\.pdf.*$/i, "").split(/[-_\s]/)[0])))].filter((k) => k.length >= 4 && /[A-Z]/.test(k) && /\d/.test(k) && !/^\d/.test(k) && !keys.has(k));
  const reachWeb = M ? Math.min(1, (r.ourModelsOnWeb || 0) / M) : 0;
  const cells = {}; let total = 0;
  for (const f of FIELDS) {
    const miss = Math.max(0, M - (have[f] || 0));
    const c = Math.round(Math.max(pdfFields.has(f) ? miss * reachPdf : 0, webFields.has(f) ? miss * reachWeb : 0));
    if (c) { cells[f] = c; total += c; }
  }
  const lacking = FIELDS.filter((f) => (have[f] || 0) < M * 0.5);
  rows.push({
    id: r.id, models: M, sites: r.sites.join(" "), fetched: r.perSite.reduce((a, s) => a + s.fetched, 0), left: r.perSite.map((s) => (s.left ? `${s.left} (${s.why || "dừng"})` : s.why || "")).filter(Boolean).join("; "),
    minutes: r.minutes, productPages: pp, matched: r.productPagesMatched, unmatched: pp - (r.productPagesMatched || 0), ourModelsOnWeb: r.ourModelsOnWeb, webNew: r.webNewCodes ?? null, webNewEx: (r.webNewExamples || []).slice(0, 6), notOnWeb: Math.max(0, M - (r.ourModelsOnWeb || 0)),
    pdf: r.pdf.length, kinds, sheetLike, pdfNew: pdfNew.length, pdfNewEx: pdfNew.slice(0, 6), noExt: r.pdf.filter((p) => p.noExt).length, fromSitemap: r.pdf.filter((p) => p.from === "sitemap").length, sheets,
    sizeMB: MB(r.pdf.reduce((a, p) => a + (p.size || avg), 0)), sizeKnown: sized.length,
    samples: okS.length, sampleErr: r.samples.length - okS.length, textLayer: okS.length - ocrS, ocr: ocrS, ocrSheetsEst: okS.length ? Math.round((sheets * ocrS) / okS.length) : null,
    pdfFields: [...pdfFields].filter((f) => f !== "model"), webFields: [...webFields], lacking,
    sigs: [...new Set(okS.map((s) => s.layout?.sig).filter(Boolean))], producers: [...new Set(okS.map((s) => s.producer || s.creator).filter(Boolean))],
    pagesPerSheet: okS.map((s) => s.pages), modelsPerSample: okS.map((s) => s.ourModels),
    refusals: r.refusals.map((x) => x.why).join(", "), robots: r.perSite.map((s) => s.robots).join(" "), robotsBlocks: r.perSite.some((s) => s.robotsBlocksAll), robotsSkipped: r.robotsSkipped,
    status: Object.entries(r.status || {}).map(([k, v]) => `${k}:${v}`).join(" "), cells, total, note: r.note || "",
  });
}
rows.sort((a, b) => (b.total || 0) - (a.total || 0));
fs.writeFileSync(path.join(DIR, "..", "tong-hop.json"), JSON.stringify(rows, null, 1) + "\n");
const cols = ["id", "models", "total", "sites", "fetched", "left", "minutes", "productPages", "matched", "unmatched", "ourModelsOnWeb", "webNew", "webNewEx", "notOnWeb", "pdf", "kinds", "sheetLike", "pdfNew", "pdfNewEx", "noExt", "fromSitemap", "sizeMB", "sizeKnown", "samples", "sampleErr", "textLayer", "ocr", "ocrSheetsEst", "pagesPerSheet", "modelsPerSample", "pdfFields", "webFields", "lacking", "sigs", "producers", "cells", "refusals", "robots", "robotsSkipped", "status", "note", "error"];
const cell = (v) => (v == null ? "" : Array.isArray(v) ? v.join(",") : typeof v === "object" ? Object.entries(v).map(([k, x]) => `${k}:${x}`).join(" ") : String(v).replace(/\t|\n/g, " "));
process.stdout.write(cols.join("\t") + "\n" + rows.map((r) => cols.map((c) => cell(r[c])).join("\t")).join("\n") + "\n");
