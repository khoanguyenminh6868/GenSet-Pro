// Soát #1372: cấu hình được wholeSupplier coi là "NCC chào trọn bộ" — có thiếu bộ phận / bộ phận do NCC ngoài danh sách chào không?
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [rb, cmFile] = process.argv.slice(2);
const M = await import(pathToFileURL(path.join(path.resolve(rb), "suppliers", "config-bot.mjs")).href);
const sup = fs.readdirSync(path.join(rb, "suppliers", "cn")).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(rb, "suppliers", "cn", f), "utf8")));
let tot = 0, miss = 0, other = 0, web = 0;
for (const d of JSON.parse(fs.readFileSync(cmFile, "utf8"))) {
  const runs = d.data.result.sizes ? d.data.result.sizes.filter((s) => s.result).map((s) => s.result) : [d.data.result];
  runs.forEach((r0, i) => {
    process.env.GENBID_COMPOSED = "1";
    const hsmtText = [...(r0.requirements || []).map((q) => q.quote), ...(r0.configs || []).flatMap((c) => (c.checks || []).map((x) => x.hsmtQuote))].filter(Boolean).join("\n");
    const res = JSON.parse(JSON.stringify(r0));
    const o = M.check(res, { hsmtText, suppliers: sup, readWeb: () => null, origin: res.originScope === "parts" ? "all" : res.origin || "all", basis: res.originBasis, sized: !!d.data.result.sizes, cap: null, composed: null });
    M.rankConfigs(o.result);
    for (const c of o.result.configs) {
      if (!M.wholeSupplier(c)) continue;
      tot++;
      const ids = new Set((c.suppliers || []).map((s) => s.supplierId));
      const lack = ["alternator", "controller"].filter((p) => !c[p]?.model);
      const by = ["engine", "alternator", "controller"].filter((p) => c[p]?.src?.supplierId && !ids.has(c[p].src.supplierId)).map((p) => `${p}:${c[p].src.kind}/${c[p].src.supplierId}`);
      const kinds = ["engine", "alternator", "controller", "genset"].map((p) => c[p]?.src?.kind).filter((k) => k && !["catalog", "controller"].includes(k));
      if (lack.length) miss++;
      if (by.length) other++;
      if (kinds.length) web++;
      if (lack.length || by.length || kinds.length) console.log(`${d.id}#${i}\t${c.engine?.model}|${c.alternator?.model || ""}|${c.controller?.model || ""}\tthiếu:${lack.join(",")}\tNCC ngoài:${by.join(",")}\tnguồn:${kinds.join(",")}`);
    }
  });
}
console.log(`tổng NCC trọn bộ ${tot}; thiếu bộ phận ${miss}; bộ phận do NCC ngoài danh sách ${other}; nguồn khác catalog ${web}`);
