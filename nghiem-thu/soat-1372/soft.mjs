// Soát #1372: mọi cấu hình vượt trần hãng (over) ở 24 lượt: giữ / bỏ, vì sao; so với luật trần mềm điều phối 08/12.
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [rb, cmFile] = process.argv.slice(2);
const M = await import(pathToFileURL(path.join(path.resolve(rb), "suppliers", "config-bot-dbg.mjs")).href);
const sup = fs.readdirSync(path.join(rb, "suppliers", "cn")).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(rb, "suppliers", "cn", f), "utf8")));
const nm = (c) => `${c.engine?.model}|${c.alternator?.model || ""}|${c.controller?.model || ""}${c.ctlTwin ? "(bs)" : ""}`;
const mk = (c) => String(c.engine?.make || "").split("/")[0].trim().toLowerCase();
for (const d of JSON.parse(fs.readFileSync(cmFile, "utf8"))) {
  const runs = d.data.result.sizes ? d.data.result.sizes.filter((s) => s.result).map((s) => s.result) : [d.data.result];
  runs.forEach((r0, i) => {
    process.env.GENBID_COMPOSED = "1"; globalThis.__KE = [];
    const hsmtText = [...(r0.requirements || []).map((q) => q.quote), ...(r0.configs || []).flatMap((c) => (c.checks || []).map((x) => x.hsmtQuote))].filter(Boolean).join("\n");
    const res = JSON.parse(JSON.stringify(r0));
    const o = M.check(res, { hsmtText, suppliers: sup, readWeb: () => null, origin: res.originScope === "parts" ? "all" : res.origin || "all", basis: res.originBasis, sized: !!d.data.result.sizes, cap: null, composed: null });
    M.rankConfigs(o.result);
    const ke = globalThis.__KE.at(-1);
    if (!ke) return;
    const fin = new Set(o.result.configs);
    const listCut = ke.list.filter((x) => !fin.has(x.c));
    if (!ke.over.length && !listCut.length) return;
    console.log(`${d.id}#${i}: qua trần ${ke.n}, vượt trần ${ke.over.length}, giữ cuối ${o.result.configs.length}`);
    for (const x of ke.over) console.log(`   vượt ${fin.has(x.c) ? "GIỮ" : "bỏ "} ${nm(x.c)} [${mk(x.c)} kđ ${x.s[0] + x.s[1]} s=${x.s}]`);
    for (const x of listCut) console.log(`   qua trần nhưng bị cắt khỏi 8: ${nm(x.c)} [${mk(x.c)} kđ ${x.s[0] + x.s[1]}]`);
  });
}
