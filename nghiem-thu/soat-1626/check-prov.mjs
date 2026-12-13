import fs from "node:fs";
const SC = "/tmp/claude-0/s/571872746876/scratchpad", T = `${SC}/wt-txt/pdf-dot-1b/text`;
const cn = (id) => JSON.parse(fs.readFileSync(`${SC}/wt-pr/suppliers/cn/${id}.json`, "utf8"));
const MARK = "\n--- Toàn bộ chữ của PDF ---\n";
let bad = 0, n = 0;
for (const id of ["penlucky", "long-gen", "uleengen", "mecca-power"]) {
  const j = cn(id);
  const idx = fs.readFileSync(`${T}/${id}/_index.tsv`, "utf8").split(/\r?\n/).filter(Boolean).map((l) => l.split("\t"));
  for (const s of j.sources.filter((s) => s.n >= 1001 && (id !== "penlucky" || s.n >= 5001))) {
    const md = fs.readFileSync(`${SC}/wt-pr/suppliers/${s.file}`, "utf8");
    const row = idx.find((r) => r[0] === s.url) || idx.find((r) => r[0] === (s.from));
    if (!row) { console.log("không có URL trong _index:", id, s.n, s.url); bad++; continue; }
    const txt = fs.readFileSync(`${T}/${id}/${row[6]}.txt`, "utf8");
    // phần chữ lưu: sau dấu, hoặc cả tệp (tờ)
    const stored = md.includes(MARK) ? md.split(MARK)[1] : md;
    const ok = stored.includes(txt.trim().slice(0, 4000)) && stored.trim().endsWith(txt.trim().slice(-2000));
    // quote có trong md
    const q = (s.quote || []).every((x) => md.includes(x));
    n++; if (!ok || !q) { bad++; console.log("LỆCH", id, s.n, row[6], "chữ khớp:", ok, "quote có trong tệp:", q); }
    // tệp nguồn có URL / Accessed
    if (!md.startsWith(`URL: ${s.url}`) && !md.includes(`URL: ${s.url}`)) console.log("URL đầu tệp khác:", id, s.n);
    if (!md.includes(`Accessed: ${s.accessedAt}`)) console.log("Accessed khác:", id, s.n, s.accessedAt);
    console.log(" ", id, s.n, row[6], "mã băm PDF", row[3].slice(0, 12), "ngày", s.accessedAt, ok && q ? "OK" : "!!");
  }
}
console.log("nguồn kiểm:", n, "lệch:", bad);
