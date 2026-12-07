// Áp stdOtherChecks lên configmatch IB2600601829 đã lưu, bản chuẩn dựng tại chỗ từ cn/ của nhánh. node try-other.mjs <repo> <configmatch.json>
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const [REPO, CM] = process.argv.slice(2);
const B = await import(pathToFileURL(path.join(REPO, "suppliers", "config-bot.mjs")).href);
const SE = await import(pathToFileURL(path.join(REPO, "suppliers", "std-engine.mjs")).href);
const CAT = globalThis.GenbidCatalog;
const dir = path.join(REPO, "suppliers", "cn");
const sups = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")));
const other = SE.otherOf(await SE.localSource(sups));
const r = JSON.parse(fs.readFileSync(CM, "utf8"))[0].data.result;
const o = {};
for (const c of r.configs) { const k = CAT.keyOf(c.engine.model); if (other.has(k)) o[k] = other.get(k); }
let before = 0, after = 0, conf = 0, noted = 0;
for (const c of r.configs) {
  before += c.checks.filter((x) => x.status === "unclear").length;
  B.stdOtherChecks(c, r.requirements, o);
  after += c.checks.filter((x) => x.status === "unclear").length;
  for (const x of c.checks) if (x.stdOther) { noted++; if (x.status === "confirm") conf++; console.log(`#${c.rank} ${x.item} → ${x.status}: ${x.note.slice(x.note.indexOf("Code ghi"))}`); }
}
console.log({ before, after, ghiChu: noted, canXacNhan: conf });
