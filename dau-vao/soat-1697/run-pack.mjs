// usage: node run-pack.mjs <root of repo (main or merged)> <key> <outDir>
// prep (read-only API) + check(saved result) + rankConfigs, on the code of <root>.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const [root, key, out] = process.argv.slice(2);
process.env.GENBID_INGEST_TOKEN_FILE ||= "/tmp/claude-0/s/438847628996/scratchpad/tok";
const B = await import(pathToFileURL(path.join(root, "suppliers/config-bot.mjs")).href);
const get = async (coll) => (await (await fetch(`https://genset-pro-web.vercel.app/api/requests?kind=docs&coll=${coll}&id=${key}`, { headers: { Authorization: "Bearer dummy" } })).json())[0]?.data;
const req = await get("configreq"), saved = await get("configmatch");
fs.mkdirSync(out, { recursive: true });
const meta = await B.prep(key, out, { bidName: req.bidName, origin: req.origin });
fs.writeFileSync(path.join(out, "result.json"), JSON.stringify(saved.result));
const sup = JSON.parse(fs.readFileSync(path.join(out, "suppliers.json"), "utf8"));
const runs = [];
for (let i = 0; i < 3; i++) {
  const r = B.checkDir(out, sup, [], JSON.parse(fs.readFileSync(path.join(out, "meta.json"), "utf8")).origin);
  runs.push(JSON.stringify(r.result));
  if (i === 0) fs.writeFileSync(path.join(out, "result.checked.json"), JSON.stringify(r.result, null, 1));
  if (i === 0) fs.writeFileSync(path.join(out, "problems.txt"), (r.problems || []).join("\n"));
}
// idempotence: check of an already-checked result
fs.writeFileSync(path.join(out, "result.json"), fs.readFileSync(path.join(out, "result.checked.json")));
const r2 = B.checkDir(out, sup, [], JSON.parse(fs.readFileSync(path.join(out, "meta.json"), "utf8")).origin);
fs.writeFileSync(path.join(out, "result.checked2.json"), JSON.stringify(r2.result, null, 1));
console.log(key, "prep meta keys", Object.keys(meta || {}).join(","), "3-run equal:", runs[0] === runs[1] && runs[1] === runs[2], "idem(check∘check):", JSON.stringify(JSON.parse(fs.readFileSync(path.join(out, "result.checked.json"))) ) === JSON.stringify(r2.result));
