// Catalogue PDFs of many sets / alternators on the CATALOG_FORMATS list of web/catalog.js (pdf-edge, Khoa duyệt 13/12/2026):
//   node suppliers/pdf-catalog.mjs <id> <folder of the PDFs>
// The PDFs are downloaded by hand (curl, not from here) and never committed. Each is read with xpdf `pdftotext -table`, saved whole as
// sources/<id>/<n>.md (the raw layout, the runs of spaces are the columns: pdfText would cut a row in several "|" lines) and the
// table lines of the pages listed here go, word for word with their leading spaces, to datasheets/<id>.json; then merge-specs.mjs <id>.
// A page's table runs from the line `from` to the line `to` (excluded), on the lines that match `row` or `keep`.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const ELCOS = "https://www.elcospowergenerators.com/download/", HZ = /50 HZ +60 HZ +50 HZ +60 HZ/, SET = /^\s*(?:GE|GMV)\.[A-Z0-9]+\.[\d/\\]+\.(?:SS|TLC|BF)\s/;
const PSL = /^\s*\d{3,4}[A-Z]{3}\d{4,5}j?\s/, RISE = /NEMA\s+B.*NEMA\s+F.*NEMA\s+H.*NEMA\s+F.*NEMA\s+H/;
const CATALOGS = {
  elcos: [
    { n: 1001, url: ELCOS + "SS-ELCOS-EN.pdf", tables: [8, 9, 10, 11, 12, 13, 14].map((page) => ({ page, head: HZ, row: SET, title: (l) => `GE.SS ${l.find((x) => /Power Generators/.test(x)).trim().replace(/\s+/g, " ")}` })) },
    { n: 1002, url: ELCOS + "GMV-ELCOS-EN.pdf", tables: [{ page: 5, head: HZ, row: SET, title: () => "GMV.BF Power range 800-3000 kVA, 50 / 60 Hz" }] },
    { n: 1003, url: ELCOS + "TLC-ELCOS-EN.pdf", tables: [{ page: 7, head: HZ, row: SET, to: /^\s*GDC\s*$/, title: () => "GE.TLC Power Generators 10 - 60 kVA" }] },
    { n: 1004, url: ELCOS + "ECHO-ELCOS-EN.pdf", tables: [
      { page: 2, head: /KVA +KW +KVA +KW/, row: /^\s*(?:GE i?ECHO \d{3}|Gasoline)/, to: /^\s*Diesel - Diesel/, title: () => "GE.ECHO Gasoline - Benzina 3 - 13 kVA" },
      { page: 2, head: /KVA +KW +KVA +KW/, row: /^\s*(?:GE i?ECHO \d{3}|Diesel)/, from: /^\s*Diesel - Diesel/, title: () => "GE.ECHO Diesel 3 - 13 kVA" }] },
  ],
  // One voltage per base model: the pages that repeat the models of pages 6 / 7 at 208, 220, 200, 190 V… are not read (the kW would
  // be another voltage's), nor page 18's second table (the same models as 400Y/231).
  "marathon-generators": [
    { n: 1001, url: "https://literature.marathonelectric.com/wp-content/uploads/woocommerce_uploads/2025/12/MG-CT24015E-R23-SB0073E-Marathon-Generator-Rating-Guide-60Hz-1imori.pdf", skip: [63], // sales contacts (names, e-mails): not stored
      tables: [[5, "Harsh Duty 240Y or 480Y Volts"], [6, "240Y or 480Y Volts, shunt"], [7, "240Y or 480Y Volts, PMG"], [18, "380Y/219 Volts", /400Y\/231/], [19, "600Y/346 Volts"],
        [22, "4160Y/2402 Volts"], [23, "2400Y/1386 Volts", /3300Y\/1905/], [23, "3300Y/1905 Volts", null, /3300Y\/1905/], [24, "6300Y/3637 Volts"], [34, "1200 RPM 6-Pole 480Y Volts", /600Y\/346/], [34, "1200 RPM 6-Pole 600Y/346 Volts", null, /600Y\/346/]]
        .map(([page, what, to, from]) => ({ page, head: RISE, row: PSL, to, from, title: () => `Marathon 60 Hz ${what}` })) },
  ],
};

const [id, dir] = process.argv.slice(2);
if (!CATALOGS[id] || !dir) { console.error("usage: pdf-catalog.mjs <" + Object.keys(CATALOGS).join(" | ") + "> <thư mục PDF>"); process.exit(2); }
const outFile = path.join(ROOT, "datasheets", `${id}.json`), src = path.join(ROOT, "sources", id), mine = new Set(CATALOGS[id].map((c) => c.n));
const out = (fs.existsSync(outFile) ? JSON.parse(fs.readFileSync(outFile, "utf8")) : []).filter((t) => !mine.has(t.n));
fs.mkdirSync(src, { recursive: true });
for (const c of CATALOGS[id]) {
  const pdf = path.join(dir, c.url.split("/").pop());
  const text = execFileSync("pdftotext", ["-table", "-enc", "UTF-8", pdf, "-"], { maxBuffer: 64 << 20 }).toString("utf8").replace(/\r/g, "");
  const pages = text.split("\f");
  fs.writeFileSync(path.join(src, `${c.n}.md`), `URL: ${c.url}\nAccessed: ${fs.statSync(pdf).mtime.toISOString().slice(0, 10)}\n\n${pages.filter((p, i) => !(c.skip || []).includes(i + 1)).map((p) => p.split("\n").map((l) => l.trimEnd()).filter(Boolean).join("\n")).join("\n\n")}\n`, "utf8");
  for (const t of c.tables) {
    const lines = pages[t.page - 1].split("\n").map((l) => l.trimEnd()).filter(Boolean);
    let a = t.from ? lines.findIndex((l) => t.from.test(l)) : 0, b = t.to ? lines.findIndex((l, i) => i > a && t.to.test(l)) : -1;
    if (a < 0 || (t.to && b < 0)) throw new Error(`${id} ${c.n} trang ${t.page}: không thấy mốc của bảng`);
    const part = lines.slice(a, b < 0 ? undefined : b), head = part.find((l) => t.head.test(l)) || lines.find((l) => t.head.test(l)), rows = part.filter((l) => t.row.test(l));
    if (!head || !rows.length) throw new Error(`${id} ${c.n} trang ${t.page}: không thấy tiêu đề / dòng`);
    out.push({ n: c.n, url: c.url, title: t.title(lines), from: c.url, header: [head], rows });
    console.log(c.n, t.page, t.title(lines), rows.length);
  }
}
fs.writeFileSync(outFile, JSON.stringify(out, null, 1) + "\n", "utf8");
