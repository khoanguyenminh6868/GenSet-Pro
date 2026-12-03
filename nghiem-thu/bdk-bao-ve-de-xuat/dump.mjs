// node dump.mjs <repo> <out.json> : mọi doc controller của bản chuẩn, các trường bảo vệ / hiển thị / io / max_sets.
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [repo, out] = process.argv.slice(2);
const S = path.join(repo, "suppliers");
await import(pathToFileURL(path.join(repo, "web", "spec-std.js")).href);
const { standardOf } = await import(pathToFileURL(path.join(S, "spec-standard.mjs")).href);
const dir = path.join(S, "cn");
const list = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"))).filter((s) => s && s.status !== "incomplete");
const built = globalThis.GenbidCatalog.build(list);
const all = standardOf(list, { built }).filter((d) => d.part === "controller");
const F = ["protections","alarms","prot_earth_fault","prot_reverse_power","prot_overcurrent","prot_mains_decoupling","emergency_stop","display","languages","io","max_sets","event_log","ul","front_ip","cellular_sms","kind","order_code","governor_avr_control"];
const known = new Set(built.controllers.map((e) => e.key));
const docs = all.map((d) => ({ key: d.key, inCat: known.has(d.key), brand: d.fields?.brand?.[0]?.value ?? null, model: d.fields?.model?.[0]?.value ?? null,
  nFields: Object.keys(d.fields || {}).length,
  f: Object.fromEntries(F.filter((k) => d.fields?.[k]?.length).map((k) => [k, d.fields[k].map((it) => ({ value: it.value, cond: it.cond, raw: it.raw, src: it.src, origin: it.origin, suppliers: it.suppliers }))])) }));
fs.writeFileSync(out, JSON.stringify({ commit: process.env.COMMIT, nSup: list.length, nCat: built.controllers.length, docs }, null, 1));
console.log(list.length, built.controllers.length, all.length);
