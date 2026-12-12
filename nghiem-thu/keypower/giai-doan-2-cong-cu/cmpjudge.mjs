// So judge trước ↔ sau --rejudge: node cmpjudge.mjs <thư mục trước> <thư mục sau>
import fs from "node:fs";
import path from "node:path";
const [a, b] = process.argv.slice(2);
const files = fs.readdirSync(b).filter((f) => /^p\d+\.json$/.test(f));
const out = { sheets: 0, sameJson: 0, rejectChange: [], keepChange: [], otherKeys: {} };
for (const f of files) {
  const A = JSON.parse(fs.readFileSync(path.join(a, f), "utf8")), B = JSON.parse(fs.readFileSync(path.join(b, f), "utf8"));
  out.sheets++;
  // ngoài judge phải giữ nguyên
  const strip = (r) => JSON.stringify({ ...r, judge: undefined });
  if (strip(A) !== strip(B)) out.otherKeys[f] = "NGOÀI judge ĐỔI";
  if (JSON.stringify(A.judge) === JSON.stringify(B.judge)) { out.sameJson++; continue; }
  const ja = A.judge ?? {}, jb = B.judge ?? {};
  if (ja.reject !== jb.reject) out.rejectChange.push(`${f}: ${ja.reject ?? "nhận"} → ${jb.reject ?? "nhận"}`);
  const keys = new Set([...Object.keys(ja.keep ?? {}), ...Object.keys(jb.keep ?? {})]);
  for (const k of keys) if (JSON.stringify(ja.keep?.[k]) !== JSON.stringify(jb.keep?.[k])) out.keepChange.push(`${f} ${k}: ${JSON.stringify(ja.keep?.[k])} → ${JSON.stringify(jb.keep?.[k])}`);
  for (const k of new Set([...Object.keys(ja), ...Object.keys(jb)])) if (k !== "keep" && JSON.stringify(ja[k]) !== JSON.stringify(jb[k])) (out.otherKeys[k] ||= []).push(f);
}
console.log(JSON.stringify(out, null, 1));
