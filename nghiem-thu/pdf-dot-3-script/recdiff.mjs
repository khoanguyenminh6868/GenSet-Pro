// node recdiff.mjs <id> — bản ghi fromSupplier HEAD ↔ cây hiện tại, ghép theo (n, kind, model, genset); in mất / thêm / đổi
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url"; import { execFileSync } from "node:child_process";
const [, , id] = process.argv;
await import(pathToFileURL(path.resolve("web/catalog.js")).href);
const C = globalThis.GenbidCatalog;
const a = C.fromSupplier(JSON.parse(execFileSync("git", ["show", `${process.argv[3] || "HEAD"}:suppliers/cn/${id}.json`], { maxBuffer: 1 << 28 }).toString()));
const b = C.fromSupplier(JSON.parse(fs.readFileSync(`suppliers/cn/${id}.json`, "utf8")));
const k = (o) => [o.n, o.kind, o.model, o.genset].join("|"), v = (o) => JSON.stringify([o.power, o.freq, o.specs, o.encSpecs || [], o.other, o.makes]);
const A = new Map(a.map((o) => [k(o), o])), B = new Map(b.map((o) => [k(o), o]));
const lost = [...A.keys()].filter((x) => !B.has(x)), added = [...B.keys()].filter((x) => !A.has(x)), ch = [...A.keys()].filter((x) => B.has(x) && v(A.get(x)) !== v(B.get(x)));
console.log(`${id}: ${a.length} → ${b.length}; mất ${lost.length}, thêm ${added.length}, đổi ${ch.length}`);
for (const x of lost) console.log("  mất", x, v(A.get(x)).slice(0, 200));
for (const x of ch) console.log("  đổi", x, "\n     cũ", v(A.get(x)).slice(0, 300), "\n     mới", v(B.get(x)).slice(0, 300));
