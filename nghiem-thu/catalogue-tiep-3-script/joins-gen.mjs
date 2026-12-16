// Sinh danh sách ứng viên ghép dòng tách cho tờ saonon 2019 (catalogue-tiep-3 a): mỗi dòng bị bỏ mở bằng model, ghép với 1–3 dòng ngay dưới
// tới khi tổng số ô là bội 16 và mọi khối 16 ô qua dạng nới ("/" "—" ở ô số / kích thước). In JSON để soát tay rồi chép vào catalog-text.mjs.
// node joins-gen.mjs <wt> <thư mục chữ saonon>
import fs from "node:fs";
const [WT, D] = process.argv.slice(2);
await import(`${WT}/web/conversions.js`); await import(`${WT}/web/catalog.js`);
const { CATALOG_TEXT, readCatalog } = await import(`${WT}/suppliers/catalog-text.mjs`);
const cellsOf = (l) => String(l).trim().replace(/^\|/, "").split("|").map((c) => c.trim());
const NA = /^(N\/A|NA|\/|-|—)$/;
const MODEL = /^S\d+[A-Z]+\d?[A-Z]*$/;
const SH = ["model", "model", "num", "num", "num", "num", "num", "dims", "dims", "num", "num", "num", "code", "num", "num", "code"];
const ok = { model: (c) => MODEL.test(c), num: (c) => /^\d+(\.\d+)?$/.test(c) || NA.test(c), dims: (c) => /^\d{3,5}\s*[*xX×]\s*\d{3,5}\s*[*xX×]\s*\d{3,5}$/.test(c) || NA.test(c), code: (c) => /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z0-9.\-/() ]{3,}$/.test(c) };
const out = [];
for (const spec of CATALOG_TEXT.saonon.filter((s) => s.file !== "20231220145229031")) {
  const text = fs.readFileSync(`${D}/${spec.file}.txt`, "utf8"), lines = text.split(/\r?\n/).map((l) => l.trim());
  const { tables, dropped } = readCatalog(spec, text, "x");
  const read = new Set(tables.flatMap((t) => t.rows).map((r) => { const c = cellsOf(r); return `${c[0]}|${c[5]}`; })); // keep order: model, …, engine at 5
  const dl = new Set(dropped.map((d) => d.line));
  const used = new Set();
  lines.forEach((l, i) => {
    if (used.has(i) || !dl.has(l) || !MODEL.test(cellsOf(l)[0])) return;
    for (let k = 1; k <= 3; k++) {
      const ls = lines.slice(i, i + k + 1);
      if (ls.some((x) => !x.startsWith("|"))) break;
      const cells = ls.flatMap(cellsOf);
      if (cells.length % 16) continue;
      const chunks = []; for (let j = 0; j < cells.length; j += 16) chunks.push(cells.slice(j, j + 16));
      if (!chunks.every((c) => c.every((x, q) => ok[SH[q]](x)))) continue;
      for (let j = 0; j <= k; j++) used.add(i + j);
      out.push({ file: spec.file, at: i + 1, lines: ls, rows: chunks.map((c) => ({ row: `| ${c.join(" | ")}`, dup: read.has(`${c[0]}|${c[12]}`) })) });
      return;
    }
    out.push({ file: spec.file, at: i + 1, lines: [l], rows: [], none: true });
  });
}
console.log(JSON.stringify(out, null, 1));
