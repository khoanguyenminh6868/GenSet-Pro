// check + rankConfigs CỜ BẬT: main (PR 2) ↔ nhánh PR 3, 24 lượt configmatch. node chk-on2.mjs <main> <nhánh> <cm.json> <out.json>
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [ra, rb, cmFile, outFile] = process.argv.slice(2);
const load = async (repo) => ({ M: await import(pathToFileURL(path.join(path.resolve(repo), "suppliers", "config-bot.mjs")).href), sup: fs.readdirSync(path.join(repo, "suppliers", "cn")).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(repo, "suppliers", "cn", f), "utf8"))) });
const A = await load(ra), B = await load(rb);
const name = (c) => `${c.engine?.model || ""}|${c.alternator?.model || ""}${c.alternator?.fromMaker ? "(hãng)" : ""}|${c.controller?.model || ""}${c.controller?.src?.kind === "maker" ? "(hãng)" : ""}${c.ctlTwin ? "(bản sao)" : ""}${c.keptFind ? "(TìmNCC)" : ""}`;
const out = [];
process.env.GENBID_COMPOSED = "1";
for (const d of JSON.parse(fs.readFileSync(cmFile, "utf8"))) {
  const runs = d.data.result.sizes ? d.data.result.sizes.filter((s) => s.result).map((s) => s.result) : [d.data.result];
  runs.forEach((r0, i) => {
    const hsmtText = [...(r0.requirements || []).map((q) => q.quote), ...(r0.configs || []).flatMap((c) => (c.checks || []).map((x) => x.hsmtQuote))].filter(Boolean).join("\n");
    const one = ({ M, sup }, src) => { const res = JSON.parse(JSON.stringify(src)); const o = M.check(res, { hsmtText, suppliers: sup, readWeb: () => null, origin: res.originScope === "parts" ? "all" : res.origin || "all", basis: res.originBasis, sized: !!d.data.result.sizes, cap: null, composed: null }); M.rankConfigs(o.result); return o; };
    const a = one(A, r0), b = one(B, r0), b2 = one(B, b.result);
    const sc = (M, res) => res.configs.map((c) => { const s = M.scoreOf(c, res.requirements || []); return s[0] + s[1]; });
    const r = { key: d.id, i, nA: a.result.configs.length, nB: b.result.configs.length,
      A: a.result.configs.map(name), B: b.result.configs.map(name), kdA: sc(A.M, a.result), kdB: sc(B.M, b.result),
      wholeA: a.result.configs.filter(A.M.wholeSupplier).length, wholeB: b.result.configs.filter(B.M.wholeSupplier).length,
      notesA: (a.result.notes || []).filter((n) => /^Danh sách|^Không có model NCC/.test(n)), notesB: (b.result.notes || []).filter((n) => /^Danh sách|^Không có model NCC/.test(n)),
      offerB: b.result.configs.map((c, j) => c.controller?.offerNote ? `#${j + 1} ${c.controller.offerNote}` : null).filter(Boolean),
      sheetB: b.result.configs.map((c, j) => (c.checks || []).filter((x) => x.altSheet).map((x) => `#${j + 1} ${c.alternator.model}: ${x.note}${x.altSheetWas ? ` [agent: ${x.altSheetWas.status}]` : " [code thêm]"}`)).flat(),
      makerAltA: a.result.configs.map((c, j) => c.alternator?.fromMaker ? `#${j + 1} ${c.alternator.model}${c.alternator.was ? ` thay ${c.alternator.was.model}` : " thêm"}` : null).filter(Boolean),
      probB: b.problems.filter((p) => /tờ hãng chỉ ở cấu hình ghép/.test(p)),
      same: JSON.stringify(a.result) === JSON.stringify(b.result),
      idem: JSON.stringify(b.result) === JSON.stringify(b2.result) };
    out.push(r); console.log(`${r.key}#${i} A${r.nA} B${r.nB} same=${r.same} idem=${r.idem} whole ${r.wholeA}->${r.wholeB}`);
  });
}
fs.writeFileSync(outFile, JSON.stringify(out, null, 1));
