// node mktsv.mjs <logs dir> <lees drop urls> <out.tsv> — mỗi link một dòng: ncc, ket_qua, ly_do, url, chi_tiet (từ log sheet-datasheets lượt 1)
import fs from "node:fs";
import path from "node:path";
const [, , dir, dropFile, out] = process.argv;
const drop = new Set(fs.readFileSync(dropFile, "utf8").split("\n").filter(Boolean));
const rows = [["ncc", "ket_qua", "ly_do", "url", "chi_tiet"]];
const cnt = {};
for (const f of fs.readdirSync(dir).filter((f) => f.endsWith("-log1.json")).sort()) {
  const id = f.replace(/-log1\.json$/, ""), l = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
  const add = (kq, why, x) => { const c = String(x).split("\t"); const u = c.find((v) => /^https?:/.test(v)) || ""; rows.push([id, kq, why, u, c.filter((v) => v !== u).join(" | ")]); cnt[`${id}\t${kq}\t${why}`] = (cnt[`${id}\t${kq}\t${why}`] || 0) + 1; };
  for (const [k, v] of Object.entries(l.taken || {})) for (const x of v) {
    const u = x.split("\t")[1];
    if (id === "lees-power" && drop.has(u)) add("khong-nap", "da-co-bang-to-cu-cung-to-may-dong-co", x); else add("nap", k, x);
  }
  for (const k of ["ambiguous", "noSheet", "wrongName", "sameSet", "notOnWeb", "webDiff", "sameFile", "failed", "sameText", "readDiff"]) for (const x of l[k] || []) add(k === "sameFile" || k === "sameText" ? "trung" : "khong-nap", k, x);
}
fs.writeFileSync(out, rows.map((r) => r.join("\t")).join("\n") + "\n");
for (const [k, v] of Object.entries(cnt)) console.log(`${k}\t${v}`);
