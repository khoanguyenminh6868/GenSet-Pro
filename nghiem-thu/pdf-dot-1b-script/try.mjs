// node try.mjs <root> <id> <dir of .txt or sources .md> [--v]  → one line per sheet
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [,, root, id, dir, v] = process.argv;
await import(pathToFileURL(path.join(root, "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const files = fs.readdirSync(dir).filter((f) => /\.(md|txt)$/.test(f) && !/layout/.test(f));
const keys = {}; let ok = 0, none = 0;
for (const f of files) {
  let t = fs.readFileSync(path.join(dir, f), "utf8");
  if (f.endsWith(".md")) { if (!/^URL: .*\.pdf/im.test(t)) continue; t = t.split("\n").slice(4).join("\n"); }
  const o = C.sheetPick(id, t.split("\n"));
  if (!o) { none++; if (v) console.log("NONE", f); continue; }
  ok++;
  for (const s of [...o.specs, ...(o.encSpecs || [])]) keys[s.key + (s.build === "enclosed" ? "@enc" : "")] = (keys[s.key + (s.build === "enclosed" ? "@enc" : "")] || 0) + 1;
  if (v) console.log(f, "|", o.genset, o.freq, JSON.stringify(o.power), o.brand, o.engine, o.alt && o.alt.model, "| notes:", JSON.stringify(o.notes));
}
console.log("ok", ok, "none", none, JSON.stringify(keys));
