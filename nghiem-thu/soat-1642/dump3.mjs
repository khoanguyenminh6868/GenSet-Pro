// Soát #1634: chấm lại mọi lượt configmatch đã lưu bằng code (check + rankConfigs), không AI, không ghi web.
// usage: node recheck.mjs <worktree> <out.json> [--twice]
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const [wt, out] = process.argv.slice(2), twice = process.argv.includes("--twice");
const D = "/tmp/claude-0/s/300615490295/scratchpad/data";
const J = (f) => JSON.parse(fs.readFileSync(path.join(D, f), "utf8"));
const store = {};
for (const c of ["configmatch", "configreq", "hsmt", "notice", "hsmttext", "analysis", "supplier"]) store[c] = new Map(J(c + ".json").map((d) => [d.id, d.data]));
const read = async (coll, id) => store[coll]?.get(id) ?? null;
process.env.GENBID_INGEST_TOKEN_FILE = "/tmp/claude-0/s/300615490295/scratchpad/tok";
const M = await import(pathToFileURL(path.join(wt, "suppliers/config-bot.mjs")).href);
for (const [k, v] of store.analysis) store.analysis.set(k, M.unwrapAnalysisDoc(v));
const suppliers = [...store.supplier.values()];
const { norm } = await import(pathToFileURL(path.join(wt, "suppliers/verify.mjs")).href);
const mandNotMet = (c, reqs) => {
  if (M.notMetOf) return M.notMetOf(c, reqs).map((f) => ({ item: f.item, offered: f.offered, req: f.hsmt, note: "" }));
  const by = new Map(reqs.map((r) => [norm(r.item), r])), o = [];
  for (const x of c.checks || []) {
    const r = by.get(norm(x.item));
    if ((x.level || r?.level) === "option") continue;
    const ps = x.parts?.length ? x.parts.filter((p) => p.status === "not_met") : x.status === "not_met" ? [x] : [];
    for (const p of ps) o.push({ item: p === x ? x.item : `${x.item}: ${p.item}`, offered: String(p.offered || x.offered || "").slice(0, 160), req: String(x.requirement || r?.requirement || "").slice(0, 200), note: String(p.note || x.note || "").slice(0, 200) });
  }
  return o;
};
const stat = (c) => { const s = {}; for (const x of c.checks || []) s[x.status] = (s[x.status] || 0) + 1; return s; };
const sum = (c, reqs) => ({ name: `${c.engine?.make || ""} ${c.engine?.model || ""}`.trim(), genset: c.genset?.model || "", engine: c.engine?.model || "", alt: c.alternator?.model || "", ctl: c.controller?.model || "", kind: c.composed ? "composed" : c.keptFind ? "keptFind" : c.keptWeb ? "keptWeb" : ["engine", "alternator", "controller"].some((p) => c[p]?.src?.kind === "internet") ? "web" : "ncc", rank: c.rank, raw: (c.checks || []).filter((x) => x.status === "not_met" || (x.parts || []).some((q) => q.status === "not_met")).map((x) => ({ item: x.item, part: x.part, level: x.level, status: x.status, req: x.requirement, hq: x.hsmtQuote, off: x.offered, sq: x.sourceQuote, note: x.note, rule: x.rule, byCode: x.byCode, fs: x.factSrc, parts: (x.parts || []).filter((q) => q.status === "not_met").map((q) => ({ item: q.item, off: q.offered, sq: q.sourceQuote, note: q.note })) })), srcs: Object.fromEntries(["engine", "alternator", "controller", "genset"].filter((q) => c[q]).map((q) => [q, { model: c[q].model, make: c[q].make, src: c[q].src ? { kind: c[q].src.kind, url: c[q].src.url, supplierId: c[q].src.supplierId, n: c[q].src.n } : null }])), sup: (c.suppliers || []).map((s) => s.supplierId).join(","), stat: stat(c), notMet: mandNotMet(c, reqs), optNotMet: (c.checks || []).filter((x) => x.status === "not_met" && ((x.level || (reqs.find((r) => String(r.item) === String(x.item)) || {}).level) === "option")).map((x) => x.item) });
const res = {};
for (const [key, cm] of store.configmatch) { if (process.env.ONLY && !process.env.ONLY.split(",").includes(key)) continue;
  const stored = cm.result, req = store.configreq.get(key) || {};
  let text = "";
  try { text = (await M.hsmtTextOf(key, read)).text; } catch (e) { res[key] = { error: e.message }; continue; }
  const found = await M.sizesFor(key, req.bidName, read);
  const origin0 = M.ORIGIN?.[req.origin] ? req.origin : "all";
  const runs = stored.sizes ? stored.sizes.map((s) => ({ label: s.label, result: s.result, size: found.find((f) => f.cap && s.cap && f.cap.unit === s.cap.unit && Math.abs(f.cap.value - s.cap.value) < 1e-6 && (f.part || "") === (s.part || "")) || null, cap: s.cap })) : [{ label: "", result: stored, size: null, cap: found.length === 1 ? found[0].cap : null }];
  res[key] = { runs: [], text };
  for (const r of runs) {
    if (!r.result) { res[key].runs.push({ label: r.label, error: "no result" }); continue; }
    const one = async (res0) => {
      const result = JSON.parse(JSON.stringify(res0));
      const reqs0 = result.requirements || [];
      const origin = result.originAuto?.origin || result.origin || origin0;
      const o = M.check(result, { hsmtText: text, suppliers, readWeb: M.savedReader({ root: "/nonexistent" }), origin, basis: result.originBasis, sized: !!stored.sizes, sizing: stored.sizes && r.size ? { size: r.size, sizes: found } : null, cap: r.cap || null, stdOther: result.stdOther || null });
      const pre = (o.result.configs || []).map((c) => sum(c, o.result.requirements || []));
      const preFull = JSON.parse(JSON.stringify(o.result.configs || [])); M.rankConfigs(o.result);
      return { result: o.result, pre, preFull, problems: o.problems };
    };
    const a = await one(r.result);
    const entry = { preFull: a.preFull, cfgs: a.result.configs, dropFull: a.result.dropped, label: r.label, stored: (r.result.configs || []).map((c) => sum(c, r.result.requirements || [])), storedDropped: r.result.dropped?.length || 0, pre: a.pre, post: a.result.configs.map((c) => sum(c, a.result.requirements || [])), dropped: (a.result.dropped || []).map((d) => ({ name: d.name, web: !!d.web, composed: !!d.composed, fails: d.fails })), message: a.result.message || "", notes: (a.result.notes || []).filter((n) => /^Đã bỏ|Không còn cấu hình/.test(n)), reqs: (a.result.requirements || []).map((q) => ({ item: q.item, level: q.level, part: q.part, req: String(q.requirement || "").slice(0, 300), quote: String(q.quote || q.hsmtQuote || "").slice(0, 300) })) };
    if (twice) {
      const b = await one(a.result);
      entry.twice = { same: JSON.stringify(b.result.configs.map((c) => [c.engine?.model, c.alternator?.model, c.controller?.model, c.rank])) === JSON.stringify(a.result.configs.map((c) => [c.engine?.model, c.alternator?.model, c.controller?.model, c.rank])), droppedSame: JSON.stringify((b.result.dropped || []).map((d) => d.dkey)) === JSON.stringify((a.result.dropped || []).map((d) => d.dkey)), notesA: a.result.notes?.filter((n) => /^Đã bỏ/.test(n)) || [], notesB: b.result.notes?.filter((n) => /^Đã bỏ/.test(n)) || [], msgSame: (a.result.message || "") === (b.result.message || ""), cfgA: a.result.configs.length, cfgB: b.result.configs.length, droppedA: (a.result.dropped || []).length, droppedB: (b.result.dropped || []).length };
    }
    res[key].runs.push(entry);
  }
}
fs.writeFileSync(out, JSON.stringify(res, null, 1));
console.log("ok", Object.keys(res).length);
