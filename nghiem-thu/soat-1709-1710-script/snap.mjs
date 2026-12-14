// node snap.mjs <worktree> <out.json> [docsFrom.json]
// Dựng bản chuẩn động cơ (standardOf) + danh mục (catalog) của worktree, rồi tính MỌI nhóm động cơ như màn
// (catGroups + catEngSplit của index.html) bằng web/spec-std.js CỦA worktree. Nếu có docsFrom.json: dùng doc của tệp đó
// (bản chuẩn "chưa đăng lại") với mã web của worktree.
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const R = process.argv[2], OUT = process.argv[3], DOCS = process.argv[4];
const SD = path.join(R, "suppliers");
for (const f of ["conversions.js", "catalog.js", "spec-norm.js", "spec-std.js"]) await import(pathToFileURL(path.join(R, "web", f)).href);
const CAT = globalThis.GenbidCatalog, S = globalThis.GenbidSpecStd;
const dir = path.join(SD, "cn");
const list = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"))).filter((s) => s && s.status !== "incomplete");
const built = CAT.build(list);
let docs;
if (DOCS) docs = JSON.parse(fs.readFileSync(DOCS, "utf8")).docs;
else { const { standardOf } = await import(pathToFileURL(path.join(SD, "spec-standard.mjs")).href); docs = standardOf(list, { built }).filter((d) => d.part === "engine"); }
const dmap = new Map(docs.map((d) => [d.key, d]));
const fmt = (n) => String(n);
const slim = (c) => c && { text: c.text, top: c.top, values: c.values.map((v) => ({ label: v.label, n: v.n ?? null, nums: v.nums ?? null, suppliers: Array.isArray(v.suppliers) ? v.suppliers.length : v.suppliers, ids: v.ids ?? null, oneSource: !!v.oneSource, col: v.col ?? null, raw: !!v.raw, conds: v.conds ? v.conds.map((x) => ({ label: x.label, suppliers: x.suppliers })) : null, written: v.written ? v.written.map((w) => w.label) : null })), layouts: c.layouts ? c.layouts.map((l) => l.vi) : null };
const shown = (c) => (c ? [...c.values.flatMap((v) => (v.written ? v.written.map((w) => w.label) : [v.label])), ...(c.layouts || []).map((l) => `bố trí ${l.vi}`)] : []);
const out = { sha: R, engines: {} };
const GN = Object.entries(S.GROUPS).filter(([, g]) => g.part === "engine" && !g.add);
for (const e of built.engines) {
  const d = dmap.get(e.key), mk = new Set(d?.makers || []);
  const rec = { model: e.model, make: e.make || null, hasDoc: !!d, makers: d?.makers || [], makerKeys: d?.makerKeys || [], groups: {}, old: {} };
  for (const g of e.specs || []) if (["engPower", "speed", "disp"].includes(g.key)) rec.old[g.key] = g.values.map((v) => ({ value: v.value, suppliers: v.suppliers }));
  if (d) for (const [name, def] of GN) {
    const std = S.groupOf(name, d.fields, fmt, d.unread);
    if (!std) { rec.groups[name] = null; continue; }
    const sp = S.makerSplit(d.fields, def.fields, mk);
    let split = null;
    if (sp) {
      const any = (o) => Object.keys(o).length > 0;
      const mg = any(sp.mk) ? S.groupOf(name, sp.mk, fmt, null, { part: true }) : null, ng = any(sp.ncc) ? S.groupOf(name, sp.ncc, fmt, d.unread, { part: true }) : null;
      const after = new Set([...shown(mg), ...shown(ng)]);
      const ok = shown(std).every((t) => after.has(t));
      split = ok ? { mk: slim(mg), ncc: slim(ng) } : { fail: shown(std).filter((t) => !after.has(t)) };
    }
    rec.groups[name] = { std: slim(std), split };
  }
  out.engines[e.key] = rec;
}
const items = (d) => ({ power_kwm: d.fields.power_kwm || null, power_hp: d.fields.power_hp || null, speed: d.fields.speed || null, displacement: d.fields.displacement || null });
if (!DOCS) out.docs = docs.map((d) => ({ key: d.key, makers: d.makers, makerKeys: d.makerKeys, unread: d.unread, fields: d.fields, hash: d.hash }));
// nguồn: mọi ô engPower / speed / displacement của catalog
out.cells = [];
for (const e of built.engines) for (const u of e.uses) for (const sp of [...(u.specs || []), ...(u.encSpecs || [])]) if (["engPower", "speed", "displacement"].includes(sp.key)) out.cells.push({ k: e.key, s: u.supplierId, n: u.n, t: u.table ?? null, r: u.row ?? null, key: sp.key, label: sp.label ?? "", value: sp.value });
fs.writeFileSync(OUT, JSON.stringify(out));
console.log(R, Object.keys(out.engines).length, "engines", docs.length, "docs", out.cells.length, "cells");
