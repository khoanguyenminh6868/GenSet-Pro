// node srcline.mjs <repo> <stdDir> <d.tsv> <out.tsv>: mỗi mục THEM / DOI của d.tsv → item đầy đủ ở stdDir + dòng nguồn (cn bảng/row) + có trong sources/<id>/<n>.md không.
import fs from "node:fs"; import path from "node:path";
const [repo, stdDir, dtsv, out] = process.argv.slice(2);
const cn = new Map();
const sup = (id) => { if (!cn.has(id)) { const f = path.join(repo, "suppliers", "cn", `${id}.json`); cn.set(id, fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : null); } return cn.get(id); };
const srcText = new Map();
const md = (id, n) => { const k = `${id}/${n}`; if (!srcText.has(k)) { const f = path.join(repo, "suppliers", "sources", id, `${n}.md`); srcText.set(k, fs.existsSync(f) ? fs.readFileSync(f, "utf8") : null); } return srcText.get(k); };
const sq = (s) => String(s || "").replace(/\s+/g, " ").trim();
const docs = new Map();
for (const f of fs.readdirSync(stdDir)) { const j = JSON.parse(fs.readFileSync(path.join(stdDir, f), "utf8")); docs.set(j.id, j); }
const lines = fs.readFileSync(dtsv, "utf8").trim().split("\n").slice(1).map((l) => l.split("\t"));
const rows = [["doc", "truong", "loai", "gia_tri", "unit", "raw", "maker", "ids", "src", "tieu_de_bang", "dong_nguon", "co_trong_md", "raw_trong_dong"].join("\t")];
const cl = (s) => String(s ?? "").replace(/[\t\n\r]+/g, " ");
for (const [doc, field, kind, v] of lines) {
  if (kind !== "THEM" && kind !== "DOI") continue;
  const d = docs.get(doc);
  for (const it of (d?.fields?.[field] || []).filter((i) => JSON.stringify(i.value) === v)) {
    if (!it.maker && kind === "DOI" && !(it.ids || []).length) continue;
    const s = it.src || {}, S = sup(s.supplierId), t = S?.specTables?.[s.table];
    let line = "", title = t?.title || "";
    if (t && s.row != null) line = t.rows[s.row];
    else if (t) line = (t.rows || []).find((r) => sq(r).includes(sq(it.raw))) || "";
    const m = md(s.supplierId, s.n);
    const inMd = line ? (m ? (m.includes(line) ? "y" : sq(m).includes(sq(line.replace(/^\|\s*/, ""))) ? "y~" : "KHONG") : "no-md") : "";
    rows.push([doc, field, kind, cl(v), it.unit || "", cl(it.raw), !!it.maker, (it.ids || []).join(","), `${s.supplierId}/${s.n}/t${s.table}/r${s.row}`, cl(title), cl(line), inMd, line ? (sq(line).includes(sq(it.raw)) ? "y" : "KHONG") : ""].join("\t"));
  }
}
fs.writeFileSync(out, rows.join("\n") + "\n");
console.log(rows.length - 1);
