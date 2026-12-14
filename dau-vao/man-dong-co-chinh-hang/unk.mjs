// Model chưa rõ hãng mà NCC vai engine_maker được tính là "số của hãng": liệt kê nguồn (n, tên bảng, URL) của NCC đó cho model.
import fs from "node:fs"; import path from "node:path";
const [ROOT, NEW] = process.argv.slice(2);
const d = JSON.parse(fs.readFileSync(NEW, "utf8"));
const eng = new Map(d.engines.map((e) => [e.key, e]));
const recs = {};
const rec = (id) => (recs[id] ||= JSON.parse(fs.readFileSync(path.join(ROOT, "suppliers", "cn", `${id}.json`), "utf8")));
for (const doc of d.docs) {
  if (!doc.makers || String(doc.make || "").trim()) continue;
  for (const m of doc.makers) {
    const r = rec(m), ns = [...new Set((eng.get(doc.key)?.uses || []).filter((u) => u.supplierId === m).map((u) => u.n))];
    const srcs = ns.map((n) => { const t = (r.specTables || []).find((x) => x.n === n); const s = (r.sources || []).find((x) => x.n === n); return `n${n} «${t?.title || ""}» ${s?.url || t?.url || ""}`; });
    console.log([m, doc.key, doc.model, srcs.join(" ; ")].join("\t"));
  }
}
