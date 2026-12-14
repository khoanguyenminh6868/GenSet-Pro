// Tự viết: rút MỌI bản ghi fromSupplier của mọi NCC ở một cây repo ra tệp JSONL (khoá | JSON đầy đủ).
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const [,, root, out] = process.argv;
const { loadSide } = await import(pathToFileURL(path.join(root, "suppliers/spec-diff.mjs")).href);
const side = loadSide(root);
const lines = [];
for (const s of side.S) {
  if (s.status === "incomplete") continue;
  const seen = new Map(); const ord = new Map(); const nTab = new Map();
  for (const o of side.C.fromSupplier(s)) {
    const tk = o.n + "#" + o.table; if (!ord.has(tk)) { const c0 = nTab.get(o.n) || 0; nTab.set(o.n, c0 + 1); ord.set(tk, c0); }
    const k = [o.supplierId, o.n, "t" + ord.get(tk), o.row ?? "L", o.kind].join("|");
    const c = seen.get(k) || 0;
    seen.set(k, c + 1);
    lines.push(JSON.stringify([k + "#" + c, o]));
  }
}
fs.writeFileSync(out, lines.join("\n") + "\n");
console.log(root, lines.length);
