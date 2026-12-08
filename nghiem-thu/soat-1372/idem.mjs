// Soát #1372: lũy đẳng check + rankConfigs (chạy lại trên kết quả), main cờ tắt ↔ nhánh cờ bật; in đường khác. node idem.mjs <A> <B> <cm.json> [key…]
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [ra, rb, cmFile, ...only] = process.argv.slice(2);
const load = async (repo) => ({ M: await import(pathToFileURL(path.join(path.resolve(repo), "suppliers", "config-bot.mjs")).href), sup: fs.readdirSync(path.join(repo, "suppliers", "cn")).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(repo, "suppliers", "cn", f), "utf8"))) });
const A = await load(ra), B = await load(rb);
const run = ({ M, sup }, on, src, d) => {
  if (on) process.env.GENBID_COMPOSED = "1"; else delete process.env.GENBID_COMPOSED;
  try {
    const hsmtText = [...(src.requirements || []).map((q) => q.quote), ...(src.configs || []).flatMap((c) => (c.checks || []).map((x) => x.hsmtQuote))].filter(Boolean).join("\n");
    const res = JSON.parse(JSON.stringify(src));
    const o = M.check(res, { hsmtText, suppliers: sup, readWeb: () => null, origin: res.originScope === "parts" ? "all" : res.origin || "all", basis: res.originBasis, sized: !!d.data.result.sizes, cap: null, composed: null });
    M.rankConfigs(o.result); return o.result;
  } finally { delete process.env.GENBID_COMPOSED; }
};
const diff = (a, b, p = "", out = []) => {
  if (out.length > 400) return out;
  if (JSON.stringify(a) === JSON.stringify(b)) return out;
  if (a && b && typeof a === "object" && typeof b === "object") { for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) diff(a[k], b[k], `${p}.${k}`, out); return out; }
  out.push(`${p}: ${JSON.stringify(a)?.slice(0, 120)} → ${JSON.stringify(b)?.slice(0, 120)}`); return out;
};
const nm = (c) => `${c.engine?.model}|${c.alternator?.model || ""}|${c.controller?.model || ""}${c.ctlTwin ? "(bs)" : ""}`;
for (const d of JSON.parse(fs.readFileSync(cmFile, "utf8"))) {
  if (only.length && !only.includes(d.id)) continue;
  const runs = d.data.result.sizes ? d.data.result.sizes.filter((s) => s.result).map((s) => s.result) : [d.data.result];
  runs.forEach((r0, i) => {
    const a1 = run(A, false, r0, d), a2 = run(A, false, a1, d), b1 = run(B, true, r0, d), b2 = run(B, true, b1, d);
    const da = diff(a1, a2), db = diff(b1, b2);
    const sameList = JSON.stringify(b1.configs.map(nm)) === JSON.stringify(b2.configs.map(nm));
    console.log(`${d.id}#${i}\tmain khác ${da.length}\tnhánh khác ${db.length}\tdanh sách nhánh giữ nguyên ${sameList}${sameList ? "" : `\n  L1 ${b1.configs.map(nm).join(" ; ")}\n  L2 ${b2.configs.map(nm).join(" ; ")}`}`);
    const onlyB = db.filter((x) => !da.some((y) => y.split(":")[0] === x.split(":")[0]));
    for (const x of onlyB.slice(0, 8)) console.log("   chỉ nhánh:", x);
  });
}
