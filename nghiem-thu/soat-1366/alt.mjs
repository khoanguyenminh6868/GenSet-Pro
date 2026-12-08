import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const repo = process.argv[2];
await import(pathToFileURL(path.join(repo, "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog, dir = path.join(repo, "suppliers", "cn");
for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".json"))) {
  const s = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
  for (const o of C.fromSupplier(s)) if (o.kind === "alternator" && C.keyOf(o.model) === C.keyOf("S1L2-R1"))
    console.log(s.id, o.n, (o.specs || []).filter((x) => /phase/i.test(x.key)).map((x) => `${x.key}=${x.value}`).join(" ; "));
}
