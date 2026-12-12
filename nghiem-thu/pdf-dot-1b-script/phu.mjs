// node phu.mjs <worktree> <id...> — độ phủ trường bắt buộc của doc tổ máy (cách tính của khao-sat/do-phu.mjs), chỉ các NCC nêu.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const [, , wt, ...ids] = process.argv;
const ROOT = path.join(wt, "suppliers");
const { standardOf } = await import(pathToFileURL(path.join(ROOT, "spec-standard.mjs")).href);
const FIELDS = JSON.parse(fs.readFileSync(path.join(ROOT, "spec-fields.json"), "utf8")).parts.genset;
const req = FIELDS.filter((f) => f.req).map((f) => f.id);
const dir = path.join(ROOT, "cn");
const recs = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")));
const docs = standardOf(recs).filter((d) => d.part === "genset");
const hv = (v) => v != null && !(Array.isArray(v) && v.length === 0);
const has = (v) => (Array.isArray(v) ? v.some((e) => hv(e && typeof e === "object" && "value" in e ? e.value : e)) : hv(v));
const out = {};
for (const d of docs) {
  const ms = Array.isArray(d.models) ? d.models : Object.entries(d.models || {}).map(([k, v]) => ({ key: k, ...v }));
  for (const m of ms) {
    const id = d.supplier || d.supplierId || d.id;
    if (!ids.includes(id)) continue;
    const o = out[id] || (out[id] = { models: 0, fields: {} });
    o.models++;
    for (const f of req) if (has((m.fields || {})[f])) o.fields[f] = (o.fields[f] || 0) + 1;
  }
}
for (const id of ids) { const o = out[id] || { models: 0, fields: {} }; console.log(`${id}\tmodel ${o.models}\ttrường có ${Object.keys(o.fields).length}/${req.length}\t${req.map((f) => `${f}:${o.fields[f] || 0}`).join(" ")}`); }
