import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
import { htmlToText, tablesOf, pageTitle } from "file:///C:/Projects/GenSet%20Pro/wt-crawl-luot/suppliers/crawl-specs.mjs";
const D = path.dirname(fileURLToPath(import.meta.url)), out = [];
for (const f of fs.readdirSync(D + "/cache").filter((x) => /_p\d+\.html\.html$/.test(x))) { const h = fs.readFileSync(D + "/cache/" + f, "utf8");
  if (!/diesel[-_]generator_p/.test(f)) continue;
  const url = h.match(/<!--URL (\S+)-->/)[1], t = tablesOf(htmlToText(h)), L = t.flatMap((x) => x.rows), g = (re) => (L.map((l) => l.match(re)).find(Boolean) || [])[1]?.trim() ?? null;
  const main = h.slice(0, h.search(/Related Products/i) > 0 ? h.search(/Related Products/i) : undefined);
  const pdf = [...main.matchAll(/href="([^"]+\.pdf)"/gi)].map((m) => m[1]);
  out.push({ p: +f.match(/_p(\d+)/)[1], url, title: pageTitle(h), make: (htmlToText(h).match(/^Powered by: *(.+)$/m) || [])[1]?.trim(), hz: g(/^Frequency: *(.+)/), model: g(/^Model: *(.+)/), prime: g(/^Prime Power[^:]*: *(.+)/), standby: g(/^Standby Power[^:]*: *(.+)/), fuel: g(/^Fuel cons[^:]*: *(.+)/), engine: g(/^Engine Model: *(.+)/), pdf: pdf[0] ? new URL(pdf[0], url).href : null, npdf: pdf.length });
}
fs.writeFileSync(D + "/machines.json", JSON.stringify(out, null, 1));
const m = {}; for (const x of out) { const k = x.make ?? "?"; (m[k] ||= { n: 0, pdf: 0, thieu: 0 }).n++; if (x.pdf) m[k].pdf++; if (!x.model || !x.prime || !x.standby || !x.engine) m[k].thieu++; } console.table(m); console.log(out.length, out.filter((x) => x.npdf > 1).length, out[5]);
