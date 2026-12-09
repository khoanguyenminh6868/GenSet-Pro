// on3.json → runs cho shot2 / render-cmp: thẻ đầu, thẻ sheetBelow đầu, thẻ "ghép" đầu, thẻ "thiếu" đầu.
import fs from "node:fs";
const on = JSON.parse(fs.readFileSync(process.argv[2], "utf8")), out = [];
for (const [key, runs] of Object.entries(on)) for (const s of runs) {
  const r = s.result, cs = r.configs;
  const mk = (c) => c.composed || ["engine", "alternator", "controller"].some((p) => c[p]?.fromMaker || c[p]?.src?.kind === "maker");
  const cards = [...new Set([0, cs.findIndex((c) => c.alternator?.sheetBelow), cs.findIndex(mk), cs.findIndex((c) => !mk(c) && (!c.alternator?.model || !c.controller?.model))].filter((i) => i >= 0))];
  out.push({ key, size: s.size, r, cards });
}
fs.writeFileSync(process.argv[3], JSON.stringify(out));
