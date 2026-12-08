import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const repo = process.argv[2];
await import(pathToFileURL(path.join(repo, "web", "spec-std.js")).href);
const CB = await import(pathToFileURL(path.join(repo, "suppliers", "config-bot.mjs")).href);
const list = fs.readdirSync(path.join(repo,"suppliers/cn")).filter(f=>f.endsWith(".json")).map(f=>JSON.parse(fs.readFileSync(path.join(repo,"suppliers/cn",f),"utf8"))).filter(s=>s&&s.status!=="incomplete");
const rt = CB.sourceRatings(list, path.join(repo,"suppliers/sources"));
const out = [];
for (const [k, a] of rt.attr) for (const x of a) out.push([k, x.supplierId, x.n, x.key, JSON.stringify(x.value), (x.lines||[x.line]).join(" ¦ ")].join("\t"));
fs.writeFileSync(process.argv[3], out.sort().join("\n")+"\n"); console.log(out.length);
