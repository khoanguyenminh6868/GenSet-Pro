// node dumpall.mjs <repo> <out.json>: mọi doc controller của bản chuẩn dựng tại chỗ, ĐỦ trường ({ key, fields }).
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [repo, out] = process.argv.slice(2);
await import(pathToFileURL(path.join(repo, "web", "spec-std.js")).href);
const { standardOf } = await import(pathToFileURL(path.join(repo, "suppliers", "spec-standard.mjs")).href);
const dir = path.join(repo, "suppliers", "cn");
const list = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"))).filter((s) => s && s.status !== "incomplete");
const docs = standardOf(list).filter((d) => d.part === "controller").map((d) => ({ key: d.key, fields: d.fields }));
fs.writeFileSync(out, JSON.stringify(docs));
console.log(list.length, docs.length);
