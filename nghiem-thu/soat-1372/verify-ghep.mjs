// Soát #1372: từng cấu hình ghép trong các thư mục lượt prep đã giữ: dòng nguồn có nguyên văn trong danh mục, đầu phát không nằm trên
// dòng nào của chính động cơ, kVA đầu phát theo tờ hãng ≥ cỡ, BĐK theo tờ hãng có fact. node verify-ghep.mjs <repo> <dir…>
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [repo, ...dirs] = process.argv.slice(2);
await import(pathToFileURL(path.join(path.resolve(repo), "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const d = path.join(repo, "suppliers", "cn");
const sup = fs.readdirSync(d).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(fs.readFileSync(path.join(d, f), "utf8")));
const built = C.build(sup.filter((s) => s.status !== "incomplete")), sq = (x) => String(x || "").toLowerCase().replace(/[^a-z0-9]/g, "");
const raw = new Map(sup.map((s) => [s.id, JSON.stringify(s)]));
const useOf = (supplierId, n, line) => {
  for (const e of built.engines) for (const u of e.uses) if (u.supplierId === supplierId && u.n === n && u.line === line) return { e, u };
  return null;
};
const rows = [];
for (const dir of dirs) {
  if (!fs.existsSync(path.join(dir, "meta.json")) || !fs.existsSync(path.join(dir, "catalog.md"))) continue;
  const meta = JSON.parse(fs.readFileSync(path.join(dir, "meta.json"), "utf8"));
  const comp = fs.existsSync(path.join(dir, "composed.json")) ? JSON.parse(fs.readFileSync(path.join(dir, "composed.json"), "utf8")) : [];
  const md = fs.readFileSync(path.join(dir, "catalog.md"), "utf8");
  const cap = meta.cap?.value, key = (fs.readFileSync(path.join(dir, "prompt.md"), "utf8").match(/IB26\d{8}/) || [path.basename(dir)])[0];
  for (const c of comp) {
    const prob = [];
    const eu = useOf(c.engine.src.supplierId, c.engine.src.n, c.engine.src.line);
    if (!eu) prob.push("dòng động cơ không có trong danh mục");
    else if (!sq(eu.u.line + " " + (eu.u.other || "")).includes(sq(c.engine.model)) && C.keyOf(eu.e.model) !== C.keyOf(c.engine.model)) prob.push("dòng động cơ không ghi model");
    // Đầu phát
    const a = c.alternator;
    if (a.src.kind === "catalog") {
      const au = useOf(a.src.supplierId, a.src.n, a.src.line);
      if (!au) prob.push("dòng đầu phát không có trong danh mục");
      else if (!sq(au.u.line).includes(sq(a.model))) prob.push("dòng đầu phát không ghi model");
    } else if (!(raw.get(a.src.supplierId) || "").includes(a.model.split(" ")[0])) prob.push(`tờ hãng đầu phát ${a.src.supplierId} không có model`);
    // L2: đầu phát trên một dòng của chính động cơ (mọi NCC, gồm bảng một model)
    const e = built.engines.find((y) => y.key === C.keyOf(c.engine.model));
    const same = (e?.uses || []).filter((u) => sq([u.line, u.other, ...(u.lines?.rows || []), ...(Array.isArray(u.lines) ? u.lines : [])].join(" ")).includes(sq(a.model)));
    if (same.length) prob.push(`đầu phát trên dòng của chính động cơ: ${same.slice(0, 2).map((u) => `${u.supplierId}[${u.n}]`).join(",")}`);
    // kVA tờ hãng trong catalog.md
    const block = md.split(`### ${c.composedId}: `)[1]?.split("\n### ")[0] || "";
    const altLine = block.split("\n").find((l) => l.startsWith("- alternator:")) || "";
    const kva = [...altLine.matchAll(/tờ hãng:?\s*([\d.,]+)\s*kVA/g)].map((m) => +m[1].replace(",", "."));
    if (!kva.length && !a.fromMaker) prob.push("không có câu kVA tờ hãng");
    else if (kva.length && cap && meta.cap?.unit === "kVA" && Math.max(...kva) < cap) prob.push(`kVA tờ hãng ${kva} < ${cap}`);
    // BĐK
    const ct = c.controller;
    if (ct?.src?.kind === "maker" && !(raw.get(ct.src.supplierId) || "").includes(ct.model.replace(/ MK.*$/, ""))) prob.push("BĐK tờ hãng không có model");
    if (ct?.src?.kind === "controller" && !sq(ct.src.line).includes(sq(ct.model).replace(/mkii$/, ""))) prob.push("dòng BĐK NCC không ghi model");
    rows.push([path.basename(dir),`${cap}${meta.cap?.unit || ""}`, c.composedId, `${c.engine.model} (${c.engine.make || "?"}) ${c.engine.src.supplierId}[${c.engine.src.n}]`, `${a.model} ${a.fromMaker ? "[tờ hãng]" : `[NCC ${a.src.supplierId}]`}`, ct ? `${ct.model} [${ct.src.kind === "maker" ? "tờ hãng" : `NCC ${ct.src.supplierId}`}]` : "", kva.join("/"), prob.join("; ") || "OK"].join("\t"));
  }
}
console.log(rows.join("\n"));
