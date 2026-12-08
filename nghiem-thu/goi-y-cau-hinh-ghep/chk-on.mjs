// check + rankConfigs: main (cờ tắt) ↔ nhánh cờ BẬT trên kết quả Gợi ý đã lưu. node chk-on.mjs <gốc> <nhánh> <cm.json> <out.json>
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [ra, rb, cmFile, outFile] = process.argv.slice(2);
const load = async (repo) => ({ M: await import(pathToFileURL(path.join(path.resolve(repo), "suppliers", "config-bot.mjs")).href), sup: fs.readdirSync(path.join(repo, "suppliers", "cn")).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(repo, "suppliers", "cn", f), "utf8"))) });
const A = await load(ra), B = await load(rb);
const name = (c) => `${c.engine?.model || ""}|${c.alternator?.model || ""}${c.alternator?.fromMaker ? "(hãng)" : ""}|${c.controller?.model || ""}${c.ctlTwin ? "(bản sao)" : ""}${c.keptFind ? "(TìmNCC)" : ""}`;
const out = [];
for (const d of JSON.parse(fs.readFileSync(cmFile, "utf8"))) {
  const runs = d.data.result.sizes ? d.data.result.sizes.filter((s) => s.result).map((s) => s.result) : [d.data.result];
  runs.forEach((r0, i) => {
    const hsmtText = [...(r0.requirements || []).map((q) => q.quote), ...(r0.configs || []).flatMap((c) => (c.checks || []).map((x) => x.hsmtQuote))].filter(Boolean).join("\n");
    const one = ({ M, sup }, on, src) => {
      if (on) process.env.GENBID_COMPOSED = "1"; else delete process.env.GENBID_COMPOSED;
      try { const res = JSON.parse(JSON.stringify(src)); const o = M.check(res, { hsmtText, suppliers: sup, readWeb: () => null, origin: res.originScope === "parts" ? "all" : res.origin || "all", basis: res.originBasis, sized: !!d.data.result.sizes, cap: null, composed: null }); M.rankConfigs(o.result); return o; }
      finally { delete process.env.GENBID_COMPOSED; }
    };
    const a = one(A, false, r0), b = one(B, true, r0), b2 = one(B, true, b.result);
    const reqs = b.result.requirements || [];
    const na = a.result.configs.map(name), nb = b.result.configs.map(name);
    const mk = (c) => String(c.engine?.make || "").split("/")[0].trim().toLowerCase();
    const per = new Map(); for (const c of b.result.configs) if (!c.keptFind) per.set(mk(c), (per.get(mk(c)) || 0) + 1);
    const overCap = [...per].filter(([m, n]) => m && n > B.M.perMakeConfigs(m)).map(([m, n]) => `${m} ${n}/${B.M.perMakeConfigs(m)}`);
    const r = { key: d.id, i, nIn: r0.configs.length, nMain: na.length, nOn: nb.length, sameOrder: JSON.stringify(na) === JSON.stringify(nb), sameSet: JSON.stringify([...na].sort()) === JSON.stringify([...nb].sort()),
      added: nb.filter((x) => !na.includes(x)), gone: na.filter((x) => !nb.includes(x)), overCap,
      whole: b.result.configs.filter(B.M.wholeSupplier).length, noWhole: (b.result.notes || []).some((n) => /^Không có model NCC nào đạt/.test(n)),
      notMet: b.result.configs.map((c) => { const s = B.M.scoreOf(c, reqs); return s[0] + s[1]; }), notMetMain: a.result.configs.map((c) => { const s = A.M.scoreOf(c, a.result.requirements || []); return s[0] + s[1]; }),
      idem: JSON.stringify(b.result) === JSON.stringify(b2.result) };
    out.push(r); console.log(JSON.stringify(r).slice(0, 700));
  });
}
fs.writeFileSync(outFile, JSON.stringify(out, null, 1));
