// Đo việc C (ctl-hsmt-c): chạy lại `check` + rankConfigs trên MỌI kết quả Gợi ý cấu hình đã lưu (configmatch), hai lần: không bản
// chuẩn BĐK (y main) và có bản chuẩn BĐK (ctlStd), rồi liệt kê MỌI lá check bộ điều khiển đổi (trạng thái / trích dẫn) + thứ hạng.
//   node check-all.mjs <repo nhánh> <configmatch.json> <ctlall.json> <out.tsv> [<out.json>]
// configmatch.json: /api/requests?kind=docs&coll=configmatch&ids=… (đọc qua proxy, không header Authorization).
// ctlall.json: dumpall.mjs (doc bản chuẩn BĐK dựng tại chỗ từ suppliers/cn của cùng repo).
// Chữ HSMT không có ở cloud: hsmtText = nối mọi câu trích HSMT của kết quả (yêu cầu + check), nên kiểm câu trích HSMT luôn qua ở CẢ
// HAI lần (trung tính cho phép so). NCC: mọi bản ghi suppliers/cn (không incomplete).
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [repo, cmFile, ctlFile, outTsv, outJson] = process.argv.slice(2);
const CB = await import(pathToFileURL(path.join(repo, "suppliers", "config-bot.mjs")).href);
const dir = path.join(repo, "suppliers", "cn");
const suppliers = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"))).filter((s) => s && s.status !== "incomplete");
const ctlStd = new Map(JSON.parse(fs.readFileSync(ctlFile, "utf8")).map((d) => [d.key, d.fields]));
const cm = JSON.parse(fs.readFileSync(cmFile, "utf8"));
const norm = (s) => String(s || "").normalize("NFC").toLowerCase().replace(/\s+/g, " ").trim();
const runs = [];
for (const d of cm) {
  const r = d.data.result;
  if (r.sizes) r.sizes.forEach((s, i) => runs.push({ id: d.id, size: String(s.kva || s.label || i), at: d.data.at, result: s.result }));
  else runs.push({ id: d.id, size: "", at: d.data.at, result: r });
}
const quotesOf = (res) => [...(res.requirements || []).map((q) => q.quote), ...(res.configs || []).flatMap((c) => (c.checks || []).flatMap((x) => [x.hsmtQuote, ...(x.parts || []).map((p) => p.hsmtQuote)]))].filter(Boolean).join("\n");
const leaves = (res) => {
  const out = new Map(), reqs = res.requirements || [];
  (res.configs || []).forEach((c) => {
    for (const x of c.checks || []) {
      if (x.part !== "controller") continue;
      const code = reqs.find((q) => norm(q.item) === norm(x.item))?.code || x.code || "";
      for (const p of x.parts?.length ? x.parts : [x]) {
        const k = `${c.engine?.model || ""}|${c.alternator?.model || ""}|${c.controller?.model || ""}${c.ctlTwin ? "(bản sao)" : ""}|${x.item}|${x.parts?.length ? p.item : ""}`;
        out.set(k, { rank: c.rank, ctl: `${c.controller?.make || ""} ${c.controller?.model || ""}`.trim(), twin: !!c.ctlTwin, code, item: x.item, part: x.parts?.length ? p.item : "",
          req: x.requirement || "", status: p.status, offered: p.offered || "", quote: p.sourceQuote || "", note: p.note || "", ctlStd: p.ctlStd || null, group: x.parts?.length ? x.status : "" });
      }
    }
  });
  return out;
};
const rows = [["tbmt", "co", "hang", "bdk", "ban_sao", "ma", "muc", "phan", "yeu_cau", "truoc", "sau", "nhom_truoc", "nhom_sau", "da_chao", "trich_dan_sau", "ghi_chu_sau"].join("\t")];
const summary = [];
const clean = (s) => String(s ?? "").replace(/[\t\n\r]+/g, " ").slice(0, 300);
for (const u of runs) {
  const hsmtText = quotesOf(u.result);
  // Lượt HSMT chỉ đòi động cơ / đầu phát / BĐK hãng G7 (originScope "parts"): check đọc phạm vi đó từ chữ HSMT (không có ở cloud) →
  // truyền origin "all" (phạm vi "parts" cũng không lọc NCC theo nước), không thì check bỏ mọi cấu hình của NCC Trung Quốc.
  const origin = u.result.originScope === "parts" ? "all" : u.result.origin || "all";
  const one = (src, std) => {
    const res = JSON.parse(JSON.stringify(src));
    const out = CB.check(res, { hsmtText, suppliers, readWeb: () => null, origin, basis: res.originBasis, sized: !!u.size, cap: null, ...(std ? { ctlStd: std } : {}) });
    CB.rankConfigs(out.result);
    return out.result;
  };
  const a = one(u.result, null), b = one(u.result, ctlStd);
  // Lũy đẳng: check lần nữa trên kết quả phải ra y hệt (cả không bản chuẩn: đối chứng của chính main).
  const same = (x, y) => JSON.stringify([...leaves(x)]) === JSON.stringify([...leaves(y)]) && JSON.stringify(x.configs.map((c) => c.engine?.model + c.controller?.model)) === JSON.stringify(y.configs.map((c) => c.engine?.model + c.controller?.model));
  const idem = same(one(b, ctlStd), b), idemMain = same(one(a, null), a);
  const la = leaves(a), lb = leaves(b);
  let changed = 0;
  for (const [k, y] of lb) {
    const x = la.get(k);
    if (x && x.status === y.status && x.quote === y.quote && x.offered === y.offered) continue;
    changed++;
    rows.push([u.id, u.size, y.rank, y.ctl, y.twin ? "có" : "", y.code, y.item, y.part, clean(y.req), x ? x.status : "(không có)", y.status, x ? x.group : "", y.group, clean(y.offered), clean(y.quote), clean(y.note)].map(clean).join("\t"));
  }
  for (const k of la.keys()) if (!lb.has(k)) { changed++; rows.push([u.id, u.size, "", "", "", "", k, "", "", la.get(k).status, "(mất)", "", "", "", "", ""].join("\t")); }
  const rankA = a.configs.map((c) => `${c.engine?.model}|${c.controller?.model}${c.ctlTwin ? "*" : ""}`), rankB = b.configs.map((c) => `${c.engine?.model}|${c.controller?.model}${c.ctlTwin ? "*" : ""}`);
  summary.push({ id: u.id, size: u.size, at: u.at, leaves: lb.size, changed, idem, idemMain, rankSame: JSON.stringify(rankA) === JSON.stringify(rankB), rankA, rankB,
    scoreA: a.configs.map((c) => CB.scoreOf(c, a.requirements).join(",")), scoreB: b.configs.map((c) => CB.scoreOf(c, b.requirements).join(",")) });
  console.error(`${u.id} ${u.size}: ${lb.size} lá, đổi ${changed}, lũy đẳng ${idem} (main ${idemMain}), hạng ${JSON.stringify(rankA) === JSON.stringify(rankB) ? "giữ" : "ĐỔI"}`);
}
fs.writeFileSync(outTsv, rows.join("\n") + "\n");
if (outJson) fs.writeFileSync(outJson, JSON.stringify(summary, null, 1));
