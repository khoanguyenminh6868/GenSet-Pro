// Dữ liệu cho điều tra "kWm": mục power_kwm của doc động cơ + công suất (kW điện) của chính dòng tổ máy nguồn + nhãn cột.
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const ROOT = process.argv[2];
await import(pathToFileURL(path.join(ROOT, "web", "spec-std.js")).href);
const { standardOf } = await import(pathToFileURL(path.join(ROOT, "suppliers", "spec-standard.mjs")).href);
const CAT = globalThis.GenbidCatalog;
const dir = path.join(ROOT, "suppliers", "cn");
const list = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"))).filter((s) => s && s.status !== "incomplete");
const built = CAT.build(list);
const docs = standardOf(list, { built }).filter((d) => d.part === "engine");
const roles = Object.fromEntries(list.map((s) => [s.id, s.role]));
const uses = {};
for (const e of built.engines) for (const u of e.uses) {
  const k = `${u.supplierId}|${u.n}|${u.table}|${u.row}`;
  (uses[k] ||= []).push({ power: u.power || null, labels: (u.specs || []).filter((s) => s.key === "engPower").map((s) => [s.label, s.value]) });
}
fs.writeFileSync(process.argv[3], JSON.stringify({ docs: docs.map((d) => ({ key: d.key, model: d.model, makers: d.makers || [], power_kwm: d.fields.power_kwm || [] })), uses, roles }));
