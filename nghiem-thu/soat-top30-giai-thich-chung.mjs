// Giải thích MỌI dòng đổi của top30-so.tsv. node top30-expl.mjs <tsv> <cây main> <cây PR> <NCC,NCC,...> <out.txt>
import fs from "node:fs"; import { loadSide } from "./spec-diff.mjs";
const [tsv, mainDir, prDir, nccs, out] = process.argv.slice(2); const NC = new Set(nccs.split(","));
const N = (s) => String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
const E = new Set(), A = new Set(), G = new Set();
for (const dir of [mainDir, prDir]) { const side = loadSide(dir); for (const s of side.S) if (NC.has(s.id)) for (const r of side.C.fromSupplier(s)) { if (r.kind === "engine") { E.add(N(r.model)); if (r.other) A.add(N(r.other)); } else { A.add(N(r.model)); if (r.other) E.add(N(r.other)); } G.add(N(r.genset)); } }
const rows = fs.readFileSync(tsv, "utf8").split("\n").slice(1).filter(Boolean).map((l) => l.split("\t"));
const nccLuot = new Set(rows.filter((r) => NC.has((r[2] || "").split("|")[0]) && /VÀO|THÊM|ĐỔI ĐIỂM|ALL: ĐIỂM|bị LOẠI|BỚT|RA top/.test(r[1])).map((r) => r[0]));
const engLuot = new Set(rows.filter((r) => { const p = (r[2] || "").split("|"); return (E.has(N(p[1])) || A.has(N(p[2]))) && /VÀO|THÊM|ĐỔI ĐIỂM|ALL: ĐIỂM|bị LOẠI|BỚT|RA top/.test(r[1]); }).map((r) => r[0]));
const res = {}, unex = [], bump = (k) => (res[k] = (res[k] || 0) + 1); const byKind = {};
for (const r of rows) {
  const [luot, kind, key] = r; if (!key) continue; const p = key.split("|"); const ncc = p[0], eng = N(p[1]), alt = N(p[2]);
  let why;
  if (NC.has(ncc)) why = "dòng của NCC trong PR";
  else if (E.has(eng) || A.has(alt)) why = "động cơ / đầu phát có trong bản ghi NCC của PR (số của tờ vào phiếu chung)";
  else if (/ĐỔI HẠNG|bị đẩy|chọn lại|ĐỔI ĐIỂM|RA top|VÀO top/.test(kind) && (nccLuot.has(luot) || engLuot.has(luot))) why = "đổi hạng / bị đẩy / chọn lại vì lượt có dòng NCC / động cơ của PR đổi";
  else { why = "CHƯA GIẢI THÍCH"; unex.push(r.join("\t")); }
  bump(why); const kk = kind.replace(/:.*/, ""); byKind[kk + " :: " + why] = (byKind[kk + " :: " + why] || 0) + 1;
}
fs.writeFileSync(out, "CHƯA GIẢI THÍCH (" + unex.length + "):\n" + unex.join("\n") + "\n");
console.log(res); console.log(Object.entries(byKind).sort().map(([k, v]) => `${String(v).padStart(7)}  ${k}`).join("\n")); console.log("chưa giải thích", unex.length); console.log(unex.slice(0, 10).join("\n"));
