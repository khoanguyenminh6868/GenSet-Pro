// Tự viết: so hai JSONL bản ghi theo khoá; in thêm / mất / đổi, nhóm theo NCC và theo trường đổi.
import fs from "node:fs";
const [,, a, b, outTsv] = process.argv;
const load = (f) => { const m = new Map(); for (const l of fs.readFileSync(f, "utf8").split("\n")) { if (!l) continue; const [k, o] = JSON.parse(l); m.set(k, o); } return m; };
const A = load(a), B = load(b);
const added = [], removed = [], changed = [];
for (const [k, o] of A) { if (!B.has(k)) removed.push(k); else { const p = B.get(k); if (JSON.stringify(o) !== JSON.stringify(p)) changed.push(k); } }
for (const k of B.keys()) if (!A.has(k)) added.push(k);
console.log("main", A.size, "pr", B.size, "added", added.length, "removed", removed.length, "changed", changed.length);
const sup = (k) => k.split("|")[0];
const cnt = (arr) => { const m = {}; for (const k of arr) m[sup(k)] = (m[sup(k)] || 0) + 1; return m; };
console.log("added by supplier", cnt(added)); console.log("removed by supplier", cnt(removed)); console.log("changed by supplier", cnt(changed));
const fieldCount = {};
const rows = [];
function diffObj(x, y, pre = "") {
  const out = [];
  const keys = new Set([...Object.keys(x || {}), ...Object.keys(y || {})]);
  for (const f of keys) {
    const u = x?.[f], v = y?.[f];
    if (JSON.stringify(u) === JSON.stringify(v)) continue;
    if (u && v && typeof u === "object" && typeof v === "object" && !Array.isArray(u)) out.push(...diffObj(u, v, pre + f + "."));
    else out.push([pre + f, u, v]);
  }
  return out;
}
for (const k of changed) {
  const d = diffObj(A.get(k), B.get(k));
  for (const [f, u, v] of d) { const ff = f.replace(/^specs\.([^.]+).*/, "specs.$1"); fieldCount[ff] = (fieldCount[ff] || 0) + 1; rows.push(["CHANGED", k, f, JSON.stringify(u), JSON.stringify(v)].join("\t")); }
}
for (const k of added) { const o = B.get(k); rows.push(["ADDED", k, "", "", JSON.stringify(o)].join("\t")); }
for (const k of removed) rows.push(["REMOVED", k, "", JSON.stringify(A.get(k)), ""].join("\t"));
console.log("fields changed", fieldCount);
fs.writeFileSync(outTsv, rows.join("\n") + "\n");
