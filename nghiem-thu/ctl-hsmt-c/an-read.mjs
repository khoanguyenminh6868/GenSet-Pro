// Kiểm chéo bộ đọc yêu cầu (ctl-req.mjs) trên MỌI dòng BĐK của Phân tích (ctlrows.json của ../ctl-hsmt-de-xuat/scan.mjs).
//   node an-read.mjs <repo> <ctlrows.json> <out.tsv> [<out-chu.tsv>]
// Mỗi dòng: tách vế (splitClauses trên `req` của Phân tích), mỗi vế → id bảo vệ / loại số / chung / không đọc. out.tsv KHÔNG chép chữ
// HSMT (TBMT, nhãn mục, loại, kết quả từng vế); out-chu.tsv (tuỳ chọn, ngoài repo) có thêm chữ vế để soát tay.
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [repo, rowsFile, outTsv, outText] = process.argv.slice(2);
const R = await import(pathToFileURL(path.join(repo, "suppliers", "ctl-req.mjs")).href);
const rows = JSON.parse(fs.readFileSync(rowsFile, "utf8"));
const out = [["tbmt", "sua_chua", "muc", "loai", "so_ve", "doc_duoc", "ket_qua"].join("\t")], txt = [];
const cnt = { rows: 0, clauses: 0, prot: 0, spec: 0, gen: 0, none: 0, rowsAll: 0, rowsSome: 0 }, byId = new Map(), byKind = new Map(), pk = new Set(), pkAny = new Set();
for (const r of rows) {
  const { parts } = R.splitClauses(r.req || "");
  if (!parts.length) continue;
  cnt.rows++;
  const res = parts.map((p) => {
    const g = R.genericClause(p); if (g) { cnt.gen++; return `CHUNG(${g.level})`; }
    const pc = R.protClause(p); if (pc) { cnt.prot++; for (const id of pc.ids) byId.set(id, (byId.get(id) || 0) + 1); return pc.ids.join("+") + (pc.level ? `@${pc.level}` : ""); }
    const sc = R.specClause(p); if (sc) { cnt.spec++; byKind.set(sc.kind, (byKind.get(sc.kind) || 0) + 1); return `${sc.kind}:${JSON.stringify(sc.need ?? "")}${sc.io ? "/" + sc.io : ""}`; }
    cnt.none++; return "?";
  });
  cnt.clauses += parts.length;
  const ok = res.filter((x) => x !== "?").length;
  if (ok === parts.length) cnt.rowsAll++; if (ok) { cnt.rowsSome++; pkAny.add(r.id); }
  if (ok === parts.length && !r.repair) pk.add(r.id);
  out.push([r.id, r.repair ? "có" : "", String(r.item || "").replace(/\s+/g, " ").slice(0, 80), (r.cats || []).join(","), parts.length, ok, res.join(" | ")].join("\t"));
  if (outText) parts.forEach((p, i) => res[i] !== "?" && txt.push([r.id, res[i], p.replace(/\s+/g, " ")].join("\t")));
}
fs.writeFileSync(outTsv, out.join("\n") + "\n");
if (outText) fs.writeFileSync(outText, txt.join("\n") + "\n");
console.log(JSON.stringify({ ...cnt, goiMoiVeDocDuoc_muaMoi: pk.size, goiCoVeDocDuoc: pkAny.size, ids: Object.fromEntries([...byId].sort((a, b) => b[1] - a[1])), kinds: Object.fromEntries(byKind) }));
