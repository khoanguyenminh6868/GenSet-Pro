// Đo goi-y-cham-muc-mo: check + rankConfigs gốc ↔ nhánh trên MỌI kết quả Gợi ý đã lưu (configmatch), như
// nghiem-thu/ctl-hsmt-c/check-all.mjs (hsmtText = câu trích HSMT, readWeb null, không ctlStd, GENBID_STD_ENGINE=0).
//   node check-all.mjs <repo gốc> <repo nhánh> <cm.json> <out.tsv> <out.json>
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [baseRepo, branchRepo, cmFile, outTsv, outJson] = process.argv.slice(2);
const A = await import(pathToFileURL(path.join(baseRepo, "suppliers", "config-bot.mjs")).href);
const B = await import(pathToFileURL(path.join(branchRepo, "suppliers", "config-bot.mjs")).href);
const load = (repo) => { const d = path.join(repo, "suppliers", "cn"); return fs.readdirSync(d).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(d, f), "utf8"))).filter((s) => s && s.status !== "incomplete"); };
const supA = load(baseRepo), supB = load(branchRepo);
const cm = JSON.parse(fs.readFileSync(cmFile, "utf8"));
const runs = [];
for (const d of cm) {
  const r = d.data.result;
  if (r.sizes) r.sizes.forEach((s, i) => s.result && runs.push({ id: d.id, size: String(s.kva || s.label || i), result: s.result }));
  else runs.push({ id: d.id, size: "", result: r });
}
const quotesOf = (res) => [...(res.requirements || []).map((q) => q.quote), ...(res.configs || []).flatMap((c) => (c.checks || []).flatMap((x) => [x.hsmtQuote, ...(x.parts || []).map((p) => p.hsmtQuote)]))].filter(Boolean).join("\n");
const name = (c) => `${c.engine?.model || ""}|${c.alternator?.model || ""}${c.alternator?.fromMaker ? "(hãng)" : ""}|${c.controller?.model || ""}${c.ctlTwin ? "(bản sao)" : ""}`;
const leaves = (c) => (c.checks || []).flatMap((x) => (x.parts?.length ? x.parts.map((p) => [`${x.item}/${p.item}`, p.status, !!p.openedByCode]) : [[x.item, x.status, !!x.openedByCode]]));
const rows = [["tbmt", "co", "hang_goc", "hang_nhanh", "cau_hinh", "diem_goc", "diem_nhanh", "chua_cham", "la_doi_trang_thai"].join("\t")];
const summary = [];
for (const u of runs) {
  const hsmtText = quotesOf(u.result);
  const origin = u.result.originScope === "parts" ? "all" : u.result.origin || "all";
  const one = (M, sup, src) => { const res = JSON.parse(JSON.stringify(src)); const out = M.check(res, { hsmtText, suppliers: sup, readWeb: () => null, origin, basis: res.originBasis, sized: !!u.size, cap: null }); M.rankConfigs(out.result); return out.result; };
  const a = one(A, supA, u.result), b = one(B, supB, u.result), b2 = one(B, supB, b);
  const idem = JSON.stringify(b2.configs.map((c) => [name(c), leaves(c)])) === JSON.stringify(b.configs.map((c) => [name(c), leaves(c)]));
  const ra = a.configs.map(name), rb = b.configs.map(name);
  let leafChanged = 0;
  for (const c of b.configs) {
    const ca = a.configs.find((x) => name(x) === name(c));
    const la = new Map((ca ? leaves(ca) : []).map((l) => [l[0], l[1]]));
    const diff = leaves(c).filter((l) => la.get(l[0]) !== l[1]).length + (ca ? leaves(ca).filter((l) => !leaves(c).some((m) => m[0] === l[0])).length : 0);
    leafChanged += diff;
    rows.push([u.id, u.size, ca ? a.configs.indexOf(ca) + 1 : "-", b.configs.indexOf(c) + 1, name(c), ca ? A.scoreOf(ca, a.requirements).join(",") : "-", B.scoreOf(c, b.requirements).join(","), c.openCount || 0, diff].join("\t"));
  }
  for (const c of a.configs) if (!rb.includes(name(c))) rows.push([u.id, u.size, a.configs.indexOf(c) + 1, "-", name(c), A.scoreOf(c, a.requirements).join(","), "-", "", ""].join("\t"));
  const open = b.configs.reduce((s, c) => s + (c.openCount || 0), 0);
  summary.push({ id: u.id, size: u.size, n: b.configs.length, open, openCfg: b.configs.filter((c) => c.openCount).length, rankSame: JSON.stringify(ra) === JSON.stringify(rb), setSame: JSON.stringify([...ra].sort()) === JSON.stringify([...rb].sort()), ra, rb, leafChanged, idem });
  console.error(`${u.id} ${u.size}: ${b.configs.length} cấu hình, ${open} mục chưa chấm ở ${b.configs.filter((c) => c.openCount).length} cấu hình, hạng ${JSON.stringify(ra) === JSON.stringify(rb) ? "giữ" : "ĐỔI"}, lá đổi ${leafChanged}, lũy đẳng ${idem}`);
}
fs.writeFileSync(outTsv, rows.join("\n") + "\n");
fs.writeFileSync(outJson, JSON.stringify(summary, null, 1));
