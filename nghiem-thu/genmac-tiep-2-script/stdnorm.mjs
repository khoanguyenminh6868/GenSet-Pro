// node stdnorm.mjs <dirA> <dirB>: so bản chuẩn sau khi bỏ khoá "table" (chỉ số bảng trong specTables) và "hash"; in doc còn khác + trường khác
import fs from "node:fs";
import path from "node:path";
const [A, B] = process.argv.slice(2);
const strip = (x) => (Array.isArray(x) ? x.map(strip) : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).filter(([k]) => k !== "table" && k !== "hash").map(([k, v]) => [k, strip(v)])) : x);
let same = 0, diff = 0;
for (const f of fs.readdirSync(A).filter((f) => f.endsWith(".json"))) {
  const a = strip(JSON.parse(fs.readFileSync(path.join(A, f), "utf8")));
  const pb = path.join(B, f);
  if (!fs.existsSync(pb)) { console.log(`MẤT\t${f}`); continue; }
  const b = strip(JSON.parse(fs.readFileSync(pb, "utf8")));
  if (JSON.stringify(a) === JSON.stringify(b)) { same++; continue; }
  diff++;
  const fa = a.fields || {}, fb = b.fields || {};
  const keys = [...new Set([...Object.keys(fa), ...Object.keys(fb), ...Object.keys(a), ...Object.keys(b)])].filter((k) => k !== "fields");
  const ch = [...new Set([...Object.keys(fa), ...Object.keys(fb)])].filter((k) => JSON.stringify(fa[k]) !== JSON.stringify(fb[k]));
  const top = keys.filter((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k]));
  console.log(`ĐỔI\t${a.id || f}\t${ch.join(",")}${top.length ? `\t(ngoài fields: ${top.join(",")})` : ""}`);
}
console.error(`giống ${same}, khác ${diff}`);
