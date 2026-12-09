// prep cờ bật trên bản chép có ghi vết composeConfigs; in nhóm fixFirst / fixNoAlt / altRow + cấu hình ghép.
// node dbg2.mjs <repo> <stamps.json> <out.json> [TBMT…]
import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import { pathToFileURL } from "node:url";
const [repo, stampsFile, outFile, ...only] = process.argv.slice(2);
process.env.GENBID_COMPOSED = "1";
const CB = await import(pathToFileURL(path.join(path.resolve(repo), "suppliers", "config-bot.mjs")).href);
const API = "https://genset-pro-web.vercel.app/api/requests?", cache = new Map();
const read = async (coll, id) => { const k = `${coll}/${id}`; if (!cache.has(k)) cache.set(k, fetch(`${API}kind=docs&coll=${coll}&id=${encodeURIComponent(id)}`).then((r) => r.json()).then((j) => (Array.isArray(j) ? j[0]?.data : null) ?? null).catch(() => null)); return cache.get(k); };
const keys = only.length ? only : JSON.parse(fs.readFileSync(stampsFile, "utf8")).map((x) => x.id);
const out = [];
for (const key of keys) {
  const cm = await read("configmatch", key), an = await read("analysis", key), bidName = an?.result?.keyInfo?.bidName || "";
  const found = await CB.sizesFor(key, bidName, read).catch(() => []), sizes = found.length > 1 ? found.slice(0, 3) : [null];
  for (const size of sizes) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "dbg2-"));
    globalThis.__DBG = [];
    try {
      await CB.prep(key, dir, { origin: cm?.result?.origin || "all", bidName }, null, size && { size, sizes: found }, { doc: read, allDocs: async () => [], local: true, memoDir: path.join(dir, "memo"), today: "2026-12-08" });
      const cp = path.join(dir, "composed.json"), comp = fs.existsSync(cp) ? JSON.parse(fs.readFileSync(cp, "utf8")) : [];
      const r = { key, size: size?.label || "", dbg: globalThis.__DBG, why: fs.readFileSync(path.join(dir, "catalog.md"), "utf8").split("\n").filter((l) => /bậc cao hơn/.test(l)),
        composed: comp.map((c) => ({ id: c.composedId, ek: c.engine.key || null, engine: c.engine.model, alt: `${c.alternator.model}${c.alternator.fromMaker ? " [tờ hãng]" : ` [${c.alternator.src.supplierId}]`}`, ctl: c.controller ? `${c.controller.model}${c.controller.src.kind === "maker" ? " [tờ hãng]" : ` [${c.controller.src.supplierId}]`}${c.controller.askBy ? " askBy" : ""}` : "", why: c.composedWhy, gaps: c.gaps })) };
      out.push(r);
      console.log(key, r.size, "ghép", r.composed.map((c) => `${c.engine}+${c.alt}+${c.ctl}`).join("; "));
    } catch (e) { console.log(key, size?.label, "LỖI", e.message); out.push({ key, size: size?.label || "", error: e.message }); }
    finally { fs.rmSync(dir, { recursive: true, force: true }); }
  }
}
fs.writeFileSync(outFile, JSON.stringify(out, null, 1));
