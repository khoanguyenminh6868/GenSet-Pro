import fs from "node:fs";
import { loadSide } from "./spec-diff.mjs";
const side = loadSide(process.argv[2]); const s = side.S.find((x) => x.id === "fdk-energy");
const R = side.C.fromSupplier(s).filter((o) => o.n >= 1001 && o.kind === "alternator");
const cells = (l) => l.replace(/^\|\s*/, "").split(/\s+\|\s*/).map((c) => c.trim());
let nf = 0, withPrefix = 0, bare = [], srcNian = 0, mism = [];
for (const r of R) {
  const L = fs.readFileSync(`${process.argv[2]}/suppliers/sources/fdk-energy/${r.n}.md`, "utf8").split("\n").map((l) => l.trim());
  const am = L.map(cells).find((c) => /^Alternator manufacturer/i.test(c[0]));
  const isNian = am && /NIANFENG/i.test(am[1] || "");
  if (isNian) { srcNian++; if (/^NIANFENG NF/.test(r.model)) withPrefix++; else mism.push(r.n + ":" + r.model); }
  if (/^NF\d/.test(r.model)) bare.push(r.n + ":" + r.model);
}
console.log({ altRecs: R.length, tờNianfeng: srcNian, modelCóTiềnTố: withPrefix, lệch: mism.slice(0, 10), modelNFTrần: bare.length });
