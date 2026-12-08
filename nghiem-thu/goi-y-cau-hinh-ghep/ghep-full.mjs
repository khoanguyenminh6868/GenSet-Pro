// Chạy prep thật (NCC cục bộ suppliers/cn, đọc analysis / HSMT qua proxy, không token) với GENBID_COMPOSED=1 trên các gói có
// Gợi ý đã lưu, in cấu hình ghép dựng được.  node do-ghep.mjs <repo> <stamps.json> <out.json> [TBMT…]
import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import { pathToFileURL } from "node:url";
const [repo, stampsFile, outFile, ...only] = process.argv.slice(2);
const CB = await import(pathToFileURL(path.join(path.resolve(repo), "suppliers", "config-bot.mjs")).href);
const API = "https://genset-pro-web.vercel.app/api/requests?";
const cache = new Map();
const read = async (coll, id) => {
  const k = `${coll}/${id}`;
  if (!cache.has(k)) cache.set(k, fetch(`${API}kind=docs&coll=${coll}&id=${encodeURIComponent(id)}`).then((r) => r.json()).then((j) => (Array.isArray(j) ? j[0]?.data : null) ?? null).catch(() => null));
  return cache.get(k);
};
const keys = only.length ? only : JSON.parse(fs.readFileSync(stampsFile, "utf8")).map((x) => x.id);
const out = [];
for (const key of keys) {
  const cm = await read("configmatch", key), an = await read("analysis", key);
  const bidName = an?.result?.keyInfo?.bidName || "";
  const found = await CB.sizesFor(key, bidName, read).catch(() => []);
  const sizes = found.length > 1 ? found.slice(0, 3) : [null];
  for (const size of sizes) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ghep-"));
    const t0 = Date.now();
    try {
      const info = await CB.prep(key, dir, { origin: cm?.result?.origin || "all", bidName }, null, size && { size, sizes: found }, { doc: read, allDocs: async () => [], local: true, memoDir: path.join(dir, "memo") });
      const cp = path.join(dir, "composed.json"), comp = fs.existsSync(cp) ? JSON.parse(fs.readFileSync(cp, "utf8")) : [];
      const md = fs.readFileSync(path.join(dir, "catalog.md"), "utf8"), head = md.match(/Code ước (\d+) động cơ có cấu hình NCC chào trọn bộ trong 30 dòng trên (?:\(sau trần mỗi hãng\) )?nên dựng (\d+)/);
      const r = { key, size: size?.label || "", cap: info.cap, ms: Date.now() - t0, whole: head ? +head[1] : null, want: head ? +head[2] : null, n: comp.length,
        configs: comp.map((c) => ({ id: c.composedId, engine: `${c.engine.model} (${c.engine.make || "?"})`, row: `${c.engine.src.supplierId} [${c.engine.src.n}]`, alternator: `${c.alternator.model}${c.alternator.fromMaker ? " [tờ hãng]" : ` [NCC ${c.alternator.src.supplierId}]`}`, controller: c.controller ? `${c.controller.model}${c.controller.src.kind === "maker" ? " [tờ hãng]" : ` [NCC ${c.controller.src.supplierId}]`}` : "", suppliers: c.suppliers.map((s) => s.supplierId) })), full: comp };
      out.push(r);
      console.log(JSON.stringify(r));
    } catch (e) { console.log(JSON.stringify({ key, size: size?.label || "", error: e.message })); out.push({ key, error: e.message }); }
    finally { fs.rmSync(dir, { recursive: true, force: true }); }
  }
}
fs.writeFileSync(outFile, JSON.stringify(out, null, 1));
