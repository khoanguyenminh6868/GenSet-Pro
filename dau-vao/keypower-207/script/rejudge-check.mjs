// Does judge(sheet, web) today reproduce the stored judge of every read sheet?
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const [REPO, DIR] = process.argv.slice(2);
const { judge } = await import(pathToFileURL(path.join(REPO, "suppliers/ocr-sheets.mjs")).href);
let same = 0, diff = 0; const ex = [];
for (const f of fs.readdirSync(DIR).filter((f) => /^p\d+\.json$/.test(f))) {
  const d = JSON.parse(fs.readFileSync(path.join(DIR, f), "utf8"));
  if (!d.sheet || !d.judge) continue;
  const j = judge(structuredClone(d.sheet), d.web, "keypower");
  const a = JSON.stringify({ r: d.judge.reject ?? null, k: d.judge.keep }), b = JSON.stringify({ r: j.reject ?? null, k: j.keep });
  if (a === b) same++; else { diff++; if (ex.length < 8) ex.push(`${d.id}: ${a.slice(0, 200)} ‖ ${b.slice(0, 200)}`); }
}
console.log({ same, diff }); console.log(ex.join("\n"));
