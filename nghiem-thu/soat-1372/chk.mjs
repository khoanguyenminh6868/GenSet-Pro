// Soát #1372: check + rankConfigs main (A) ↔ nhánh (B) trên configmatch. node chk.mjs <A> <B> <cm.json> <out.json>
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [ra, rb, cmFile, outFile] = process.argv.slice(2);
const load = async (repo) => ({ M: await import(pathToFileURL(path.join(path.resolve(repo), "suppliers", "config-bot.mjs")).href), sup: fs.readdirSync(path.join(repo, "suppliers", "cn")).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(repo, "suppliers", "cn", f), "utf8"))) });
const A = await load(ra), B = await load(rb);
const name = (c) => `${c.engine?.model || ""}|${c.alternator?.model || ""}${c.alternator?.fromMaker ? "(hãng)" : ""}|${c.controller?.model || ""}${c.controller?.src?.kind === "maker" ? "(BĐK hãng)" : ""}${c.ctlTwin ? "(bản sao)" : ""}${c.keptFind ? "(TìmNCC)" : ""}${c.composed ? "(ghép)" : ""}`;
const run = ({ M, sup }, on, src, d) => {
  if (on) process.env.GENBID_COMPOSED = "1"; else delete process.env.GENBID_COMPOSED;
  try {
    const hsmtText = [...(src.requirements || []).map((q) => q.quote), ...(src.configs || []).flatMap((c) => (c.checks || []).map((x) => x.hsmtQuote))].filter(Boolean).join("\n");
    const res = JSON.parse(JSON.stringify(src));
    const o = M.check(res, { hsmtText, suppliers: sup, readWeb: () => null, origin: res.originScope === "parts" ? "all" : res.origin || "all", basis: res.originBasis, sized: !!d.data.result.sizes, cap: null, composed: null });
    const pre = o.result.configs.map((c) => c); // trước rankConfigs
    const preN = pre.length;
    const preList = pre.map((c) => ({ c, s: M.scoreOf(c, o.result.requirements || []) }));
    M.rankConfigs(o.result);
    return { o, preN, preList };
  } finally { delete process.env.GENBID_COMPOSED; }
};
const out = [];
for (const d of JSON.parse(fs.readFileSync(cmFile, "utf8"))) {
  const runs = d.data.result.sizes ? d.data.result.sizes.filter((s) => s.result).map((s) => s.result) : [d.data.result];
  runs.forEach((r0, i) => {
    const a = run(A, false, r0, d), aB = run(B, false, r0, d);
    const offSame = JSON.stringify(a.o) === JSON.stringify(aB.o);
    const b = run(B, true, r0, d);
    const b2 = run(B, true, b.o.result, d);
    const reqs = b.o.result.requirements || [];
    const mk = (c) => String(c.engine?.make || "").split("/")[0].trim().toLowerCase();
    const cfg = b.o.result.configs.map((c) => { const s = B.M.scoreOf(c, reqs); return { n: name(c), mk: mk(c), whole: B.M.wholeSupplier(c), s, notMet: s[0] + s[1], keptFind: !!(c.keptFind || c.keptWeb), named: !!c.named }; });
    // Thứ tự: mỗi cặp kề nhau (trừ cặp đôi bản sao / đầu phát hãng) không ngược điểm.
    const cmp = (x, y) => { for (let k = 0; k < x.length; k++) if (x[k] !== y[k]) return x[k] - y[k]; return 0; };
    const inv = [];
    for (let k = 1; k < cfg.length; k++) {
      const p = cfg[k - 1], q = cfg[k];
      const c = cmp(p.s, q.s);
      if (c > 0) inv.push(`#${k}>${k + 1} điểm ngược ${p.n} [${p.s}] trước ${q.n} [${q.s}]`);
      else if (c === 0 && !p.whole && q.whole) inv.push(`#${k}>${k + 1} hoà điểm, ghép trước NCC: ${p.n} trước ${q.n}`);
    }
    const per = new Map(); for (const c of cfg) if (!c.keptFind && !c.named) per.set(c.mk, (per.get(c.mk) || 0) + 1);
    const overCap = [...per].filter(([m, n]) => m && n > B.M.perMakeConfigs(m)).map(([m, n]) => `${m} ${n}/${B.M.perMakeConfigs(m)}`);
    const perE = new Map(); for (const c of cfg) { const e = c.n.split("|")[0]; perE.set(e, (perE.get(e) || 0) + 1); }
    const notes = (b.o.result.notes || []).filter((n) => /^Danh sách \d+ cấu hình|^Không có model NCC nào đạt/.test(n));
    // Sự thật độc lập: có cấu hình NCC trọn bộ (định nghĩa riêng) 0 không đạt trong TẤT CẢ cấu hình trước khi giữ 8?
    const mine = (c) => !c.composed && !["engine", "alternator", "controller"].some((p) => c[p]?.fromMaker || c[p]?.src?.kind === "maker");
    const preWholeClean = b.preList.filter((x) => mine(x.c) && x.s[0] + x.s[1] === 0).map((x) => name(x.c));
    const keptWholeClean = cfg.filter((c) => c.whole && c.notMet === 0).map((c) => c.n);
    const r = { key: d.id, i, nIn: r0.configs.length, preN: b.preN, nMain: a.o.result.configs.length, nOn: cfg.length, nNonFind: cfg.filter((c) => !c.keptFind).length,
      offSame, idem: JSON.stringify(b.o.result) === JSON.stringify(b2.o.result),
      main: a.o.result.configs.map(name), on: cfg.map((c) => `${c.n} [${c.notMet}${c.whole ? ",NCC" : ",ghép"}]`), inv, overCap, maxPerEngine: Math.max(0, ...perE.values()), notes, preWholeClean, keptWholeClean,
      offerNotes: b.o.result.configs.filter((c) => c.controller?.offerNote).map((c) => `${name(c)}: ${c.controller.offerNote}`) };
    out.push(r);
    console.log(JSON.stringify({ key: r.key, i, preN: r.preN, nMain: r.nMain, nOn: r.nOn, offSame, idem: r.idem, inv: inv.length, overCap, notes: notes.length }));
  });
}
fs.writeFileSync(outFile, JSON.stringify(out, null, 1));
