// Toàn bộ danh mục (bản chuẩn spec-standard) — model động cơ / BĐK / đầu phát chưa có giá trị nào từ tờ của chính hãng (maker).
// Ưu tiên: số NCC đang chào model, rồi số dòng bảng nguồn. node ds-thieu-bdk-dau-phat.mjs <repo> <out-dong-co.tsv> <out-bdk.tsv> <out-dau-phat.tsv>
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const [REPO, OUT_E, OUT_C, OUT_A] = process.argv.slice(2);
await import(pathToFileURL(path.join(REPO, "suppliers", "config-bot.mjs")).href);
const SS = await import(pathToFileURL(path.join(REPO, "suppliers", "spec-standard.mjs")).href);
const dir = path.join(REPO, "suppliers", "cn");
const sups = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")));
const all = SS.standardOf(sups);
const strip = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "");
const ROLE = { engine: "engine_maker", controller: "controller_maker", alternator: "alternator_maker" };
const makerOf = (part, make) => {
  if (!String(make || "").trim()) return "(chưa rõ hãng)";
  const names = String(make || "").split(/\s*\/\s*/).map(strip).filter(Boolean);
  const mk = sups.filter((s) => s.role === ROLE[part]);
  const ex = (s) => [s.id, s.names?.en, s.names?.vi, s.names?.zh, s.short].map(strip).filter(Boolean);
  // khớp CHÍNH XÁC tên / id trước; rồi id bắt đầu bằng tên hãng. Không khớp chuỗi con (cummins ≠ dcec "Dongfeng Cummins").
  const hit = mk.find((s) => names.some((n) => ex(s).includes(n))) || mk.find((s) => names.some((n) => n.length >= 4 && strip(s.id).startsWith(n)));
  return hit ? `${hit.id} ${hit.website || ""}`.trim() : "cần tạo hồ sơ hãng";
};
const header = ["thu_tu", "model", "khoa", "hang", "mien_hang", "so_ncc", "so_dong_bang", "id_ncc_ghi_model"];
function build(part, file) {
  const docs = all.filter((d) => d.part === part), rows = [], real = docs.filter((d) => !/^BRAND:/.test(d.key)).length;
  for (const d of docs) {
    if (/^BRAND:/.test(d.key)) continue;
    const fl = Object.values(d.fields || {}).flat().filter((it) => it && typeof it === "object");
    if (fl.some((it) => it.maker)) continue;
    const srcRows = new Set(fl.filter((it) => it.src).map((it) => `${it.src.supplierId}|${it.src.n}|${it.src.table}|${it.src.row}`));
    rows.push({ k: d.key, model: d.model || d.key, make: d.make || "", ncc: d.suppliers || [], dong: srcRows.size, mien: makerOf(part, d.make) });
  }
  rows.sort((a, b) => b.ncc.length - a.ncc.length || b.dong - a.dong || a.k.localeCompare(b.k));
  const lines = [header.join("\t")];
  rows.forEach((r, i) => lines.push([i + 1, r.model, r.k, r.make || "(chưa rõ hãng)", r.mien, r.ncc.length, r.dong, r.ncc.join(",")].join("\t")));
  fs.writeFileSync(file, lines.join("\n") + "\n");
  console.log(`${part}\t tổng model: ${real}; có tờ hãng: ${real - rows.length}; thiếu: ${rows.length}; thiếu và hãng chưa có hồ sơ trong cn/: ${rows.filter((r) => r.mien === "cần tạo hồ sơ hãng").length}`);
}
build("engine", OUT_E);
build("controller", OUT_C);
build("alternator", OUT_A);
