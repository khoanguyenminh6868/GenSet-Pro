// node check-dump.mjs <repo> <configmatch.json> <ctlall.json|-> <out.json>
// Như ctl-hsmt-c/check-all.mjs nhưng chạy MỘT lần (có bản chuẩn BĐK của chính repo, cờ GENBID_STD_CTL bật) và ghi MỌI lá check
// (mọi phần: động cơ / đầu phát / BĐK / chung) + hạng + điểm, để so hai cây.
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [repo, cmFile, ctlFile, out] = process.argv.slice(2);
const CB = await import(pathToFileURL(path.join(repo, "suppliers", "config-bot.mjs")).href);
const dir = path.join(repo, "suppliers", "cn");
const suppliers = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"))).filter((s) => s && s.status !== "incomplete");
const ctlStd = ctlFile === "-" ? null : new Map(JSON.parse(fs.readFileSync(ctlFile, "utf8")).map((d) => [d.key, d.fields]));
const cm = JSON.parse(fs.readFileSync(cmFile, "utf8"));
const runs = [];
for (const d of cm) {
  const r = d.data.result;
  if (r.sizes) r.sizes.forEach((s, i) => runs.push({ id: d.id, size: String(s.kva || s.label || i), result: s.result }));
  else runs.push({ id: d.id, size: "", result: r });
}
const quotesOf = (res) => [...(res.requirements || []).map((q) => q.quote), ...(res.configs || []).flatMap((c) => (c.checks || []).flatMap((x) => [x.hsmtQuote, ...(x.parts || []).map((p) => p.hsmtQuote)]))].filter(Boolean).join("\n");
const res = [];
for (const u of runs) {
  const hsmtText = quotesOf(u.result);
  const origin = u.result.originScope === "parts" ? "all" : u.result.origin || "all";
  const r = JSON.parse(JSON.stringify(u.result));
  const o = CB.check(r, { hsmtText, suppliers, readWeb: () => null, origin, basis: r.originBasis, sized: !!u.size, cap: null, ...(ctlStd ? { ctlStd } : {}) });
  CB.rankConfigs(o.result);
  const leaves = {};
  for (const c of o.result.configs || []) {
    const ck = `${c.engine?.model || ""}|${c.alternator?.model || ""}|${c.controller?.model || ""}${c.ctlTwin ? "*" : ""}`;
    for (const x of c.checks || []) for (const p of x.parts?.length ? x.parts : [x]) {
      const k = `${ck}|${x.part}|${x.item}|${x.parts?.length ? p.item : ""}`;
      leaves[k] = { status: p.status, offered: p.offered || "", quote: p.sourceQuote || "", note: p.note || "", group: x.parts?.length ? x.status : "", rank: c.rank };
    }
  }
  res.push({ id: u.id, size: u.size, configs: (o.result.configs || []).map((c) => `${c.engine?.model}|${c.alternator?.model}|${c.controller?.model}${c.ctlTwin ? "*" : ""}`),
    scores: (o.result.configs || []).map((c) => CB.scoreOf(c, o.result.requirements).join(",")), problems: (o.problems || []).length, leaves });
  process.stderr.write(".");
}
fs.writeFileSync(out, JSON.stringify(res));
console.error(`\n${runs.length} lượt`);
