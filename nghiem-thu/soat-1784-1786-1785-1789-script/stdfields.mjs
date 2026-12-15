// node stdfields.mjs <dirA> <dirB> [detail.tsv]: với mỗi doc đổi: trường nào MẤT / THÊM / ĐỔI (so từng mục nguồn theo raw+src, không chỉ băm)
import fs from "node:fs"; import path from "node:path";
const [, , A, B, OUT] = process.argv;
const la = fs.readdirSync(A), lb = new Set(fs.readdirSync(B));
const tally = {}; const det = [];
const bump = (k) => (tally[k] = (tally[k] || 0) + 1);
const items = (v) => (Array.isArray(v) ? v : v == null ? [] : [v]);
const sig = (x) => JSON.stringify([x.raw ?? x.value ?? x, x.unit ?? "", x.cond ?? ""]);
for (const f of la) {
  if (!lb.has(f)) continue;
  const ta = fs.readFileSync(path.join(A, f), "utf8"), tb = fs.readFileSync(path.join(B, f), "utf8");
  if (ta === tb) continue;
  const a = JSON.parse(ta), b = JSON.parse(tb);
  const keys = new Set([...Object.keys(a.fields || {}), ...Object.keys(b.fields || {})]);
  for (const k of keys) {
    const fa = items(a.fields?.[k]), fb = items(b.fields?.[k]);
    if (JSON.stringify(fa) === JSON.stringify(fb)) continue;
    const sa = new Set(fa.map(sig)), sb = new Set(fb.map(sig));
    const lost = fa.filter((x) => !sb.has(sig(x))), gained = fb.filter((x) => !sa.has(sig(x)));
    const kind = !fb.length ? "TRƯỜNG MẤT HẲN" : !fa.length ? "TRƯỜNG MỚI" : lost.length && gained.length ? "ĐỔI giá trị" : lost.length ? "bớt mục" : gained.length ? "thêm mục" : "chỉ đổi nguồn / thứ tự";
    bump(`${k}: ${kind}`);
    det.push([f, k, kind, lost.map((x) => `${x.raw ?? x.value}${x.unit ? " " + x.unit : ""}`).join(" ; "), gained.map((x) => `${x.raw ?? x.value}${x.unit ? " " + x.unit : ""}`).join(" ; ")].join("\t"));
  }
  const other = ["hash", "makerKeys", "id"].filter((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k]));
  if (!Object.keys(tally).length) {}
}
if (OUT) fs.writeFileSync(OUT, det.join("\n") + "\n");
console.log(Object.entries(tally).sort().map(([k, v]) => `${v}\t${k}`).join("\n"));
