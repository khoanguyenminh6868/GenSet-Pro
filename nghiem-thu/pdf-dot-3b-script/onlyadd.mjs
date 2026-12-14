// node onlyadd.mjs <id> [ref] — trong cây hiện tại: mọi bản ghi khớp (n, kind, model, genset) với ref chỉ được THÊM specs; in số + mọi ca khác
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url"; import { execFileSync } from "node:child_process";
const [, , id, ref = "HEAD"] = process.argv;
await import(pathToFileURL(path.resolve("web/catalog.js")).href);
const C = globalThis.GenbidCatalog;
const a = C.fromSupplier(JSON.parse(execFileSync("git", ["show", `${ref}:suppliers/cn/${id}.json`], { maxBuffer: 1 << 28 }).toString()));
const b = C.fromSupplier(JSON.parse(fs.readFileSync(`suppliers/cn/${id}.json`, "utf8")));
const k = (o) => [o.n, o.kind, o.model, o.genset].join("|");
const B = new Map(b.map((o) => [k(o), o]));
let ok = 0, bad = 0, addN = {};
for (const o of a) {
  const n = B.get(k(o));
  if (!n) continue;
  const rest = (x) => JSON.stringify([x.power, x.freq, x.other, x.makes, x.encSpecs || [], x.fuel]);
  const sa = (o.specs || []).map((s) => JSON.stringify(s)), sb = (n.specs || []).map((s) => JSON.stringify(s));
  const lost = sa.filter((s) => !sb.includes(s));
  if (rest(o) !== rest(n) || lost.length) { bad++; console.log("KHÁC", k(o), rest(o) !== rest(n) ? "ngoài specs" : "", lost.join(" ")); continue; }
  if (sb.length > sa.length) { ok++; for (const s of n.specs) if (!sa.includes(JSON.stringify(s))) addN[s.key] = (addN[s.key] || 0) + 1; }
}
console.log(`chỉ thêm ô: ${ok}; khác ngoài ý: ${bad}; ô thêm theo khoá:`, addN);
