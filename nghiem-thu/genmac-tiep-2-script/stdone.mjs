// node stdone.mjs <dirA> <dirB> <docId> <field>: in mục của trường (bỏ "table") ở hai bên, chỉ mục khác
import fs from "node:fs";
import path from "node:path";
const [A, B, id, field] = process.argv.slice(2);
const find = (d) => { for (const f of fs.readdirSync(d)) { const x = JSON.parse(fs.readFileSync(path.join(d, f), "utf8")); if (x.id === id) return x; } };
const strip = (x) => (Array.isArray(x) ? x.map(strip) : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).filter(([k]) => k !== "table").map(([k, v]) => [k, strip(v)])) : x);
const a = (strip(find(A)).fields || {})[field] || [], b = (strip(find(B)).fields || {})[field] || [];
const sa = new Set(a.map((x) => JSON.stringify(x))), sb = new Set(b.map((x) => JSON.stringify(x)));
for (const x of sa) if (!sb.has(x)) console.log("- " + x.slice(0, 600));
for (const x of sb) if (!sa.has(x)) console.log("+ " + x.slice(0, 600));
