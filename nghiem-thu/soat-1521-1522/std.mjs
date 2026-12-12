import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url"; import crypto from "node:crypto";
const root = process.argv[2], out = process.argv[3];
const { standardOf } = await import(pathToFileURL(path.join(root, "suppliers/spec-standard.mjs")).href);
const dir = path.join(root, "suppliers/cn");
const list = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"))).filter((s) => s && s.status !== "incomplete");
const docs = standardOf(list);
const h = (x) => crypto.createHash("sha1").update(JSON.stringify(x)).digest("hex").slice(0, 12);
const o = {}; for (const d of docs) { if (d.part === "genset") { o[d.id] = { models: Object.fromEntries(Object.entries(d.models).map(([k, m]) => [k, h(m)])) }; } else o[d.id] = h(d); }
fs.writeFileSync(out, JSON.stringify(o)); console.log(root, docs.length);
