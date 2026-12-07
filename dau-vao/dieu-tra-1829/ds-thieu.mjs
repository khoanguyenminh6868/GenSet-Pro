// Động cơ trong top 30 Gợi ý (do-gop main.json) mà bản chuẩn không có giá trị nào từ tờ của chính hãng (maker). node ds-thieu.mjs <repo> <main.json> <out.tsv>
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const [REPO, MAIN, OUT] = process.argv.slice(2);
await import(pathToFileURL(path.join(REPO, "suppliers", "config-bot.mjs")).href);
const SS = await import(pathToFileURL(path.join(REPO, "suppliers", "spec-standard.mjs")).href);
const dir = path.join(REPO, "suppliers", "cn");
const sups = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")));
const docs = new Map(SS.standardOf(sups).filter((d) => d.part === "engine").map((d) => [d.key, d]));
const out = JSON.parse(fs.readFileSync(MAIN, "utf8"));
const cnt = new Map(), goi = new Map();
for (const [id, v] of Object.entries(out)) for (const rk of v.top || []) {
  const k = rk.split("|")[1];
  cnt.set(k, (cnt.get(k) || 0) + 1);
  if (!goi.has(k)) goi.set(k, new Set());
  goi.get(k).add(id.split("#")[0]);
}
const makers = sups.filter((s) => s.role === "engine_maker");
const hostOf = (make) => {
  const m = String(make || "").toLowerCase().split(" / ")[0];
  if (!m) return "";
  const s = makers.find((x) => x.id.includes(m.split(" ")[0]) || String(x.names?.en || "").toLowerCase().includes(m));
  return s ? `${s.id} ${s.website || ""}`.trim() : "(chưa có hồ sơ hãng)";
};
const WANT = ["cylinders", "displacement", "compression", "bore_stroke", "aspiration", "governor", "fuel_system", "speed", "oil_capacity", "coolant_capacity", "power_kwm"];
const P1829 = new Set(["6BTA59G5", "1104DE44TAG1", "4M10G4D0/S", "NEF45SM3", "4M06G2D0/S", "404A22G1"]);
const rows = [];
for (const [k, n] of cnt) {
  const d = docs.get(k);
  const fields = d?.fields || {};
  const hasMaker = Object.values(fields).some((l) => Array.isArray(l) && l.some((it) => it?.maker));
  if (hasMaker) continue;
  const thieu = WANT.filter((f) => !(fields[f] || []).length);
  rows.push({ k, model: d?.model || k, make: d?.make || "", n, goi: goi.get(k).size, thieu, p: P1829.has(k) });
}
rows.sort((a, b) => b.p - a.p || b.n - a.n);
const lines = [["thu_tu", "model", "khoa", "hang", "luot_top30", "so_goi", "truong_ban_chuan_trong", "ncc_hang_mien_hang", "goi1829"].join("\t")];
rows.forEach((r, i) => lines.push([i + 1, r.model, r.k, r.make, r.n, r.goi, r.thieu.join(","), hostOf(r.make), r.p ? "x" : ""].join("\t")));
fs.writeFileSync(OUT, lines.join("\n") + "\n");
console.log(`động cơ trong top 30: ${cnt.size}; thiếu tờ hãng: ${rows.length}; có tờ hãng: ${cnt.size - rows.length}`);
