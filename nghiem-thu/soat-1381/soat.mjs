// Soát #1381: check + rankConfigs, main (A) ↔ bản gộp (B), cờ tắt và cờ bật, cùng đối số hai phía.
// node soat.mjs <A> <B> <cm.json> <out.json>
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [ra, rb, cmFile, outFile] = process.argv.slice(2);
const load = async (repo) => ({ M: await import(pathToFileURL(path.join(path.resolve(repo), "suppliers", "config-bot.mjs")).href), sup: fs.readdirSync(path.join(repo, "suppliers", "cn")).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(repo, "suppliers", "cn", f), "utf8"))) });
const A = await load(ra), B = await load(rb);
const key = (m) => String(m || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
const name = (c) => `${c.engine?.model || ""}|${c.alternator?.model || ""}${c.alternator?.fromMaker ? "(hãng)" : ""}|${c.controller?.model || ""}${c.controller?.src?.kind === "maker" ? "(BĐK hãng)" : ""}${c.ctlTwin ? "(bản sao)" : ""}${c.keptFind || c.keptWeb ? "(TìmNCC)" : ""}${c.composed ? "(ghép)" : ""}`;
const run = ({ M, sup }, on, src, d) => {
  if (on) process.env.GENBID_COMPOSED = "1"; else delete process.env.GENBID_COMPOSED;
  try {
    const hsmtText = [...(src.requirements || []).map((q) => q.quote), ...(src.configs || []).flatMap((c) => (c.checks || []).map((x) => x.hsmtQuote))].filter(Boolean).join("\n");
    const res = JSON.parse(JSON.stringify(src));
    const o = M.check(res, { hsmtText, suppliers: sup, readWeb: () => null, origin: res.originScope === "parts" ? "all" : res.origin || "all", basis: res.originBasis, sized: !!d.data.result.sizes, cap: null, composed: null });
    M.rankConfigs(o.result);
    return o;
  } finally { delete process.env.GENBID_COMPOSED; }
};
const out = [];
for (const d of JSON.parse(fs.readFileSync(cmFile, "utf8"))) {
  const runs = d.data.result.sizes ? d.data.result.sizes.filter((s) => s.result).map((s) => s.result) : [d.data.result];
  runs.forEach((r0, i) => {
    const id = `${d.id}#${i}`;
    const aOff = JSON.stringify(run(A, false, r0, d)), bOff = JSON.stringify(run(B, false, r0, d));
    const a = run(A, true, r0, d), b = run(B, true, r0, d);
    const reqs = b.result.requirements || [];
    // Cấu hình đầu vào (agent) theo khoá động cơ + BĐK; đầu ra nào không có khoá động cơ trong đầu vào = code tạo.
    const inKeys = new Set((r0.configs || []).map((c) => key(c.engine?.model)));
    const cfg = (o, M) => o.result.configs.map((c) => {
      const s = M.scoreOf(c, o.result.requirements || []);
      const src = (r0.configs || []).find((x) => x.rank === c.agentRank || (key(x.engine?.model) === key(c.engine?.model) && key(x.controller?.model) === key(c.controller?.model)));
      return { n: name(c), s, whole: M.wholeSupplier(c), twin: !!c.ctlTwin, altByCode: !!(c.alternator?.byCode || (c.alternator?.fromMaker && !c.composed)), newEngine: !inKeys.has(key(c.engine?.model)) && !c.keptFind && !c.keptWeb,
        inAlt: src ? `${src.alternator?.model || ""}${src.alternator?.src?.kind === "maker" ? "(hãng)" : ""}` : null,
        offerNote: c.controller?.offerNote || null, lowCtl: c.controller?.lowCtl || null, sheetBelow: c.alternator?.sheetBelow ? c.alternator.sheetBelow.why : null,
        altSheet: (c.checks || []).filter((x) => x.altSheet).map((x) => x.note) };
    });
    out.push({ id, inN: (r0.configs || []).length, offSame: aOff === bOff, offLen: [aOff.length, bOff.length],
      onA: cfg(a, A.M), onB: cfg(b, B.M), notesA: a.result.notes, notesB: b.result.notes, probA: a.problems, probB: b.problems, makerAltA: a.result.makerAlt, makerAltB: b.result.makerAlt });
    console.error(id, aOff === bOff ? "off=" : "OFF KHÁC", a.result.configs.length, "→", b.result.configs.length);
  });
}
fs.writeFileSync(outFile, JSON.stringify(out, null, 1));
