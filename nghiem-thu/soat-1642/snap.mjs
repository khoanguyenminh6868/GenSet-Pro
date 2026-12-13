import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
process.env.GENBID_INGEST_TOKEN_FILE = "/tmp/claude-0/s/300615490295/scratchpad/tok";
const [wt, out] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const M = await import(pathToFileURL(path.join(wt, "suppliers/config-bot.mjs")).href);
for (const c of ["configmatch", "configreq", "hsmt", "notice", "hsmttext", "analysis", "supplier"]) {
  try {
    const r = await M.allDocs(c);
    const list = Array.isArray(r) ? r : Object.entries(r).map(([id, d]) => ({ id, data: d }));
    const norm = list.map((x) => ({ id: x.id || x.key, data: x.data ?? x }));
    fs.writeFileSync(path.join(out, c + ".json"), JSON.stringify(norm));
    console.log(c, norm.length);
  } catch (e) { console.log(c, "ERR", e.message); }
}
