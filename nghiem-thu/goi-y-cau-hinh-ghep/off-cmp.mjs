// prep cờ TẮT, gốc ↔ nhánh, so mọi tệp thư mục lượt (bỏ đường dẫn repo).  node off-cmp.mjs <gốc> <nhánh> <stamps.json> <out.json>
import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import { pathToFileURL } from "node:url";
const [ra, rb, stampsFile, outFile] = process.argv.slice(2);
delete process.env.GENBID_COMPOSED;
const A = await import(pathToFileURL(path.join(path.resolve(ra), "suppliers", "config-bot.mjs")).href);
const B = await import(pathToFileURL(path.join(path.resolve(rb), "suppliers", "config-bot.mjs")).href);
const API = "https://genset-pro-web.vercel.app/api/requests?", cache = new Map();
const read = async (coll, id) => { const k = `${coll}/${id}`; if (!cache.has(k)) cache.set(k, fetch(`${API}kind=docs&coll=${coll}&id=${encodeURIComponent(id)}`).then((r) => r.json()).then((j) => (Array.isArray(j) ? j[0]?.data : null) ?? null).catch(() => null)); return cache.get(k); };
const strip = (t, repo) => t.split(path.resolve(repo)).join("<REPO>");
const out = [];
for (const key of JSON.parse(fs.readFileSync(stampsFile, "utf8")).map((x) => x.id)) {
  const cm = await read("configmatch", key), an = await read("analysis", key), bidName = an?.result?.keyInfo?.bidName || "";
  const found = await A.sizesFor(key, bidName, read).catch(() => []), sizes = found.length > 1 ? found.slice(0, 3) : [null];
  for (const size of sizes) {
    const dirs = [];
    for (const [M, repo] of [[A, ra], [B, rb]]) {
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), "off-"));
      await M.prep(key, dir, { origin: cm?.result?.origin || "all", bidName }, null, size && { size, sizes: found }, { doc: read, allDocs: async () => [], local: true, memoDir: path.join(dir, "memo"), today: "2026-12-08" });
      dirs.push([dir, repo]);
    }
    const files = [...new Set(dirs.flatMap(([d]) => fs.readdirSync(d).filter((f) => fs.statSync(path.join(d, f)).isFile())))].sort();
    const diff = files.filter((f) => { const [x, y] = dirs.map(([d, repo]) => (fs.existsSync(path.join(d, f)) ? strip(fs.readFileSync(path.join(d, f), "utf8"), repo) : null)); return x !== y; });
    const r = { key, size: size?.label || "", files: files.length, diff };
    if (diff.length) for (const f of diff) { const [x, y] = dirs.map(([d, repo]) => (fs.existsSync(path.join(d, f)) ? strip(fs.readFileSync(path.join(d, f), "utf8"), repo).split("\n") : [])); r[f] = { only: x.filter((l) => !y.includes(l)).slice(0, 4), added: y.filter((l) => !x.includes(l)).slice(0, 4) }; }
    out.push(r); console.log(JSON.stringify(r).slice(0, 600));
    for (const [d] of dirs) fs.rmSync(d, { recursive: true, force: true });
  }
}
fs.writeFileSync(outFile, JSON.stringify(out, null, 1));
