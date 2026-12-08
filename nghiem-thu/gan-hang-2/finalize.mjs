// node finalize.mjs <repo> <cls.json> <out-dir>
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const [REPO, CLS, OUTD] = process.argv.slice(2);
await import(pathToFileURL(path.join(REPO, "web", "catalog.js")).href);
const CAT = globalThis.GenbidCatalog;
const dir = path.join(REPO, "suppliers", "cn");
const sups = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")));
const byId = new Map(sups.map((s) => [s.id, s]));
const built = CAT.build(sups);
const known = { engine: new Map(), alternator: new Map() }, anyKey = { engine: new Set(), alternator: new Set() };
for (const [part, list] of [["engine", built.engines], ["alternator", built.alternators]]) for (const e of list) { anyKey[part].add(e.key); if (e.make) known[part].set(e.key, { model: e.model, make: e.make, n: e.suppliers.length }); }
const usesOf = new Map();
for (const [part, list] of [["engine", built.engines], ["alternator", built.alternators]]) for (const e of list) usesOf.set(`${part}|${e.key}`, e);
const data = JSON.parse(fs.readFileSync(CLS, "utf8"));
const strip = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "");
const ROLE = { engine: "engine_maker", alternator: "alternator_maker" };
const makerOf = (part, brand, makerId) => {
  if (makerId) { const s = byId.get(makerId); return `${s.id} ${s.website || ""}`.trim(); }
  const n = strip(brand);
  if (!n) return "cần tạo hồ sơ hãng";
  const mk = sups.filter((s) => s.role === ROLE[part]);
  const ex = (s) => [s.id, s.names?.en, s.names?.vi, s.names?.zh, s.short].map(strip).filter(Boolean);
  const hit = mk.find((s) => ex(s).includes(n)) || mk.find((s) => n.length >= 4 && strip(s.id).startsWith(n));
  return hit ? `${hit.id} ${hit.website || ""}`.trim() : "cần tạo hồ sơ hãng";
};
const JUNK = (m) => !/[A-Za-z]/.test(m) || /[℃，]|cSt|\bCSA\b|\bIEC|\bNEMA|series/i.test(m) || /,\s/.test(m) || m.length > 30;
// biến thể gõ: O↔0, I↔1, đảo hai ký tự kề
const variants = (k) => {
  const out = new Set(), sw = { O: "0", 0: "O", I: "1", 1: "I", L: "1" };
  for (let i = 0; i < k.length; i++) { if (sw[k[i]]) out.add(k.slice(0, i) + sw[k[i]] + k.slice(i + 1)); if (i + 1 < k.length && k[i] !== k[i + 1] && !(/\d/.test(k[i]) && /\d/.test(k[i + 1]))) out.add(k.slice(0, i) + k[i + 1] + k[i] + k.slice(i + 2)); }
  out.delete(k);
  return [...out];
};
const alpha = (s) => (String(s || "").toUpperCase().match(/^[A-Z]{2,}/) || [""])[0];
const mdCache = new Map();
const lineNo = (v) => {
  if (/sources\//.test(v.ref) || !v.sid || !v.n) return "";
  const f = path.join(REPO, "suppliers", "sources", v.sid, `${v.n}.md`);
  if (!mdCache.has(f)) mdCache.set(f, fs.existsSync(f) ? fs.readFileSync(f, "utf8").split("\n") : null);
  const L = mdCache.get(f);
  if (!L) return ` (sources/${v.sid}/${v.n}.md không có)`;
  const q = String(v.quote).split(" ¶ ").map((x) => x.replace(/^.*← /, "").trim()).find((x) => x.length > 5 && L.some((l) => l.includes(x)));
  const i = q ? L.findIndex((l) => l.includes(q)) : -1;
  return i >= 0 ? ` (sources/${v.sid}/${v.n}.md dòng ${i + 1})` : ` (sources/${v.sid}/${v.n}.md)`;
};
const rows = [];
for (const o of data) {
  const e = usesOf.get(`${o.part}|${o.key}`);
  let group = o.verdict, sub = "", note = "";
  const other = o.part === "engine" ? "alternator" : "engine";
  const GENERIC = /^(STC|ST|TFW2?|TZH|T2|TFDW|STF)[\s-]?\d/i;
  if (o.part === "alternator" && GENERIC.test(o.model.trim()) && group !== "không rõ") { group = "không rõ"; sub = "tên dòng chung nhiều xưởng dùng (STC / ST / TFW2 / TZH)"; note = "bằng chứng: " + o.groups.map((g) => g.names.join("/")).join(", "); }
  else if (JUNK(o.model)) { group = "không rõ"; sub = "mã số trơn / tên dòng (Series) / chuỗi không phải mã"; }
  else if (anyKey[other].has(o.key) && (known[other].has(o.key) || (usesOf.get(`${other}|${o.key}`)?.suppliers.length || 0) >= o.so_ncc)) { group = "không rõ"; sub = `đảo vai (mã là ${other === "engine" ? "động cơ" : "đầu phát"} ở NCC khác${known[other].has(o.key) ? ", hãng " + known[other].get(o.key).make : ""})`; }
  if (group === "không rõ" && !sub) {
    const typo = variants(o.key).map((v) => known[o.part].get(v) && { v, ...known[o.part].get(v) }).filter(Boolean);
    const sids = new Set(e ? e.suppliers : o.ids);
    const s0 = sids.size === 1 ? byId.get([...sids][0]) : null;
    const ownName = s0 && [s0.id.split("-")[0], ...(s0.names?.en || "").split(/\s+/).slice(0, 1)].map(strip).filter((t) => t.length >= 4).some((t) => strip(o.model).includes(t));
    const gensetPre = e && sids.size === 1 && e.uses.some((u) => u.genset && alpha(u.genset) && alpha(u.genset) === alpha(o.model)) ;
    const isGenset = e && e.uses.some((u) => u.genset && CAT.keyOf(u.genset) === o.key);
    if (typo.length) { sub = "mã viết lệch / gõ sai của model đã có (chỉ đề xuất, không gộp)"; note = typo.map((t) => `≈ ${t.model} (${t.make}, ${t.n} NCC)`).join("; "); }
    else if (s0 && (ownName || gensetPre || isGenset)) { sub = "tên NCC tự đặt (mã tổ máy / mã nội bộ)"; note = ownName ? `mã chứa tên NCC ${s0.id}` : isGenset ? "mã trùng tên tổ máy" : `cùng tiền tố "${alpha(o.model)}" với tên tổ máy của ${s0.id}`; }
    else sub = "còn lại";
  }
  if (o.part === "alternator" && GENERIC.test(o.model.trim()) && !sub) sub = "tên dòng chung nhiều xưởng dùng (STC / ST / TFW2 / TZH)";
  if (group === "gán được") sub = [...new Set(o.groups[0].items.map((v) => v.via))].join(" + ");
  if (group === "mâu thuẫn") { sub = `mức ${["", "tên trang", "tiêu đề cột / hãng tự SX", "dòng bảng / dòng nguồn"][o.top]}`; note = o.groups.map((g) => `${g.names.join("/")}: ${g.ncc} NCC`).join(" ↔ "); }
  if (group === "gán được" && o.lower.length) note = "mức thấp hơn ghi khác: " + [...new Set(o.lower.map((v) => `${v.brand} (${v.via}, ${v.sid})`))].slice(0, 4).join("; ");
  if (group === "gán được" && o.catConflict) note = (note ? note + " | " : "") + "catalog đang mâu thuẫn ở mức tên trang: " + o.catConflict.map((c) => `${c.name} ${c.suppliers}`).join(", ");
  const items = group === "không rõ" ? [] : o.groups.flatMap((g) => g.items);
  const refs = [...new Set(items.map((v) => `${v.brand}: ${v.ref}${lineNo(v)}`))].slice(0, 4).join(" ; ");
  const quote = items.length ? String(items[0].quote).replace(/\s+/g, " ").replace(/\t/g, " ").slice(0, 220) : "";
  const brand = group === "gán được" ? o.brand.replace(/[“”]/g, "") : "";
  const makerId = group === "gán được" ? items.find((v) => v.maker)?.maker : null;
  rows.push({ type: o.part, model: o.model, key: o.key, group, sub, brand, mien: group === "gán được" ? makerOf(o.part, brand, makerId) : "", so_ncc: o.so_ncc, refs, quote, note });
}
fs.mkdirSync(OUTD, { recursive: true });
const tsv = (r) => r.map((c) => String(c ?? "").replace(/[\t\n\r]+/g, " ")).join("\t");
fs.writeFileSync(path.join(OUTD, "gan-hang.tsv"), [tsv(["type", "model", "khoa", "nhom", "nhom_con", "hang", "mien_hang", "so_ncc", "nguon", "trich_nguyen_van", "ghi_chu"]),
  ...rows.map((r) => tsv([r.type, r.model, r.key, r.group, r.sub, r.brand, r.mien, r.so_ncc, r.refs, r.quote, r.note]))].join("\n") + "\n");
const gd = rows.filter((r) => r.group === "gán được").sort((a, b) => b.so_ncc - a.so_ncc || a.type.localeCompare(b.type));
fs.writeFileSync(path.join(OUTD, "danh-sach-gan-hang.tsv"), [tsv(["type", "model", "hang", "mien_hang", "so_ncc"]), ...gd.map((r) => tsv([r.type, r.model, r.brand, r.mien, r.so_ncc]))].join("\n") + "\n");
fs.writeFileSync(path.join(OUTD, "rows.json"), JSON.stringify(rows));
const c = {};
for (const r of rows) { const k = `${r.type}\t${r.group}\t${r.group === "gán được" ? "" : r.sub}`; c[k] = (c[k] || 0) + 1; }
console.log(Object.entries(c).sort().map(([k, v]) => `${v}\t${k}`).join("\n"));
