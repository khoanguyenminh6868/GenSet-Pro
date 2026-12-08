// node mkuses.mjs <repo> <out.tsv>: mọi use của makerSheetUses (đầu vào tờ hãng động cơ) + mọi fact engine_maker BỊ BỎ (để soát luật chặn).
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [repo, out] = process.argv.slice(2);
await import(pathToFileURL(path.join(repo, "web", "spec-std.js")).href);
const CB = await import(pathToFileURL(path.join(repo, "suppliers", "config-bot.mjs")).href);
const SS = await import(pathToFileURL(path.join(repo, "suppliers", "spec-standard.mjs")).href);
const CAT = globalThis.GenbidCatalog;
const dir = path.join(repo, "suppliers", "cn");
const list = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"))).filter((s) => s && s.status !== "incomplete").sort((a, b) => (a.id < b.id ? -1 : 1));
const byId = new Map(list.map((s) => [s.id, s]));
const built = CAT.build(list);
const facts = CB.modelFacts(built, list);
const cl = (s) => String(s ?? "").replace(/[\t\n\r]+/g, " ");
const rows = [["model", "trang_thai", "ncc", "n", "bang", "tieu_de", "khoa", "nhan", "gia_tri", "sheet", "makerConst", "dong"].join("\t")];
for (const e of built.engines) {
  const fs_ = (facts.get(`engine:${e.key}`) || []).filter((f) => byId.get(f.supplierId)?.role === "engine_maker");
  if (!fs_.length) continue;
  const uses = SS.makerSheetUses(fs_, byId, e.uses, e.key);
  const usedLines = new Set(uses.map((u) => `${u.specs[0].key}|${u.line || u.lines.rows.join(" ")}`));
  for (const u of uses) rows.push([e.model, "VAO", u.supplierId, u.n, u.table, cl(byId.get(u.supplierId).specTables[u.table].title), u.specs[0].key, cl(u.specs[0].label), cl(u.specs[0].value), "", "", cl(u.line || u.lines.rows.join(" ¦ "))].join("\t"));
  for (const f of fs_) if (!usedLines.has(`${f.key}|${f.line}`)) rows.push([e.model, "BO", f.supplierId, f.n, "", "", f.key, cl(f.label), cl(f.value), f.sheet ? "sheet" : "", f.makerConst ? "mc" : "", cl(f.line)].join("\t"));
}
fs.writeFileSync(out, rows.join("\n") + "\n");
console.log(rows.length - 1);
