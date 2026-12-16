// Với mọi doc đổi (stdcmp tsv): mục nào của gốc KHÔNG còn ở nhánh (so theo JSON của mục, bỏ suppliers / ids / maker / hash / copy / geo*)?
// node stdlost.mjs <gốc> <nhánh> <tsv>
import fs from "node:fs";
import path from "node:path";
const [A, B, tsv] = process.argv.slice(2);
const DROP = new Set(["suppliers", "ids", "maker", "hash", "copy", "geoBad", "geoOk", "votes", "row", "table"]);
const canon = (v) => Array.isArray(v) ? v.map(canon) : v && typeof v === "object" ? Object.fromEntries(Object.keys(v).sort().filter((k) => !DROP.has(k)).map((k) => [k, canon(v[k])])) : v;
// doc tổ máy: "models.SC900WCF" ↔ "models.SC900WCF@12M26D902E201" (một model thêm cấu hình động cơ khác thì tách khoá): so theo model gốc
const items0 = (o, p = "", out = []) => { if (Array.isArray(o)) { for (const x of o) out.push(p + " " + JSON.stringify(canon(x))); } else if (o && typeof o === "object") { for (const k of Object.keys(o)) if (!DROP.has(k)) items0(o[k], p ? `${p}.${k}` : k, out); } else out.push(p + " " + JSON.stringify(o)); return out; };
const items = (o) => items0(o).map((x) => (process.env.BYBASE ? x.replace(/^models\.([^.@ ]+)@[^. ]+/, "models.$1") : x)).filter((x) => !(process.env.BYBASE && / "[^"]*"$/.test(x) && /^models\.[^.]+\.model /.test(x)));
let lost = 0, added = 0;
for (const l of fs.readFileSync(tsv, "utf8").split("\n").filter((x) => x.startsWith("ĐỔI"))) {
  const f = l.split("\t")[1];
  const a = new Set(items(JSON.parse(fs.readFileSync(path.join(A, f), "utf8")))), b = new Set(items(JSON.parse(fs.readFileSync(path.join(B, f), "utf8"))));
  const L = [...a].filter((x) => !b.has(x)), N = [...b].filter((x) => !a.has(x));
  lost += L.length; added += N.length;
  for (const x of L) console.log("MẤT", f, x.slice(0, 250));
}
console.log({ lost, added });
