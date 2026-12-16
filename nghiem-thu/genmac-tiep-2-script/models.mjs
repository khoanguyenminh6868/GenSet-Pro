// node models.mjs <dirA> <dirB>: doc genset:genmac — model thêm / mất / đổi (bỏ "table", "row")
import fs from "node:fs";
import path from "node:path";
const [A, B] = process.argv.slice(2);
const find = (d) => { for (const f of fs.readdirSync(d).filter((f) => f.startsWith("genset-genmac"))) { const x = JSON.parse(fs.readFileSync(path.join(d, f), "utf8")); if (x.id === "genset:genmac") return x; } };
const strip = (x) => (Array.isArray(x) ? x.map(strip) : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).filter(([k]) => k !== "table" && k !== "row").map(([k, v]) => [k, strip(v)])) : x);
const a = strip(find(A)).models, b = strip(find(B)).models;
for (const k of Object.keys(a)) if (!(k in b)) console.log(`MẤT\t${k}\t${JSON.stringify(a[k]).slice(0, 300)}`);
for (const k of Object.keys(b)) if (!(k in a)) console.log(`THÊM\t${k}\t${JSON.stringify(b[k]).slice(0, 300)}`);
const noSrc = (x) => (Array.isArray(x) ? x.map(noSrc) : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).filter(([k]) => k !== "src").map(([k, v]) => [k, noSrc(v)])) : x);
for (const k of Object.keys(a)) if (k in b && JSON.stringify(a[k]) !== JSON.stringify(b[k])) {
  const fa = noSrc(a[k].fields || {}), fb = noSrc(b[k].fields || {});
  const keys = [...new Set([...Object.keys(fa), ...Object.keys(fb)])];
  const add = keys.filter((f) => !(f in fa)), lost = keys.filter((f) => !(f in fb)), ch = keys.filter((f) => f in fa && f in fb && JSON.stringify(fa[f]) !== JSON.stringify(fb[f]));
  console.log(`ĐỔI\t${k}\tthêm: ${add.join(",") || "—"}\tmất: ${lost.join(",") || "—"}\tkhác: ${ch.map((f) => `${f} ${JSON.stringify(fa[f].map((x) => x.value))}→${JSON.stringify(fb[f].map((x) => x.value))}`).join("; ") || "—"}`);
}
