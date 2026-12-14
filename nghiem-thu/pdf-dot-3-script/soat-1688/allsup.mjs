import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url"; import crypto from "node:crypto";
const [, , wt, out] = process.argv;
await import(pathToFileURL(path.join(wt, "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog; const res = {};
for (const f of fs.readdirSync(path.join(wt, "suppliers", "cn")).filter((x) => x.endsWith(".json")).sort()) {
  try { const S = JSON.parse(fs.readFileSync(path.join(wt, "suppliers", "cn", f), "utf8")); const r = C.fromSupplier(S, []);
    res[f] = [r.length, crypto.createHash("sha1").update(JSON.stringify(r)).digest("hex")]; } catch (e) { res[f] = ["ERR", String(e.message).slice(0, 80)]; }
}
fs.writeFileSync(out, JSON.stringify(res)); console.log(Object.keys(res).length);
