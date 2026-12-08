// Soát #1382 N1: prep cờ bật (bản có ghi vết composeConfigs), in vì sao từng động cơ soát #1381 nêu có / không có bản ghép.
// node dbg-ghep.mjs <repo có ghi vết> <out.json> TBMT…
import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import { pathToFileURL } from "node:url";
const [repo, outFile, ...keys] = process.argv.slice(2);
process.env.GENBID_COMPOSED = "1";
const CB = await import(pathToFileURL(path.join(path.resolve(repo), "suppliers", "config-bot.mjs")).href);
const API = "https://genset-pro-web.vercel.app/api/requests?", cache = new Map();
const read = async (coll, id) => { const k = `${coll}/${id}`; if (!cache.has(k)) cache.set(k, fetch(`${API}kind=docs&coll=${coll}&id=${encodeURIComponent(id)}`).then((r) => r.json()).then((j) => (Array.isArray(j) ? j[0]?.data : null) ?? null).catch(() => null)); return cache.get(k); };
const out = [];
for (const key of keys) {
  const cm = await read("configmatch", key), an = await read("analysis", key), bidName = an?.result?.keyInfo?.bidName || "";
  const found = await CB.sizesFor(key, bidName, read).catch(() => []), sizes = found.length > 1 ? found.slice(0, 3) : [null];
  for (const size of sizes) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "dbg-"));
    globalThis.__SOAT_DBG = []; globalThis.__SOAT_KEYS = ["6BTA59G5","1104DE44TAG1","4M10G4D0S","DC16078A0243","QSK19G20","4DW9342DYFD10W","4DX2145DYFD10W"];
    try {
      await CB.prep(key, dir, { origin: cm?.result?.origin || "all", bidName }, null, size && { size, sizes: found }, { doc: read, allDocs: async () => [], local: true, memoDir: path.join(dir, "memo"), today: "2026-12-08" });
      const cp = path.join(dir, "composed.json"), comp = fs.existsSync(cp) ? JSON.parse(fs.readFileSync(cp, "utf8")) : [];
      const d = globalThis.__SOAT_DBG.map(({ inByEngine, ...x }) => x);
      const r = { key, size: size?.label || "", dbg: d, composed: comp.map((c) => ({ id: c.composedId, engine: c.engine.model, alt: `${c.alternator.model}${c.alternator.fromMaker ? " [tờ hãng]" : ` [${c.alternator.src.supplierId}]`}`, ctl: c.controller ? `${c.controller.model}${c.controller.src.kind === "maker" ? " [tờ hãng]" : ` [${c.controller.src.supplierId}]`}${c.controller.askBy ? " askBy" : ""}` : "", gaps: c.gaps.length })) };
      out.push(r);
      console.log(key, r.size, "count", d[0]?.count, "whole", d[0]?.whole, "ghép", comp.map((c) => c.engine.model).join(", "));
    } catch (e) { console.log(key, size?.label, "LỖI", e.message); out.push({ key, error: e.message }); }
    finally { fs.rmSync(dir, { recursive: true, force: true }); }
  }
}
fs.writeFileSync(outFile, JSON.stringify(out, null, 1));
