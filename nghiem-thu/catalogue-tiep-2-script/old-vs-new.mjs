// Bảng cũ n2001–2078 (một dòng chữ -layout, ô cách bằng dấu cách) ↔ dòng mới đọc bằng catalog-text (-table):
// bảng cũ "chứa trọn" khi có một dòng mới cùng model + động cơ + đầu phát + tần số mà MỌI ô cũ bằng ô chữ -table
// (16 ô; SYM 12 ô) của đúng dòng đó. In TSV: n, model, kết quả, dòng mới / lý do.
// node old-vs-new.mjs <cn saonon.json gốc> <log catalog-text> <chữ -table>
import fs from "node:fs";
const [cnF, logF, txtF] = process.argv.slice(2);
const S = JSON.parse(fs.readFileSync(cnF, "utf8"));
const log = JSON.parse(fs.readFileSync(logF, "utf8")).find((x) => x.file === "20231220145229031");
const lines = fs.readFileSync(txtF, "utf8").split("\n").map((l) => l.trim()).filter((l) => l.startsWith("|"));
const raw = []; // every row-shaped piece of a -table line: 16 cells, or 12 (SYM), or the two halves of a 28-cell line
for (const l of lines) {
  const c = l.split("|").slice(1).map((x) => x.trim()); if (c.at(-1) === "") c.pop();
  if (c.length === 16 || c.length === 12) raw.push(c);
  if (c.length === 28) raw.push(c.slice(0, 16), c.slice(16));
  if (c.length === 17 || c.length === 18) raw.push(c.slice(c.length - 16));
}
const kept = new Set(); // rows the reader kept are the ones whose cells are in a new table; rebuild their raw cells
const KEEP16 = [0, 1, 2, 3, 4, 10, 15, 5, 6, 7, 8, 9, 11, 12, 13], KEEP12 = [0, 1, 2, 3, 4, 6, 11, 5, 7, 8, 9];
const dropped = new Set(log.dropped.map((d) => d.line));
const keptRaw = raw.filter((c) => !dropped.has(`| ${c.join(" | ")}`));
const out = [];
for (const t of S.specTables.filter((t) => t.n >= 2001 && t.n <= 2078)) {
  const tok0 = t.rows[0].trim().split(/\s+/), mi = tok0.findIndex((x) => /^S\d+[A-Z]+\d?[A-Z]*$/.test(x));
  const tok = mi > 0 && tok0.length - mi === 16 ? tok0.slice(mi) : tok0; // page text in front of the row (n2030–2034)
  const model = tok[0];
  const sameOf = (tk) => keptRaw.filter((c) => c.length === tk.length && c.every((x, i) => x === tk[i]));
  let same = sameOf(tok);
  // a 28-cell old row (SSM + SYM line) gave a record for the model of its title only: that half must be read
  const tm = (t.title.match(/^\S+ (\S+)/) || [])[1];
  if (tok.length === 28) { const h = tok[0] === tm ? tok.slice(0, 16) : tok.slice(16); same = h[0] === tm ? sameOf(h) : []; }
  const byModel = keptRaw.filter((c) => c[0] === model);
  let res, why;
  if (same.length === 1) { res = "chứa trọn"; const s0 = same[0]; why = `| ${(s0.length === 16 ? KEEP16 : KEEP12).map((i) => s0[i]).join(" | ")}`; }
  else if (same.length > 1) { res = "nhiều dòng"; why = String(same.length); }
  else if (byModel.length) { res = "khác số"; why = byModel.map((c) => c.map((x, i) => (x === tok[i] ? null : `ô ${i + 1}: "${tok[i] ?? ""}" ↔ "${x}"`)).filter(Boolean).join("; ")).join(" || "); }
  else { res = "không đọc được"; why = (log.dropped.find((d) => d.line.includes(`| ${model} |`) || d.line.includes(`| ${model} `)) || {}).why || "không có dòng"; }
  out.push([t.n, model, res, why].join("\t"));
}
console.log(out.join("\n"));
