// node ctlfacts.mjs <wt> <out.tsv>: controllerSheetFacts cho MỌI bảng của MỌI NCC (tự viết, soát độc lập)
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [, , WT, OUT] = process.argv;
process.env.GENBID_SPEC_NORM = "1";
const B = await import(pathToFileURL(path.join(WT, "suppliers", "config-bot.mjs")).href);
const dir = path.join(WT, "suppliers", "cn"); const out = [];
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".json")).sort()) {
  let s; try { s = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")); } catch { continue; }
  if (!s.id) s.id = f.replace(/\.json$/, "");
  for (const t of s.specTables || []) {
    let r; try { r = B.controllerSheetFacts(s, t); } catch (e) { out.push(`ERR\t${s.id}\t${t.n}\t${e.message}`); continue; }
    for (const x of r) out.push([s.id, t.n, x.model, x.f?.row ?? "", JSON.stringify(x.f?.text ?? x.f?.line ?? x.f)].join("\t"));
  }
}
out.sort(); fs.writeFileSync(OUT, out.join("\n") + "\n"); console.log(out.length);
