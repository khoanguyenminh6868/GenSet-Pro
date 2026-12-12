// Độ phủ thông số tổ máy theo từng NCC (đầu vào của khảo sát PDF): node khao-sat/do-phu.mjs > khao-sat/do-phu-ncc.json
// Cách tính như nghiem-thu/do-phu-to-may-1212.md (nhánh dieu-phoi): standardOf trên mọi suppliers/cn/*.json, doc
// part === "genset", trường "có" = có ít nhất một ứng viên value khác null / không phải mảng rỗng.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "suppliers");
const { standardOf } = await import(pathToFileURL(path.join(ROOT, "spec-standard.mjs")).href);
const FIELDS = JSON.parse(fs.readFileSync(path.join(ROOT, "spec-fields.json"), "utf8")).parts.genset;
const req = FIELDS.filter((f) => f.req).map((f) => f.id);
const dir = path.join(ROOT, "cn");
const recs = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")));
const docs = standardOf(recs).filter((d) => d.part === "genset");
const hv = (v) => v != null && !(Array.isArray(v) && v.length === 0);
const has = (v) => (Array.isArray(v) ? v.some((e) => hv(e && typeof e === "object" && "value" in e ? e.value : e)) : hv(v));
const out = {};
for (const r of recs) out[r.id] = { website: r.website || null, otherWebsites: r.otherWebsites || [], models: 0, fields: {}, keys: [] };
for (const d of docs) {
  const ms = Array.isArray(d.models) ? d.models : Object.entries(d.models || {}).map(([k, v]) => ({ key: k, ...v }));
  for (const m of ms) {
    const id = d.supplier || d.supplierId || d.id, o = out[id] || (out[id] = { website: null, otherWebsites: [], models: 0, fields: {}, keys: [] });
    o.models++;
    o.keys.push(String(m.key || m.model || m.id));
    for (const f of req) if (has((m.fields || {})[f])) o.fields[f] = (o.fields[f] || 0) + 1;
  }
}
process.stdout.write(JSON.stringify({ made: new Date().toISOString(), req, suppliers: out }) + "\n");
