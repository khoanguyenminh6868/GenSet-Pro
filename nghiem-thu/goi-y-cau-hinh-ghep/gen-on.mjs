// check + rankConfigs CỜ BẬT trên kết quả configmatch đã lưu (nhánh), ghi kết quả cho ảnh chụp thẻ web.
// node gen-on.mjs <repo> <cm.json> <out.json> [TBMT…]
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [repo, cmFile, outFile, ...only] = process.argv.slice(2);
process.env.GENBID_COMPOSED = "1";
const M = await import(pathToFileURL(path.join(path.resolve(repo), "suppliers", "config-bot.mjs")).href);
const sup = fs.readdirSync(path.join(repo, "suppliers", "cn")).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(repo, "suppliers", "cn", f), "utf8")));
const out = {};
for (const d of JSON.parse(fs.readFileSync(cmFile, "utf8"))) {
  if (only.length && !only.some((k) => d.id.includes(k))) continue;
  const runs = d.data.result.sizes ? d.data.result.sizes.filter((s) => s.result) : [{ result: d.data.result }];
  out[d.id] = runs.map((s) => {
    const r0 = s.result;
    const hsmtText = [...(r0.requirements || []).map((q) => q.quote), ...(r0.configs || []).flatMap((c) => (c.checks || []).map((x) => x.hsmtQuote))].filter(Boolean).join("\n");
    const res = JSON.parse(JSON.stringify(r0));
    const o = M.check(res, { hsmtText, suppliers: sup, readWeb: () => null, origin: res.originScope === "parts" ? "all" : res.origin || "all", basis: res.originBasis, sized: !!d.data.result.sizes, cap: null, composed: null });
    M.rankConfigs(o.result);
    return { size: s.label || s.size || "", result: o.result };
  });
  console.log(d.id, out[d.id].map((x) => `${x.size}: ${x.result.configs.length} cấu hình; lowCtl ${x.result.configs.filter((c) => c.controller?.lowCtl).length}, sheetBelow ${x.result.configs.filter((c) => c.alternator?.sheetBelow).length}, askBy ${x.result.configs.filter((c) => c.controller?.askBy).length}; ${(x.result.notes || []).filter((n) => /^Danh sách|^Không có/.test(n)).join(" | ")}`).join("\n  "));
}
fs.writeFileSync(outFile, JSON.stringify(out));
