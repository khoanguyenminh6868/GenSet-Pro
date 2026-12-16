// so theo NỘI DUNG mọi bản ghi fromSupplier của mọi NCC giữa hai gốc repo: khoá = NCC|vai|tổ máy|model|tần số|n (n tách bảng cũ / mới);
// giá trị = công suất, thông số (khoá=giá trị), hãng, fuel, other. In mọi khoá thêm / mất / đổi.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import vm from "node:vm";
const [A, B, only] = process.argv.slice(2);
function load(R) {
  const ctx = { console };
  ctx.window = ctx; ctx.globalThis = ctx;
  vm.createContext(ctx);
  for (const f of ["conversions.js", "catalog.js"]) vm.runInContext(fs.readFileSync(path.join(R, "web", f), "utf8"), ctx, { filename: f });
  const C = ctx.GenbidCatalog, dir = path.join(R, "suppliers/cn"), m = new Map();
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".json"))) {
    if (only && !only.split(",").includes(f.replace(/\.json$/, ""))) continue;
    const s = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
    let recs; try { recs = C.fromSupplier(s, []); } catch { continue; }
    for (const o of recs) {
      const k = [s.id, o.kind, o.genset || "", o.model, o.freq || "", o.n >= 5001 ? "cat" : o.n].join("|");
      const v = JSON.stringify({ p: o.power || null, s: (o.specs || []).map((x) => `${x.key}=${x.value}`).sort(), e: (o.encSpecs || []).map((x) => `${x.key}=${x.value}`).sort(), m: (o.makes || []).map((x) => x.name).sort(), f: o.fuel || null, o: o.other || null });
      (m.get(k) || m.set(k, []).get(k)).push(v);
    }
  }
  return m;
}
const a = load(A), b = load(B);
const out = [];
for (const [k, v] of a) { const w = b.get(k); if (!w) out.push(`MẤT\t${k}\t${v.join(" ; ")}`); else if (JSON.stringify(v.sort()) !== JSON.stringify(w.sort())) out.push(`ĐỔI\t${k}\t${v.join(" ; ")}\t→\t${w.join(" ; ")}`); }
for (const [k, w] of b) if (!a.has(k)) out.push(`THÊM\t${k}\t${w.join(" ; ")}`);
console.log(out.join("\n"));
console.error(`A ${a.size} khoá, B ${b.size} khoá, ${out.length} khác`);
